// OpenCode auto-resume runner.
//
// Wraps `opencode run` so a crashed/failed turn does not lose the task:
//   - retries the SAME session (resume from the last step) with the next
//     model in the fallback chain and exponential backoff;
//   - classifies failures (quota/credits/413/stream/tool-delta/too-large);
//   - on repeated context-too-large errors starts a FRESH session and
//     replays the original prompt with a continuation note;
//   - optional --verify-cmd: after a "successful" run it executes the
//     check (e.g. "npm run lint && npm run build"); on failure it sends
//     the errors back into the same session for auto-fix rounds;
//   - persists .opencode-runner/state.json after every attempt, so
//     `--continue` (or a fresh invocation with --resume-state) picks up
//     exactly where the previous process died.
//
// Usage:
//   node scripts/opencode-runner.mjs "Fix the failing test in xyz"
//   node scripts/opencode-runner.mjs --continue
//   node scripts/opencode-runner.mjs --prompt-file task.txt --verify-cmd "npm run lint && npm run build"
//   node scripts/opencode-runner.mjs --status
//
// Model chain (first success wins; later entries are free fallbacks):
//   omniroute/opencode-smart, opencode/muse-ember-1.1-free,
//   opencode/deepseek-v4.1-flash-free, opencode/nemotron-3.5-super-vl-free,
//   opencode/big-pickle
// Override with --models a,b,c. Exit code 0 only when the run succeeded
// (and, if --verify-cmd was given, verification passed).

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STATE_DIR = path.join(ROOT, '.opencode-runner');
const STATE_FILE = path.join(STATE_DIR, 'state.json');

const DEFAULT_MODELS = [
  'omniroute/opencode-smart',
  'opencode/muse-ember-1.1-free',
  'opencode/deepseek-v4.1-flash-free',
  'opencode/nemotron-3.5-super-vl-free',
  'opencode/big-pickle',
];

const RETRYABLE = /(402|403|404|413|429|500|502|503|504|credits exhausted|quota|rate limit|Request too large|exceeds maximum|payload.too.large|too long|InvalidProviderOutput|Invalid omniroute|tool call delta|Failed to drain|stream|ECONNRESET|ECONNREFUSED|ETIMEDOUT|fetch failed|overloaded|service unavailable|temporarily unavailable|reset after)/i;
const TOO_LARGE = /(413|Request too large|exceeds maximum input|payload.too.large|too long|tokens per minute|TPM|context.*exceed|maximum.*context)/i;

function parseArgs(argv) {
  const a = { models: null, session: null, agent: null, prompt: null, promptFile: null, continue: false, status: false, verifyCmd: null, maxAttempts: null, maxFixRounds: 3, backoffBase: 5, timeoutMs: 0, fresh: false };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${v}`);
      return argv[++i];
    };
    if (v === '--models') a.models = next().split(',').map((s) => s.trim()).filter(Boolean);
    else if (v === '--session' || v === '-s') a.session = next();
    else if (v === '--agent') a.agent = next();
    else if (v === '--prompt' || v === '-p') a.prompt = next();
    else if (v === '--prompt-file' || v === '-f') a.promptFile = next();
    else if (v === '--continue' || v === '-c') a.continue = true;
    else if (v === '--status') a.status = true;
    else if (v === '--verify-cmd') a.verifyCmd = next();
    else if (v === '--max-attempts') a.maxAttempts = Number(next());
    else if (v === '--max-fix-rounds') a.maxFixRounds = Number(next());
    else if (v === '--backoff-base') a.backoffBase = Number(next());
    else if (v === '--timeout-ms') a.timeoutMs = Number(next());
    else if (v === '--fresh') a.fresh = true;
    else if (v === '--help' || v === '-h') a.help = true;
    else rest.push(v);
  }
  if (!a.prompt && rest.length) a.prompt = rest.join(' ');
  return a;
}

function log(msg) { console.error(`[runner] ${msg}`); }
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function loadState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch { return null; }
}
function saveState(s) {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  s.updatedAt = new Date().toISOString();
  fs.writeFileSync(STATE_FILE, JSON.stringify(s, null, 2));
}

function opencodeBin() {
  if (process.platform === 'win32') {
    // Direct exe spawn. CRITICAL: the child must be spawned with
    // stdio stdin ignored (see runAttempt) — verified 2026-12-10: with an
    // inherited pipe stdin, `opencode run --standalone` invoked from inside
    // another opencode session produces zero output forever, because the
    // standalone server handshake waits for EOF on stdin. With stdin
    // ignored the same child finishes in seconds. cmd.exe wrappers hang
    // the same way, so no shell is used at all.
    const exe = path.join(process.env.APPDATA || '', 'npm', 'node_modules', '@opencode', 'cli', 'bin', 'opencode.exe');
    if (fs.existsSync(exe)) return { file: exe, shell: false, fallbackFile: null };
    return { file: 'opencode', shell: true, fallbackFile: null };
  }
  return { file: 'opencode', shell: false, fallbackFile: null };
}

// Runs one `opencode run` attempt. Resolves {code, sessionID, tail}.
// On timeout the whole process tree is killed (opencode.exe spawns node
// children on Windows; killing only the parent leaves a hung orphan).
// Every ladder step runs with --standalone: the background service can
// stall after a server restart (401 loop / accepted-but-unanswered
// sessions), while a private server instance answers reliably.
function killTree(child) {
  try {
    if (process.platform === 'win32' && child.pid) spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    else child.kill('SIGKILL');
  } catch { /* already gone */ }
}
function runAttempt({ model, sessionID, agent, message, timeoutMs }) {
  return new Promise((resolve) => {
    const bin = opencodeBin();
    const args = ['run', '--standalone', '--model', model, '--format', 'json', '--auto'];
    if (sessionID) args.push('--session', sessionID);
    if (agent) args.push('--agent', agent);
    // Force the plain built-in agent: the project orchestrator prompt makes
    // trivial prompts delegate to background subagents and never finish.
    // The runner's job is forward progress, not orchestration.
    if (!agent) args.push('--agent', 'build');
    args.push(message);
    log(`attempt model=${model} session=${sessionID || '(new)'}`);

    let out = '', err = '', foundSession = sessionID || null, timedOut = false, settled = false;
    const effTimeout = timeoutMs > 0 ? timeoutMs : 240000;
    let timer = setTimeout(() => {
      timedOut = true;
      log(`attempt timed out after ${effTimeout}ms, killing process tree`);
      if (current) killTree(current);
      finish(-2);
    }, effTimeout);
    let current = null;
    const finish = (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ code: timedOut ? -2 : code, sessionID: foundSession, tail: `${out}\n${err}${timedOut ? '\nTIMEOUT' : ''}` });
    };
    const scan = (buf) => {
      for (const line of buf.split('\n')) {
        const t = line.trim();
        if (!t.startsWith('{')) continue;
        try {
          const j = JSON.parse(t);
          if (j.sessionID) foundSession = j.sessionID;
          if (j.type === 'text' && j.part?.text) process.stdout.write(j.part.text);
        } catch { /* partial line */ }
      }
    };
    const wire = (ch) => {
      current = ch;
      ch.stdout.on('data', (d) => { const s = d.toString(); out += s; scan(s); });
      ch.stderr.on('data', (d) => { err += d.toString(); process.stderr.write(d); });
      ch.on('error', (e) => {
        if (!settled && bin.fallbackFile && ch === current && !wire.retried) {
          // Primary spawn target unavailable: retry once via PATH name.
          wire.retried = true;
          log(`spawn failed (${e.message}); retrying via ${bin.fallbackFile}`);
          try { wire(spawn(bin.fallbackFile, args, { cwd: ROOT, shell: true, env: { ...process.env, OPENCODE_RUNNER_CHILD: '1' }, windowsHide: true })); }
          catch (e2) { err += String(e2?.message || e2); finish(-1); }
          return;
        }
        err += `\n${e.message}`;
        finish(-1);
      });
      ch.on('close', (code) => { if (ch === current) finish(code ?? -1); });
    };
    try {
      // stdio stdin MUST be ignored: an inherited pipe stdin makes the
      // standalone child hang forever with zero output (handshake waits
      // for EOF). See opencodeBin() note. windowsHide avoids console flash.
      wire(spawn(bin.file, args, { cwd: ROOT, shell: bin.shell, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, OPENCODE_RUNNER_CHILD: '1' }, windowsHide: true }));
    } catch (e) {
      err += String(e?.message || e);
      finish(-1);
    }
  });
}

function runShell(cmd) {
  return new Promise((resolve) => {
    const child = spawn(cmd, { cwd: ROOT, shell: true, env: process.env });
    let out = '';
    child.stdout.on('data', (d) => { out += d; process.stdout.write(d); });
    child.stderr.on('data', (d) => { out += d; process.stderr.write(d); });
    child.on('error', (e) => resolve({ code: -1, out: out + e.message }));
    child.on('close', (code) => resolve({ code: code ?? -1, out }));
  });
}

const CONTINUATION_NOTE = (errShort) =>
  `Предыдущий запуск этой сессии прервался ошибкой провайдера (${errShort}). Продолжи с последнего места, не повторяй уже выполненное. Если что-то было недоделано — доделай и проверь результат.`;

async function main() {
  if (process.env.OPENCODE_RUNNER_CHILD) {
    // Nested inside another opencode session: `opencode run` children stall
    // against the parent service. Fail fast so the ladder ends honestly
    // instead of hanging until the per-attempt timeout.
    console.error('[runner] OPENCODE_RUNNER_CHILD is set: refusing to nest `opencode run` inside a live opencode session');
    process.exit(3);
  }
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node scripts/opencode-runner.mjs "<prompt>" [--continue] [--models a,b] [--session ID] [--agent NAME] [--verify-cmd CMD] [--max-attempts N] [--prompt-file F] [--status] [--fresh]');
    return 0;
  }
  const prev = loadState();
  if (args.status) { console.log(prev ? JSON.stringify(prev, null, 2) : 'No runner state found.'); return prev ? 0 : 1; }

  let prompt = args.prompt;
  if (args.promptFile) prompt = fs.readFileSync(path.resolve(ROOT, args.promptFile), 'utf8');
  if (args.continue || (!prompt && prev?.prompt)) prompt = prev?.prompt || prompt;
  if (!prompt) { console.error('[runner] No prompt given and no previous state to continue.'); return 2; }

  const models = args.models?.length ? args.models : DEFAULT_MODELS;
  const maxAttempts = args.maxAttempts && args.maxAttempts > 0 ? args.maxAttempts : models.length * 2;
  let sessionID = args.fresh ? null : (args.session || prev?.sessionID || null);
  let tooLargeStrikes = 0;

  const state = {
    prompt, sessionID, model: null, attempt: 0, status: 'running',
    verifyCmd: args.verifyCmd, lastError: null, history: [], createdAt: prev?.createdAt || new Date().toISOString(),
  };
  saveState(state);
  log(`chain=${models.join(' -> ')} maxAttempts=${maxAttempts}`);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const model = models[(attempt - 1) % models.length];
    const isResume = Boolean(sessionID) && attempt > 1;
    const message = isResume ? `${CONTINUATION_NOTE(String(state.lastError || 'unknown').slice(0, 160))}\n\nИсходная задача:\n${prompt}` : prompt;
    state.attempt = attempt; state.model = model; saveState(state);

    const r = await runAttempt({ model, sessionID, agent: args.agent, message, timeoutMs: args.timeoutMs });
    if (r.sessionID) { sessionID = r.sessionID; state.sessionID = sessionID; }
    const tail = r.tail || '';
    const lastLines = tail.trim().split('\n').slice(-4).join(' | ').slice(0, 400);

    if (r.code === 0) {
      tooLargeStrikes = 0;
      state.history.push({ attempt, model, sessionID, result: 'ok', at: new Date().toISOString() });
      state.status = 'done'; saveState(state);

      if (args.verifyCmd) {
        let fixRound = 0;
        while (fixRound < args.maxFixRounds) {
          fixRound++;
          log(`verify round ${fixRound}: ${args.verifyCmd}`);
          const v = await runShell(args.verifyCmd);
          if (v.code === 0) { log('verify PASSED'); state.status = 'done-verified'; saveState(state); return 0; }
          log(`verify FAILED (round ${fixRound}/${args.maxFixRounds}); sending errors back to session for auto-fix`);
          const fixMsg = `Проверка \`npm run lint\`/\`npm run build\` (команда: ${args.verifyCmd}) упала. Исправь ошибки сам, ничего не спрашивая:\n\n${v.out.slice(-6000)}`;
          const fr = await runAttempt({ model: state.model, sessionID, agent: args.agent, message: fixMsg, timeoutMs: args.timeoutMs });
          if (fr.sessionID) { sessionID = fr.sessionID; state.sessionID = sessionID; }
          state.history.push({ verifyRound: fixRound, result: 'fix-sent', code: fr.code, at: new Date().toISOString() });
          saveState(state);
          if (fr.code !== 0) break;
        }
        log('verify still failing after fix rounds');
        state.status = 'verify-failed'; state.lastError = 'verification failed'; saveState(state);
        return 1;
      }
      log(`done in session ${sessionID} on ${model}`);
      return 0;
    }

    const isTooLarge = TOO_LARGE.test(tail);
    const isRetryable = isTooLarge || RETRYABLE.test(tail) || r.code !== 0;
    state.lastError = lastLines;
    state.history.push({ attempt, model, sessionID, result: 'failed', code: r.code, tooLarge: isTooLarge, error: lastLines.slice(0, 200), at: new Date().toISOString() });
    saveState(state);

    if (isTooLarge) tooLargeStrikes++;
    if (tooLargeStrikes >= 2 && sessionID) {
      // Same session keeps failing on size: drop it and replay the original
      // prompt in a fresh session on the next attempt.
      log('repeated context-too-large: starting fresh session on next attempt');
      sessionID = null; state.sessionID = null; tooLargeStrikes = 0;
      state.history.push({ result: 'session-dropped-too-large', at: new Date().toISOString() });
      saveState(state);
    }

    if (!isRetryable) { log('non-retryable failure, stopping'); state.status = 'failed'; saveState(state); return 1; }
    if (attempt >= maxAttempts) break;
    const backoff = Math.min(120, args.backoffBase * 2 ** (attempt - 1)) * 1000;
    log(`failed (code=${r.code}, tooLarge=${isTooLarge}); retry in ${backoff / 1000}s with next model, resuming session ${sessionID || '(new)'}`);
    await sleep(backoff);
  }

  log(`exhausted ${maxAttempts} attempts. Resume later with: node scripts/opencode-runner.mjs --continue`);
  state.status = 'exhausted'; saveState(state);
  return 1;
}

main().then((code) => process.exit(code)).catch((e) => { console.error('[runner] fatal:', e?.message || e); process.exit(1); });

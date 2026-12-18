# DEPLOYMENT AND SERVER MANAGEMENT GUIDE - 2B MEDIA SCHOOL

## 1. SERVER ACCESS & SSH
- **IP:** 158.178.152.124
- **User:** `ubuntu` (DO NOT login as root directly)
- **SSH Key:** `C:\Users\i_mav\ssh-key-2026-12-15.key`
- **Connection command:**
  `ssh -i "C:\Users\i_mav\ssh-key-2026-12-15.key" ubuntu@158.178.152.124`

## 2. DEPLOYMENT & UPDATES
- Automated deployment script (runs on VPS):
  `node scripts/deploy-oracle.mjs`
- Manual Docker Compose production update:
  `docker compose -f docker-compose.prod.yml build --no-cache`
  `docker compose -f docker-compose.prod.yml up -d`
- View container logs:
  `docker compose -f docker-compose.prod.yml logs -f`

## 3. DATABASE & PASSWORD RESET ON PRODUCTION
- Database location inside container volume: `/app/data/school.db` (host volume `./data/school.db`)
- To reset admin password on production via SSH:
  ```bash
  ssh -i "C:\Users\i_mav\ssh-key-2026-12-15.key" ubuntu@158.178.152.124 "docker exec -it 2b_media_school_app node -e \"const { DatabaseSync } = require('node:sqlite'); const { scryptSync, randomBytes } = require('node:crypto'); const db = new DatabaseSync('/app/data/school.db'); const salt = randomBytes(16).toString('hex'); const hash = scryptSync('admin12345', salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex'); db.prepare('UPDATE users SET password_hash = ? WHERE email = ?').run(salt + ':' + hash, 'i_maverick@icloud.com'); console.log('Production password reset OK!');\""
  ```

## 4. SQLITE BACKUPS
- Safe online backup command on VPS:
  ```bash
  mkdir -p /home/ubuntu/backups
  sqlite3 ./data/school.db ".backup '/home/ubuntu/backups/school-$(date +%F).db'"
  ```

## 5. TROUBLESHOOTING
- Caddy TLS failure: Check ports 80 and 443, confirm DNS A record for `2bmediaschool.md`.
- Persistence: `./data` and `./public/uploads` are volume-mounted.

## 6. AI STACK ON SERVER: OmniRoute + OpenCode (installed 2026-12-18)
- OmniRoute: Docker `diegosouzapw/omniroute:3.8.55` (latest on that date; same version as local desktop), compose at `~/omniroute/docker-compose.yml`, data at `~/omniroute/data/` (SQLite `storage.sqlite` transferred from local desktop with logs/telemetry pruned; 32 provider connections, combo `opencode-smart`, 1 API key preserved). Secrets in `~/omniroute/omni.env` (600, never commit/print): STORAGE_ENCRYPTION_KEY(+VERSION), JWT_SECRET, API_KEY_SECRET transferred from local.
- Ports are LOOPBACK ONLY: 127.0.0.1:20128 (dashboard+API) and 127.0.0.1:20129. Not exposed publicly, no Caddy route. Access dashboard from PC via SSH tunnel: `ssh -i C:\Users\i_mav\ssh-key-2026-12-15.key -L 20128:127.0.0.1:20128 ubuntu@158.178.152.124`, then open http://localhost:20128/dashboard.
- Manage: `cd ~/omniroute && docker compose {ps,logs -f,restart,down,up -d}`. Update: edit image tag in compose to latest (check npm `omniroute` latest / Docker Hub), `docker compose pull && docker compose up -d`. Data dir owned by uid 1000 (container `node` user), mode 750 - read/backup via sudo.
- OpenCode: V2.6.4 official Linux ARM64 binary at `~/.local/opencode2/opencode`, symlinked as `opencode` and `opencode2` in `~/.local/bin` (PATH added to .bashrc). NOTE: npm `opencode-ai` latest is V1 (1.19.x) and REJECTS this repo's V2 `permissions` config - do not use it; V2 comes from GitHub releases anomalyco/opencode (asset `opencode-linux-arm64.tar.gz`). Update: download newest `v<VERSION>` tarball from releases, replace `~/.local/opencode2/opencode`.
- Global OpenCode config `~/.config/opencode/opencode.json` transferred from local PC (provider omniroute -> http://localhost:20128/v1, same API key, model opencode-smart). Project config/agents/skills come from the repo itself (`~/2bmedia_dev`, kept at latest main via `git pull --ff-only`; site container unaffected by pulls until redeploy).
- Known limits: (1) project MCP `shadcn` uses Windows `cmd /c` - fails to spawn on Linux, non-fatal WARN in logs. (2) Provider connections that routed via local CLIProxyAPI at 127.0.0.1:8317 (e.g. codex) do not work on server. (3) Some OAuth provider tokens may need re-login in the server dashboard (via tunnel) if the provider binds sessions to the old IP/home connection.
- Dashboard auth: transferred DB has requireLogin=true + bcrypt password hash, so /login asks the SAME password as the local OmniRoute desktop. API auth: same transferred API key (401 without it, verified).
- OpenCode auth: NO interactive login needed for the omniroute provider - global config already contains baseURL http://localhost:20128/v1 + transferred API key. Just run `opencode` (TUI) or `opencode run "..."` in ~/2bmedia_dev; default model omniroute/opencode-smart from project config. Other providers (if ever added directly in OpenCode) would use normal /connect OAuth in TUI.
- Server global config limit patch (differs from local file): opencode-smart limit set to context=131072, output=16384. With the local file's 4096/4096 the CLI run dies with "Compaction summary reached the output token limit" because the OpenCode system prompt alone exceeds 4096 tokens (verified on server; desktop service uses its own stored limits so local desktop is unaffected).
- Security hardening done 2026-12-18: rpcbind disabled+masked (was listening 0.0.0.0:111); OmniRoute ports loopback-only; omni.env/storage.sqlite/opencode.json permissions 600/600/600; temp transfer copies with secrets deleted on server and PC; SSH password auth already disabled (key-only), permitrootlogin without-password. UFW is not installed - perimeter relies on Oracle Cloud security list (keep it to 22/80/443 only). Pre-existing loopback cloudflared listeners (20241/20242) left untouched.

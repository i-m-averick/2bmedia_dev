#!/usr/bin/env node
// ВНИМАНИЕ: Уведомления в Telegram отправляет ТОЛЬКО главный оркестратор в основной сессии, строго один раз после завершения всей работы и успешного прохождения всех тестов. Субагентам строго запрещено вызывать этот скрипт.
// Usage: node scripts/notify_tg_group.mjs "Описание выполненной задачи"
// Пример: node scripts/notify_tg_group.mjs "Добавил страницу новостей, 3 карточки на главной"
// Без аргумента — шлёт общий статус (ветка, коммиты, dirty files).

import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { execSync } from 'node:child_process';

// --- .env ---
try {
  const lines = readFileSync(resolve(process.cwd(), '.env'), 'utf8').split('\n');
  for (const l of lines) {
    const i = l.indexOf('=');
    if (i <= 0) continue;
    const k = l.slice(0, i).trim();
    const v = l.slice(i + 1).trim();
    if (k && process.env[k] === undefined) process.env[k] = v;
  }
} catch {}

const TOKEN = process.env.TELEGRAM_BOT_TOKEN?.trim();
if (!TOKEN) { console.error('TELEGRAM_BOT_TOKEN missing'); process.exit(1); }

const CHAT_ID = '-1004313630284';

// --- git ---
function git(cmd) {
  try { return execSync(cmd, { cwd: process.cwd(), encoding: 'utf8', timeout: 8000 }).trim(); }
  catch { return ''; }
}

// --- task (из argv) ---
// node scripts/notify_tg_group.mjs "Готово: форма заявки подключена к Telegram"
// node scripts/notify_tg_group.mjs "Делаем: автоматическая публикация в TikTok"
// node scripts/notify_tg_group.mjs "Блок: не хватает личного чата для уведомлений"
const task = process.argv[2]?.trim() || '';

if (!task) {
  console.error('Usage: node scripts/notify_tg_group.mjs "message"');
  process.exit(1);
}

// --- message ---
const msg = task;

// send
const res = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    chat_id: CHAT_ID,
    text: msg,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  }),
});
const json = await res.json();
if (json.ok) {
  console.log('OK', json.result.message_id);
} else {
  console.error('FAIL', JSON.stringify(json));
  process.exit(1);
}

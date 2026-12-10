// Set up TG channel: description, avatar (if allowed), pinned welcome, first news post.
import fs from 'node:fs';
const token = (fs.readFileSync('.env', 'utf8').match(/^TELEGRAM_BOT_TOKEN=(.*)$/m) || [])[1].trim();
const CH = process.env.CH || '-1005693174716';
const api = (m, body) => fetch(`https://api.telegram.org/bot${token}/${m}`, {
  method: body ? 'POST' : 'GET',
  headers: body ? { 'Content-Type': 'application/json' } : {},
  body: body ? JSON.stringify(body) : undefined,
}).then(async (r) => { const j = await r.json(); if (!j.ok) console.log(m, 'FAIL', JSON.stringify(j).slice(0, 300)); else console.log(m, 'OK', JSON.stringify(j.result).slice(0, 200)); return j; });

const desc = `Официальный канал онлайн-школы медиапроизводства 2B Media School.

Новости медиапроизводства и AI-инструменты для видео, звука и моушн-дизайна. Анонсы курсов и разборы работ студентов.

Курсы: видеопроизводство и режиссура, SMM и короткие видео, подкастинг и звук, моушн-дизайн и пост-продакшен. Практика в студии, оборудование предоставляется.

Запись: https://2bmediaschool.md
Тел: +373 60 000 202
Email: admissions@2bmediaschool.md

Official channel of 2B Media School online media production school. Media production news, AI tools for video, audio and motion design, course announcements, student work.
Enroll: https://2bmediaschool.md`;

const chat = await api('getChat', { chat_id: CH });
if (!chat.ok) process.exit(1);
console.log('CHANNEL:', chat.result.title, '| members:', chat.result.members_count);

await api('setChatDescription', { chat_id: CH, description: desc });
console.log('DESCRIPTION SET');

// Channel photo: bots cannot set photo for channels (API limit) - try and record.
const fsForm = new FormData();
fsForm.append('chat_id', CH);
fsForm.append('photo', fs.createReadStream('smm_tmp/media/img/avatar_1024.png'));
try {
  const r = await fetch(`https://api.telegram.org/bot${token}/setChatPhoto`, { method: 'POST', body: fsForm });
  const j = await r.json();
  console.log('setChatPhoto:', j.ok ? 'OK' : 'NOT_ALLOWED_FOR_CHANNEL ' + JSON.stringify(j).slice(0, 200));
} catch (e) { console.log('setChatPhoto ERR', e.message); }

// Pinned welcome
const welcome = `🎬 Добро пожаловать в 2B Media Group!

Здесь: новости медиапроизводства, AI-инструменты для видео, звука и моушн-дизайна, анонсы курсов и работы студентов.

Курсы:
• Видеопроизводство и коммерческая режиссура
• SMM, Reels и цифровой storytelling
• Подкастинг и инженерия звука
• Моушн-дизайн и пост-продакшен

Практика в студии, оборудование предоставляется.

Запись: https://2bmediaschool.md
Тел: +373 60 000 202
Email: admissions@2bmediaschool.md`;
const wm = await api('sendMessage', { chat_id: CH, text: welcome, disable_notification: true });
if (wm.ok) await api('pinChatMessage', { chat_id: CH, message_id: wm.result.message_id, disable_notification: true });

// First news post (TG POST 1: OpenAI multimodal)
const p1 = `📰 Новость: OpenAI анонсировала мультимодальную архитектуру для видео и аудио

Новое поколение моделей OpenAI интегрирует обработку видео и аудио прямо в базовый движок — создавать и править сложные видеокадры можно через диалог. Для создателей контента это меньше этапов перевода текста в изображение и меньшая задержка. На курсах 2B Media School мы уже внедряем такие рабочие процессы в модули режиссуры и пост-продакшена.

Читать полностью: https://2bmediaschool.md/news/openai-gpt-5-announcement-multimodal-reasoning

#2BMediaSchool #OpenAI #ИИ #МедиаНовости`;
await api('sendMessage', { chat_id: CH, text: p1 });
console.log('DONE');

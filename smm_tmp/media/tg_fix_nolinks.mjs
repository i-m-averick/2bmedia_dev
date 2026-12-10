// TG fix: remove site links (domain not live yet). Re-set description, re-post welcome + news post 1.
import fs from 'node:fs';
const token = (fs.readFileSync('.env', 'utf8').match(/^TELEGRAM_BOT_TOKEN=(.*)$/m) || [])[1].trim();
const CH = '-1005693174716';
const api = (m, body) => fetch(`https://api.telegram.org/bot${token}/${m}`, {
  method: body ? 'POST' : 'GET',
  headers: body ? { 'Content-Type': 'application/json' } : {},
  body: body ? JSON.stringify(body) : undefined,
}).then(async (r) => { const j = await r.json(); if (!j.ok) console.log(m, 'FAIL', JSON.stringify(j).slice(0, 300)); else console.log(m, 'OK'); return j; });

// remove old messages 4 (welcome) and 6 (news post)
for (const id of [4, 5, 6]) await api('deleteChatMessage', { chat_id: CH, message_id: id });

const desc = `Официальный канал онлайн-школы медиапроизводства 2B Media School.

Новости медиапроизводства и AI-инструменты для видео, звука и моушн-дизайна. Анонсы курсов и разборы работ студентов.

Курсы: видеопроизводство и режиссура, SMM и короткие видео, подкастинг и звук, моушн-дизайн и пост-продакшен. Практика в студии, оборудование предоставляется.

Запись: +373 60 000 202
Email: admissions@2bmediaschool.md

Official channel of 2B Media School online media production school. Media production news, AI tools for video, audio and motion design, course announcements, student work.
Enrollment: +373 60 000 202, admissions@2bmediaschool.md`;
await api('setChatDescription', { chat_id: CH, description: desc });

const welcome = `🎬 Добро пожаловать в 2B Media Group!

Здесь: новости медиапроизводства, AI-инструменты для видео, звука и моушн-дизайна, анонсы курсов и работы студентов.

Курсы:
• Видеопроизводство и коммерческая режиссура
• SMM, Reels и цифровой storytelling
• Подкастинг и инженерия звука
• Моушн-дизайн и пост-продакшен

Практика в студии, оборудование предоставляется.

Запись: +373 60 000 202
Email: admissions@2bmediaschool.md`;
const wm = await api('sendMessage', { chat_id: CH, text: welcome, disable_notification: true });
if (wm.ok) await api('pinChatMessage', { chat_id: CH, message_id: wm.result.message_id, disable_notification: true });

const p1 = `📰 Новость: OpenAI анонсировала мультимодальную архитектуру для видео и аудио

Новое поколение моделей OpenAI интегрирует обработку видео и аудио прямо в базовый движок — создавать и править сложные видеокадры можно через диалог. Для создателей контента это меньше этапов и меньшая задержка между идеей и результатом. На курсах 2B Media School мы уже внедряем такие рабочие процессы в модули режиссуры и пост-продакшена.

#2BMediaSchool #OpenAI #ИИ #МедиаНовости`;
await api('sendMessage', { chat_id: CH, text: p1 });
console.log('TG FIX DONE');

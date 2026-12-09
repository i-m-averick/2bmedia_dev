import nodemailer from 'nodemailer';
import { db } from './db.ts';
import { escapeHtml } from './security.ts';

export interface LeadNotificationPayload {
  id: number;
  name: string;
  phone: string;
  email: string;
  course_slug: string;
  course_name?: string;
  language: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  landing_page: string;
}

export interface TelegramConfigState {
  enabled: boolean;
  token: string;
  chatId: string;
  source: 'database' | 'env' | 'none';
  updatedAt: string | null;
}

export interface TelegramChannelConfigState {
  enabled: boolean;
  channelId: string;
  token: string;
  source: 'database' | 'env' | 'none';
}

export interface NewsPostPayload {
  slug: string;
  title_ro: string;
  brief_ro: string;
  published_at: string;
}

const TRANSLATED_TITLES: Record<string, string> = {
  ro: 'Cerere nouă de înscriere — 2B Media School',
  en: 'New Enrollment Lead — 2B Media School',
  ru: 'Новая заявка на обучение — 2B Media School',
};

function buildAdminLink(): string {
  const base = buildPublicBase();
  return `${base}/admin`;
}

function buildPublicBase(): string {
  return (process.env.APP_URL || process.env.VITE_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getTelegramConfig(): TelegramConfigState {
  const rows = db
    .prepare("SELECT key, value, updated_at FROM app_settings WHERE key IN ('telegram_enabled', 'telegram_bot_token', 'telegram_chat_id')")
    .all() as Array<{ key: string; value: string; updated_at: string }>;

  const map = new Map<string, { value: string; updated_at: string }>();
  for (const r of rows) {
    map.set(r.key, { value: r.value, updated_at: r.updated_at });
  }

  const dbToken = map.get('telegram_bot_token')?.value.trim() || '';
  const dbChatId = map.get('telegram_chat_id')?.value.trim() || '';
  const dbEnabledRaw = map.get('telegram_enabled')?.value;

  const envToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const envChatId = process.env.TELEGRAM_CHAT_ID?.trim() || '';

  const token = dbToken || envToken;
  const chatId = dbChatId || envChatId;
  const enabled = dbEnabledRaw !== undefined ? dbEnabledRaw === 'true' : Boolean(token && chatId);
  const source: 'database' | 'env' | 'none' =
    dbToken || dbChatId ? 'database' : envToken || envChatId ? 'env' : 'none';

  const latestUpdated =
    [map.get('telegram_enabled')?.updated_at, map.get('telegram_bot_token')?.updated_at, map.get('telegram_chat_id')?.updated_at]
      .filter(Boolean)
      .sort()
      .pop() || null;

  return { enabled, token, chatId, source, updatedAt: latestUpdated };
}

export function getTelegramChannelConfig(): TelegramChannelConfigState {
  const rows = db
    .prepare("SELECT key, value FROM app_settings WHERE key IN ('telegram_channel_enabled', 'telegram_channel_id')")
    .all() as Array<{ key: string; value: string }>;

  const map = new Map<string, string>();
  for (const r of rows) {
    map.set(r.key, r.value);
  }

  const dbChannelId = (map.get('telegram_channel_id') || '').trim();
  const dbEnabledRaw = map.get('telegram_channel_enabled');

  const envChannelId = process.env.TELEGRAM_CHANNEL_ID?.trim() || '';
  const envEnabledRaw = process.env.TELEGRAM_CHANNEL_ENABLED?.trim();

  const token = getTelegramConfig().token;
  const channelId = dbChannelId || envChannelId;

  const enabledRaw =
    dbEnabledRaw !== undefined ? dbEnabledRaw : envEnabledRaw !== undefined ? envEnabledRaw : '';

  const enabled = enabledRaw === 'true' && Boolean(channelId) && Boolean(token);

  const source: 'database' | 'env' | 'none' =
    dbChannelId || dbEnabledRaw ? 'database' : envChannelId || envEnabledRaw ? 'env' : 'none';

  return { enabled, channelId, token, source };
}

export function maskSecretToken(token: string): string {
  if (!token) return '';
  if (token.length <= 10) return `${token.slice(0, 2)}***${token.slice(-2)}`;
  return `${token.slice(0, 6)}••••••${token.slice(-4)}`;
}

export async function postTelegramHtml(
  token: string,
  chatId: string,
  text: string,
  retries = 3
): Promise<{ sent: boolean; error?: string }> {
  const endpoint = `https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`;
  let lastError = 'Unknown error';

  for (let attempt = 0; attempt < retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
        signal: controller.signal,
      });
      if (response.ok) {
        clearTimeout(timer);
        return { sent: true };
      }
      lastError = `HTTP ${response.status}: ${await response.text()}`;
    } catch (err) {
      lastError = err instanceof Error ? (controller.signal.aborted ? 'Telegram request timed out after 10s' : err.message) : String(err);
    } finally {
      clearTimeout(timer);
    }
    if (attempt < retries - 1) {
      await sleep(400 * Math.pow(2, attempt));
    }
  }

  return { sent: false, error: lastError };
}

export async function sendTelegramLeadAlert(lead: LeadNotificationPayload): Promise<{ sent: boolean; error?: string }> {
  const cfg = getTelegramConfig();
  if (!cfg.enabled) {
    return { sent: false, error: 'Telegram notifications are disabled' };
  }
  if (!cfg.token || !cfg.chatId) {
    return { sent: false, error: 'Telegram credentials not configured' };
  }

  const title = TRANSLATED_TITLES[lead.language] || TRANSLATED_TITLES.ro;
  const adminUrl = buildAdminLink();
  const utmSummary = [lead.utm_source, lead.utm_medium, lead.utm_campaign].filter(Boolean).join(' / ') || 'direct';
  const courseDisplay = lead.course_name || lead.course_slug || '—';

  const text = [
    `<b>${escapeHtml(title)}</b>`,
    ``,
    `<b>ID:</b> #${lead.id}`,
    `<b>Course:</b> ${escapeHtml(courseDisplay)}`,
    `<b>Name:</b> ${escapeHtml(lead.name)}`,
    `<b>Phone:</b> ${escapeHtml(lead.phone)}`,
    `<b>Email:</b> ${escapeHtml(lead.email)}`,
    `<b>Language:</b> ${escapeHtml(lead.language.toUpperCase())}`,
    `<b>UTM:</b> ${escapeHtml(utmSummary)}`,
    `<b>Landing:</b> ${escapeHtml(lead.landing_page || '/')}`,
    ``,
    `<a href="${escapeHtml(adminUrl)}">Open Admin CRM</a>`,
  ].join('\n');

  const res = await postTelegramHtml(cfg.token, cfg.chatId, text, 3);
  if (!res.sent && res.error) {
    console.error('[Telegram Notification Error]', res.error);
  }
  return res;
}

export async function sendTelegramNewsPost(article: NewsPostPayload): Promise<{ sent: boolean; error?: string }> {
  const cfg = getTelegramChannelConfig();
  if (!cfg.enabled || !cfg.channelId || !cfg.token) {
    return { sent: false, error: 'channel not configured' };
  }

  const title = String(article.title_ro || '').trim();
  const brief = String(article.brief_ro || '').trim();
  const truncatedBrief = brief.length > 200 ? `${brief.slice(0, 200)}…` : brief;
  const publicUrl = `${buildPublicBase()}/ro/news/${encodeURIComponent(article.slug)}`;

  const text = [
    `<b>${escapeHtml(title)}</b>`,
    ``,
    escapeHtml(truncatedBrief),
    `<a href="${escapeHtml(publicUrl)}">Citește articolul →</a>`,
  ].join('\n');

  const res = await postTelegramHtml(cfg.token, cfg.channelId, text, 3);
  if (!res.sent && res.error) {
    console.error('[Telegram Content Post Error]', res.error);
  }
  return res;
}

export async function sendTelegramTestMessage(
  overrideToken?: string,
  overrideChatId?: string
): Promise<{ sent: boolean; error?: string }> {
  const cfg = getTelegramConfig();
  const token = (overrideToken || '').trim() || cfg.token;
  const chatId = (overrideChatId || '').trim() || cfg.chatId;

  if (!token || !chatId) {
    return { sent: false, error: 'Both Bot Token and Chat ID are required to send a test alert.' };
  }

  const text = [
    `<b>2B Media School — Test Notification</b>`,
    ``,
    `Telegram lead delivery is connected and active.`,
    `Admin CRM: ${escapeHtml(buildAdminLink())}`,
  ].join('\n');

  return postTelegramHtml(token, chatId, text, 1);
}

function createSmtpTransporter() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!host || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user, pass },
  });
}

export async function dispatchLeadNotifications(lead: LeadNotificationPayload): Promise<void> {
  await sendTelegramLeadAlert(lead);
}

export async function sendPasswordResetEmail(toEmail: string, resetUrl: string): Promise<{ sent: boolean }> {
  const transporter = createSmtpTransporter();
  if (!transporter) {
    return { sent: false };
  }
  const from = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim() || 'no-reply@2bmediaschool.md';
  try {
    await transporter.sendMail({
      from,
      to: toEmail,
      subject: '2B Media School Admin — Password Reset',
      html: `
        <p>You requested a password reset for the 2B Media School Admin console.</p>
        <p><a href="${escapeHtml(resetUrl)}">Reset your password</a> (valid for 30 minutes).</p>
      `,
    });
    return { sent: true };
  } catch (err) {
    console.error('[SMTP Reset Error]', err);
    return { sent: false };
  }
}

import path from 'node:path';
import './server/bootstrap-env.ts';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import express, { type NextFunction, type Request, type Response } from 'express';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import multer from 'multer';
import { db, getUploadDir, initSchema, purgeExpiredLeads } from './server/db.ts';
import {
  dispatchLeadNotifications,
  getTelegramChannelConfig,
  getTelegramConfig,
  maskSecretToken,
  sendPasswordResetEmail,
  sendTelegramNewsPost,
  sendTelegramTestMessage,
} from './server/notifications.ts';
import {
  checkRateLimit,
  hashPassword,
  isValidSlug,
  sanitizePlainText,
  sanitizeRichHtml,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
  type AuthTokenPayload,
} from './server/security.ts';
import { seedInitialData } from './server/seed.ts';
import { NEUTRAL_DICTIONARY } from './server/neutralContent.ts';
import { NEUTRAL_LEGAL } from './server/neutralLegal.ts';

initSchema();

if (process.env.__SESSION_SECRET_EXPLICIT !== 'true' && process.env.PUBLIC_PREVIEW_MODE !== 'true') {
  try {
    const existingSecret = db.prepare("SELECT value FROM app_settings WHERE key = 'internal_session_secret'").get() as
      | { value: string }
      | undefined;
    if (existingSecret?.value && existingSecret.value.length >= 32) {
      process.env.SESSION_SECRET = existingSecret.value;
    } else if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32) {
      db.prepare('INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)').run(
        'internal_session_secret',
        process.env.SESSION_SECRET,
        new Date().toISOString()
      );
    }
  } catch {
    // Keep runtime random SESSION_SECRET if app_settings cannot be read/written
  }
}

seedInitialData();
purgeExpiredLeads();

// ---- Core helpers (auth, audit, CSRF, IP, socials, upload dir) ----
type AuthenticatedRequest = Request & { user?: AuthTokenPayload };

const uploadDir = getUploadDir();

function constantTimeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

function checkSameOrigin(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD') {
    next();
    return;
  }
  const origin = req.headers.origin || '';
  const referer = req.headers.referer || '';
  if (!origin && !referer) {
    next();
    return;
  }

  const allowedOrigins = new Set<string>();
  const addHostOrigins = (rawHost: string | undefined) => {
    if (!rawHost) return;
    for (const part of rawHost.split(',')) {
      const h = part.trim();
      if (!h) continue;
      allowedOrigins.add(`https://${h}`);
      allowedOrigins.add(`http://${h}`);
    }
  };

  addHostOrigins(req.get('host'));
  const fwdHost = req.headers['x-forwarded-host'];
  addHostOrigins(Array.isArray(fwdHost) ? fwdHost.join(',') : fwdHost);
  addHostOrigins(process.env.DOMAIN);

  for (const rawUrl of [process.env.APP_URL, process.env.VITE_BASE_URL]) {
    if (!rawUrl) continue;
    try {
      allowedOrigins.add(new URL(rawUrl).origin);
    } catch {
      // ignore invalid configured URL
    }
  }

  let requestOrigin = '';
  try {
    if (origin) {
      requestOrigin = new URL(origin).origin;
    } else if (referer) {
      requestOrigin = new URL(referer).origin;
    }
  } catch {
    requestOrigin = '';
  }

  if (!requestOrigin || !allowedOrigins.has(requestOrigin)) {
    res.status(403).json({ error: 'Blocked: cross-origin request', code: 'csrf_blocked' });
    return;
  }
  next();
}

function writeAudit(
  actorId: number | string,
  actorEmail: string,
  action: string,
  targetType: string,
  targetId: string | number,
  details: string = ''
): void {
  const now = new Date().toISOString();
  db
    .prepare(
      'INSERT INTO audit_logs (actor_id, actor_email, action, target_type, target_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(typeof actorId === 'number' ? actorId : null, actorEmail, action, targetType, String(targetId), details, now);
}

function requireAuth(roles?: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : header;
    const payload = verifyAuthToken(token);
    if (!payload) {
      res.status(401).json({ error: 'Authentication required', code: 'unauthorized' });
      return;
    }
    if (roles && roles.length > 0 && !roles.includes(payload.role)) {
      res.status(403).json({ error: 'Insufficient permissions', code: 'forbidden' });
      return;
    }
    (req as AuthenticatedRequest).user = payload;
    next();
  };
}

const SOCIAL_PLATFORMS: Array<{ id: 'yt' | 'tiktok' | 'tg' | 'ig'; label: string; dbKey: string }> = [
  { id: 'yt', label: 'YouTube', dbKey: 'social_yt' },
  { id: 'tiktok', label: 'TikTok', dbKey: 'social_tiktok' },
  { id: 'tg', label: 'Telegram', dbKey: 'social_tg' },
  { id: 'ig', label: 'Instagram', dbKey: 'social_ig' },
];

function getSocialLinksConfig(): Array<{ id: 'yt' | 'tiktok' | 'tg' | 'ig'; label: string; url: string }> {
  const rows = db
    .prepare("SELECT key, value FROM app_settings WHERE key IN ('social_yt','social_tiktok','social_tg','social_ig')")
    .all() as Array<{ key: string; value: string }>;
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return SOCIAL_PLATFORMS.map((p) => ({
    id: p.id,
    label: p.label,
    url: map.get(p.dbKey) ?? '',
  }));
}

const CONTENT_SETTING_KEYS = [
  'site_contact_phone',
  'site_contact_email',
  'site_brand_subline',
  'form_show_message',
  'form_show_contact_time',
  'form_show_marketing',
] as const;

const CONTENT_JSON_KEYS = [
  'site_texts_ro',
  'site_texts_en',
  'site_texts_ru',
  'legal_docs_ro',
  'legal_docs_en',
  'legal_docs_ru',
] as const;

const FORBIDDEN_JSON_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeContentTree(value: unknown, depth = 0): unknown {
  if (depth > 6) return '';
  if (typeof value === 'string') {
    return sanitizePlainText(value.trim().slice(0, 4000));
  }
  if (Array.isArray(value)) {
    return value.slice(0, 30).map((item) => sanitizeContentTree(item, depth + 1));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_JSON_KEYS.has(k) || k.length > 64) continue;
      out[k] = sanitizeContentTree(v, depth + 1);
    }
    return out;
  }
  return undefined;
}

function getContentPayload() {
  const allKeys = [...CONTENT_SETTING_KEYS, ...CONTENT_JSON_KEYS];
  const placeholders = allKeys.map(() => '?').join(', ');
  const rows = db
    .prepare(`SELECT key, value FROM app_settings WHERE key IN (${placeholders})`)
    .all(...allKeys) as Array<{ key: string; value: string }>;
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const content: Record<string, string> = {};
  for (const key of CONTENT_SETTING_KEYS) {
    content[key] = map.get(key) ?? '';
  }

  const parseJsonMap = (key: string): Record<string, unknown> => {
    const raw = map.get(key);
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  };

  return {
    content,
    dictionary: {
      ro: parseJsonMap('site_texts_ro'),
      en: parseJsonMap('site_texts_en'),
      ru: parseJsonMap('site_texts_ru'),
    },
    legal: {
      ro: parseJsonMap('legal_docs_ro'),
      en: parseJsonMap('legal_docs_en'),
      ru: parseJsonMap('legal_docs_ru'),
    },
    contacts: {
      phone: content.site_contact_phone || '',
      email: content.site_contact_email || '',
      brandSubline: content.site_brand_subline || '',
    },
    formSettings: {
      showMessage: content.form_show_message === 'true',
      showContactTime: content.form_show_contact_time === 'true',
      showMarketing: content.form_show_marketing === 'true',
    },
  };
}

const SEO_SETTING_KEYS = [
  'seo_site_name',
  'seo_canonical_base',
  'seo_allow_indexing',
  'seo_default_og_image',
  'seo_google_verification',
  'seo_home_title_ro',
  'seo_home_title_en',
  'seo_home_title_ru',
  'seo_home_desc_ro',
  'seo_home_desc_en',
  'seo_home_desc_ru',
  'seo_og_title_ro',
  'seo_og_title_en',
  'seo_og_title_ru',
  'seo_og_desc_ro',
  'seo_og_desc_en',
  'seo_og_desc_ru',
] as const;

const SEO_DEFAULTS: Record<(typeof SEO_SETTING_KEYS)[number], string> = {
  seo_site_name: '',
  seo_canonical_base: '',
  seo_allow_indexing: 'true',
  seo_default_og_image: '',
  seo_google_verification: '',
  seo_home_title_ro: '',
  seo_home_title_en: '',
  seo_home_title_ru: '',
  seo_home_desc_ro: '',
  seo_home_desc_en: '',
  seo_home_desc_ru: '',
  seo_og_title_ro: '',
  seo_og_title_en: '',
  seo_og_title_ru: '',
  seo_og_desc_ro: '',
  seo_og_desc_en: '',
  seo_og_desc_ru: '',
};

function getSeoSettings(): Record<string, string> {
  const placeholders = SEO_SETTING_KEYS.map(() => '?').join(', ');
  const rows = db
    .prepare(`SELECT key, value FROM app_settings WHERE key IN (${placeholders})`)
    .all(...SEO_SETTING_KEYS) as Array<{ key: string; value: string }>;
  const seo: Record<string, string> = { ...SEO_DEFAULTS };
  for (const r of rows) {
    if (r.key === 'seo_allow_indexing') {
      seo[r.key] = r.value === 'false' ? 'false' : 'true';
    } else if (r.key === 'seo_site_name') {
      seo[r.key] = r.value.trim() || SEO_DEFAULTS.seo_site_name;
    } else if (r.key === 'seo_default_og_image') {
      seo[r.key] = r.value.trim() || SEO_DEFAULTS.seo_default_og_image;
    } else {
      seo[r.key] = r.value;
    }
  }
  return seo;
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolvePublicBaseUrl(req: Request, seo?: Record<string, string>): string {
  const configured = seo?.seo_canonical_base?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // ignore invalid stored canonical base
    }
  }
  return (process.env.APP_URL || process.env.VITE_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
}

const TRUST_PROXY_HOPS = (() => {
  const val = process.env.TRUST_PROXY_HOPS;
  if (val && typeof val === 'string') {
    const trimmed = val.trim();
    if (/^[1-9]\d*$/.test(trimmed)) {
      const parsed = parseInt(trimmed, 10);
      if (parsed > 0) return parsed;
    }
  }
  if (process.env.TRUST_PROXY === 'true') {
    return 1;
  }
  return false;
})();

const app = express();
if (TRUST_PROXY_HOPS !== false && !isNaN(TRUST_PROXY_HOPS)) {
  app.set('trust proxy', TRUST_PROXY_HOPS);
} else {
  app.set('trust proxy', false);
}

// ============================================================
// PUBLIC PREVIEW BASIC AUTH MIDDLEWARE
// ============================================================
const isPublicPreviewMode = process.env.PUBLIC_PREVIEW_MODE === 'true';

if (isPublicPreviewMode) {
  app.use((req, res, next) => {
    // Health check bypasses basic auth with no sensitive details
    if (req.path === '/api/health') {
      next();
      return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Basic ')) {
      res.setHeader('WWW-Authenticate', 'Basic realm="2B Media School Preview"');
      res.status(401).json({ error: 'Authentication required', code: 'preview_auth_required' });
      return;
    }

    try {
      const base64Credentials = authHeader.slice('Basic '.length).trim();
      const credentials = Buffer.from(base64Credentials, 'base64').toString('utf8');
      const colonIndex = credentials.indexOf(':');
      if (colonIndex === -1) {
        res.setHeader('WWW-Authenticate', 'Basic realm="2B Media School Preview"');
        res.status(401).json({ error: 'Invalid credentials format', code: 'preview_auth_invalid' });
        return;
      }
      const user = credentials.slice(0, colonIndex);
      const pass = credentials.slice(colonIndex + 1);

      const expectedUser = process.env.PREVIEW_ACCESS_USER || '';
      const expectedPass = process.env.PREVIEW_ACCESS_PASSWORD || '';

      const userOk = user.length > 0 && expectedUser.length > 0 && constantTimeEqual(user, expectedUser);
      const passOk = pass.length > 0 && expectedPass.length > 0 && constantTimeEqual(pass, expectedPass);

      if (!userOk || !passOk) {
        res.setHeader('WWW-Authenticate', 'Basic realm="2B Media School Preview"');
        res.status(401).json({ error: 'Invalid preview credentials', code: 'preview_auth_unauthorized' });
        return;
      }
    } catch {
      res.setHeader('WWW-Authenticate', 'Basic realm="2B Media School Preview"');
      res.status(401).json({ error: 'Authentication parsing failed', code: 'preview_auth_error' });
      return;
    }

    next();
  });
}

app.use(express.json({ limit: '1mb' }));

// Preview mode API restriction middleware:
// Deny every /api/admin* and every mutating API route EXCEPT exactly POST /api/public/leads.
if (isPublicPreviewMode) {
  app.use('/api', (req, res, next) => {
    if (req.path.startsWith('/admin') || req.path === '/admin') {
      res.status(403).json({ error: 'Admin interface disabled in public preview mode', code: 'preview_mode_disabled' });
      return;
    }
    // Allow GET requests and exactly POST /api/public/leads
    const isLeadsPost = req.method === 'POST' && (req.path === '/public/leads' || req.path === '/leads');
    if (req.method !== 'GET' && !isLeadsPost) {
      res.status(403).json({ error: 'Mutating operations disabled in public preview mode', code: 'preview_mode_disabled' });
      return;
    }
    next();
  });
}

// ============================================================
// PUBLIC DATA ENDPOINTS
// ============================================================
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/public/courses', (_req, res) => {
  const courses = db.prepare('SELECT * FROM courses WHERE active = 1 ORDER BY order_index ASC, id ASC').all();
  res.json({ courses });
});

app.get('/api/public/courses/:slug', (req, res) => {
  const course = db
    .prepare('SELECT * FROM courses WHERE slug = ? AND active = 1')
    .get(String(req.params.slug || ''));
  if (!course) {
    res.status(404).json({ error: 'Course not found' });
    return;
  }
  res.json({ course });
});

app.get('/api/public/news', (_req, res) => {
  const news = db
    .prepare("SELECT * FROM news WHERE status = 'published' ORDER BY order_index ASC, published_at DESC, id DESC")
    .all();
  res.json({ news });
});

app.get('/api/public/news/:slug', (req, res) => {
  const article = db
    .prepare("SELECT * FROM news WHERE slug = ? AND status = 'published'")
    .get(String(req.params.slug || ''));
  if (!article) {
    res.status(404).json({ error: 'Article not found' });
    return;
  }
  res.json({ article });
});

app.get('/api/public/faqs', (_req, res) => {
  const faqs = db.prepare('SELECT * FROM faqs WHERE active = 1 ORDER BY order_index ASC, id ASC').all();
  res.json({ faqs });
});

app.get('/api/public/socials', (_req, res) => {
  res.json({ socials: getSocialLinksConfig() });
});

app.get('/api/public/content', (_req, res) => {
  res.json(getContentPayload());
});

app.get('/api/public/seo', (_req, res) => {
  res.json({ seo: getSeoSettings() });
});

function isPlausibleNationalNumber(national: string): boolean {
  if (!national || national.length < 6) return false;
  if (new Set(national.split('')).size < 3) return false;
  let ascending = true;
  let descending = true;
  for (let i = 1; i < national.length; i++) {
    const diff = national.charCodeAt(i) - national.charCodeAt(i - 1);
    if (diff !== 1) ascending = false;
    if (diff !== -1) descending = false;
  }
  return !ascending && !descending;
}

function isValidEmailAddress(raw: string): boolean {
  const value = String(raw || '').trim().toLowerCase();
  if (!value || value.length > 180) return false;
  const parts = value.split('@');
  if (parts.length !== 2) return false;
  const local = parts[0];
  const domain = parts[1];
  if (!local || local.length > 64) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  if (!/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+$/.test(local)) return false;
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(domain)) return false;
  return /\.[a-z]{2,}$/.test(domain);
}

app.post('/api/public/leads', async (req, res) => {
  const ip = getClientIp(req);
  if (!checkRateLimit(`lead_ip:${ip}`, 10, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many requests, please try again later', code: 'rate_limited' });
    return;
  }
  const body = req.body || {};

  // 1. Honeypot check
  if (typeof body.website_url === 'string' && body.website_url.trim().length > 0) {
    res.status(400).json({ error: 'Spam detected', code: 'spam_honeypot' });
    return;
  }

  // 2. Time-trap check (minimum ~1s; autofill users can legitimately be fast)
  const openedAt = Number(body.form_opened_at || 0);
  if (openedAt > 0 && Date.now() - openedAt < 900) {
    res.status(400).json({ error: 'Submitted too quickly', code: 'spam_timetrap' });
    return;
  }

  // 3. Required core fields (HARD RULE: name, phone, email, course_slug all mandatory)
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const courseSlug = typeof body.course_slug === 'string' ? body.course_slug.trim().slice(0, 120) : '';
  const consentPrivacy = body.consent_privacy === true;

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2 || name.length > 120) {
    fieldErrors.name = 'invalid_name';
  }

  const courseRow = courseSlug
    ? (db.prepare('SELECT slug, name_ro, name_en, name_ru FROM courses WHERE slug = ? AND active = 1').get(courseSlug) as
        | { slug: string; name_ro: string; name_en: string; name_ru: string }
        | undefined)
    : undefined;

  if (!courseSlug || !courseRow) {
    fieldErrors.course_slug = 'invalid_course';
  }

  const parsedPhone = parsePhoneNumberFromString(rawPhone, 'MD');
  if (!rawPhone || !parsedPhone || !parsedPhone.isValid() || !isPlausibleNationalNumber(parsedPhone.nationalNumber || '')) {
    fieldErrors.phone = 'invalid_phone';
  }

  if (!isValidEmailAddress(email)) {
    fieldErrors.email = 'invalid_email';
  }

  if (!consentPrivacy) {
    fieldErrors.consent_privacy = 'consent_required';
  }

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({ error: 'Validation failed', fields: fieldErrors });
    return;
  }

  // 4. Rate limiting per Email (IP rate limit already applied at start)
  if (!checkRateLimit(`lead_email:${email}`, 5, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many requests, please try again later', code: 'rate_limited' });
    return;
  }

  // 5. Cloudflare Turnstile verification (if either site key or secret key is configured, both must be present and verified)
  const turnstileSiteKey = process.env.VITE_TURNSTILE_SITE_KEY?.trim();
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (turnstileSiteKey || turnstileSecret) {
    if (!turnstileSiteKey || !turnstileSecret) {
      res.status(500).json({ error: 'Captcha misconfigured' });
      return;
    }
    const token = typeof body.turnstile_token === 'string' ? body.turnstile_token : '';
    if (!token || token.length > 2048) {
      res.status(400).json({ error: 'Captcha verification required', code: 'turnstile_missing' });
      return;
    }
    try {
      const verifyResp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret: turnstileSecret, response: token, remoteip: ip }),
      });
      const verifyJson = (await verifyResp.json()) as { success?: boolean };
      if (!verifyJson.success) {
        res.status(400).json({ error: 'Captcha verification failed', code: 'turnstile_failed' });
        return;
      }
    } catch {
      res.status(502).json({ error: 'Captcha verification service error' });
      return;
    }
  }

  const now = new Date().toISOString();
  const normalizedPhone = parsedPhone!.format('E.164');
  const language = ['ro', 'en', 'ru'].includes(String(body.language)) ? String(body.language) : 'ro';
  const subscribeMarketing = body.subscribe_marketing === true ? 1 : 0;

  const utmSource = String(body.utm_source || '').slice(0, 180);
  const utmMedium = String(body.utm_medium || '').slice(0, 180);
  const utmCampaign = String(body.utm_campaign || '').slice(0, 180);
  const utmTerm = String(body.utm_term || '').slice(0, 180);
  const utmContent = String(body.utm_content || '').slice(0, 180);
  const gclid = String(body.gclid || '').slice(0, 255);
  const fbclid = String(body.fbclid || '').slice(0, 255);
  const referrer = String(body.referrer || req.headers.referer || '').slice(0, 500);
  const landingPage = String(body.landing_page || '/').slice(0, 500);
  const userAgent = String(req.headers['user-agent'] || '').slice(0, 500);
  const sessionId = String(body.session_id || crypto.randomUUID()).slice(0, 128);
  const sourceFormId = String(body.source_form_id || 'landing_main_form').slice(0, 120);
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1000) : '';
  const preferredContactTime =
    typeof body.preferred_contact_time === 'string' ? body.preferred_contact_time.trim().slice(0, 120) : '';

  const insertResult = db
    .prepare(
      `INSERT INTO leads (
        name, phone, email, course_slug, language, status, source_form_id,
        consent_privacy_bool, consent_privacy_version, consent_privacy_ts,
        subscribe_marketing_bool, subscribe_marketing_ts, double_optin_confirmed,
        utm_source, utm_medium, utm_campaign, utm_term, utm_content,
        gclid, fbclid, referrer, landing_page, ip, user_agent, session_id,
        message, preferred_contact_time,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'new', ?, 1, 'v1.0-2026', ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      name,
      normalizedPhone,
      email,
      courseSlug,
      language,
      sourceFormId,
      now,
      subscribeMarketing,
      subscribeMarketing ? now : null,
      utmSource,
      utmMedium,
      utmCampaign,
      utmTerm,
      utmContent,
      gclid,
      fbclid,
      referrer,
      landingPage,
      ip,
      userAgent,
      sessionId,
      message,
      preferredContactTime,
      now,
      now
    );

  const leadId = Number(insertResult.lastInsertRowid);
  db.prepare('INSERT INTO lead_history (lead_id, actor_name, action, delta_json, created_at) VALUES (?, ?, ?, ?, ?)').run(
    leadId,
    'WebForm',
    'lead_created',
    JSON.stringify({ status: 'new', course_slug: courseSlug, source_form_id: sourceFormId, language }),
    now
  );

  const courseTitle =
    language === 'ru'
      ? courseRow!.name_ru
      : language === 'en'
        ? courseRow!.name_en
        : courseRow!.name_ro;

  // Fire and log Telegram notification asynchronously if not in public preview mode
  if (!isPublicPreviewMode) {
    void dispatchLeadNotifications({
      id: leadId,
      name,
      phone: normalizedPhone,
      email,
      course_slug: courseSlug,
      course_name: courseTitle || courseSlug,
      language,
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
      landing_page: landingPage,
    });
  }

  res.status(201).json({ ok: true, id: leadId });
});

app.post('/api/public/consent', (req, res) => {
  const ip = getClientIp(req);
  if (!checkRateLimit(`consent_ip:${ip}`, 30, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many requests', code: 'rate_limited' });
    return;
  }
  const body = req.body || {};
  const sessionId =
    typeof body.session_id === 'string' && body.session_id.trim().length > 0
      ? body.session_id.trim().slice(0, 128)
      : crypto.randomUUID();
  const analytics = body.analytics === true ? 1 : 0;
  const marketing = body.marketing === true ? 1 : 0;
  const userAgent = String(req.headers['user-agent'] || '').slice(0, 500);
  const now = new Date().toISOString();

  db.prepare(
    'INSERT INTO cookie_consents (session_id, necessary, analytics, marketing, ip, user_agent, created_at) VALUES (?, 1, ?, ?, ?, ?, ?)'
  ).run(sessionId, analytics, marketing, ip, userAgent, now);

  res.status(201).json({ ok: true });
});

// ============================================================
// SEO: SITEMAP.XML & ROBOTS.TXT
// ============================================================
app.get('/robots.txt', (req, res) => {
  const seo = getSeoSettings();
  if (seo.seo_allow_indexing === 'false') {
    res.type('text/plain').send('User-agent: *\nDisallow: /\n');
    return;
  }
  const base = resolvePublicBaseUrl(req, seo);
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (req, res) => {
  const seo = getSeoSettings();
  const base = resolvePublicBaseUrl(req, seo);
  const langs = ['ro', 'en', 'ru'];
  const courses = db.prepare('SELECT slug, updated_at FROM courses WHERE active = 1').all() as Array<{ slug: string; updated_at: string }>;
  const news = db.prepare("SELECT slug, updated_at FROM news WHERE status = 'published'").all() as Array<{ slug: string; updated_at: string }>;
  const legalDocs = ['privacy-policy', 'cookie-policy', 'terms', 'consent-processing', 'enrollment-rules', 'minors-policy'];

  const urls: string[] = [];
  for (const lang of langs) {
    const homeLoc = lang === 'ro' ? `${base}/` : `${base}/${lang}`;
    urls.push(`<url><loc>${escapeXml(homeLoc)}</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>`);
    urls.push(`<url><loc>${escapeXml(`${base}/${lang}/news`)}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`);
    for (const c of courses) {
      urls.push(`<url><loc>${escapeXml(`${base}/${lang}/courses/${c.slug}`)}</loc><lastmod>${escapeXml(c.updated_at.slice(0, 10))}</lastmod><priority>0.9</priority></url>`);
    }
    for (const n of news) {
      urls.push(`<url><loc>${escapeXml(`${base}/${lang}/news/${n.slug}`)}</loc><lastmod>${escapeXml(n.updated_at.slice(0, 10))}</lastmod><priority>0.7</priority></url>`);
    }
    for (const d of legalDocs) {
      urls.push(`<url><loc>${escapeXml(`${base}/${lang}/legal/${d}`)}</loc><priority>0.3</priority></url>`);
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

// ============================================================
// ADMIN AUTH & 2FA TOTP ROUTES
// ============================================================
app.get('/api/admin/auth/status', (_req, res) => {
  const count = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  const envConfigured = Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSCODE);
  const expectedToken = process.env.ADMIN_SETUP_TOKEN?.trim() || '';
  res.json({
    initialized: count > 0,
    envConfigured,
    setupRequiresToken: expectedToken.length >= 32,
  });
});

app.post('/api/admin/auth/setup', checkSameOrigin, async (req, res) => {
  const clientIp = getClientIp(req);
  if (!checkRateLimit(`admin_setup_ip:${clientIp}`, 5, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many requests, please try again later' });
    return;
  }

  // Optional ADMIN_SETUP_TOKEN gate: only enforced if explicitly configured (>= 32 chars).
  // Otherwise, first-run claim is open strictly until the first user is atomically created.
  const expectedToken = process.env.ADMIN_SETUP_TOKEN?.trim() || '';
  if (expectedToken.length >= 32) {
    const headerToken = typeof req.headers['x-admin-setup-token'] === 'string' ? req.headers['x-admin-setup-token'].trim() : '';
    const tokenOk = headerToken.length > 0 && constantTimeEqual(headerToken, expectedToken);
    if (!tokenOk) {
      res.status(403).json({ error: 'Setup requires a valid ADMIN_SETUP_TOKEN header (32+ chars)' });
      return;
    }
  }

  // Atomic check and insert using BEGIN IMMEDIATE transaction pattern compatible with node:sqlite DatabaseSync
  const body = req.body || {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const name = typeof body.name === 'string' ? body.name.trim() : 'Administrator';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Valid email is required' });
    return;
  }
  if (password.length < 10) {
    res.status(400).json({ error: 'Password must be at least 10 characters' });
    return;
  }

  db.exec('BEGIN IMMEDIATE;');
  try {
    const existingCount = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
    if (existingCount > 0) {
      db.exec('ROLLBACK;');
      res.status(409).json({ error: 'Admin account is already initialized' });
      return;
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(
        'INSERT INTO users (email, name, role, password_hash, totp_secret, totp_enabled, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)'
      )
      .run(email, name || 'Administrator', 'admin', hashPassword(password), '', now);
    db.exec('COMMIT;');

    const userId = Number(result.lastInsertRowid);
    const token = signAuthToken({ sub: userId, email, name: name || 'Administrator', role: 'admin' });
    writeAudit(userId, email, 'admin_setup_claimed', 'user', userId, 'First-run admin account created');

    res.status(201).json({
      token,
      user: { id: userId, email, name: name || 'Administrator', role: 'admin' },
    });
  } catch {
    try { db.exec('ROLLBACK;'); } catch {}
    res.status(500).json({ error: 'Failed to create admin account' });
  }
});

app.post('/api/admin/auth/login', checkSameOrigin, async (req, res) => {
  const ip = getClientIp(req);
  const body = req.body || {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!checkRateLimit(`admin_login:${ip}:${email}`, 8, 3 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many login attempts. Wait 3 minutes.' });
    return;
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
    | {
        id: number;
        email: string;
        name: string;
        role: 'admin' | 'editor' | 'manager';
        password_hash: string;
        totp_secret: string;
        totp_enabled: number;
      }
    | undefined;

  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const token = signAuthToken({ sub: user.id, email: user.email, name: user.name, role: user.role });
  writeAudit(user.id, user.email, 'admin_login', 'user', user.id, `IP ${ip}`);
  res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});

app.post('/api/admin/auth/reset-request', checkSameOrigin, async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const ip = getClientIp(req);
  if (!checkRateLimit(`pw_reset:${ip}`, 5, 15 * 60 * 1000)) {
    res.status(429).json({ error: 'Too many reset requests' });
    return;
  }
  const user = db.prepare('SELECT id, email FROM users WHERE email = ?').get(email) as { id: number; email: string } | undefined;
  if (user) {
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const now = new Date();
    const expires = new Date(now.getTime() + 30 * 60 * 1000);
    db.prepare('INSERT INTO password_resets (user_id, token_hash, expires_at, used, created_at) VALUES (?, ?, ?, 0, ?)').run(
      user.id,
      tokenHash,
      expires.toISOString(),
      now.toISOString()
    );
    const base = (process.env.APP_URL || process.env.VITE_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
    await sendPasswordResetEmail(user.email, `${base}/admin?reset=${rawToken}`);
  }
  // Always return generic success to avoid email enumeration
  res.json({ ok: true });
});

app.post('/api/admin/auth/reset-confirm', checkSameOrigin, (req, res) => {
  const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
  const newPassword = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!rawToken || newPassword.length < 10) {
    res.status(400).json({ error: 'Valid token and 10+ char password required' });
    return;
  }
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const row = db
    .prepare('SELECT * FROM password_resets WHERE token_hash = ? AND used = 0 ORDER BY id DESC LIMIT 1')
    .get(tokenHash) as { id: number; user_id: number; expires_at: string } | undefined;

  if (!row || new Date(row.expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'Reset token invalid or expired' });
    return;
  }

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), row.user_id);
  db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(row.id);
  writeAudit(row.user_id, 'password-reset', 'password_reset_confirmed', 'user', row.user_id, '');
  res.json({ ok: true });
});

app.get('/api/admin/me', requireAuth(), (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

app.get('/api/admin/users', requireAuth(['admin', 'manager', 'editor']), (_req, res) => {
  const users = db.prepare('SELECT id, email, name, role, totp_enabled, created_at FROM users ORDER BY id ASC').all();
  res.json({ users });
});

app.post('/api/admin/users', checkSameOrigin, requireAuth(['admin']), async (req: AuthenticatedRequest, res) => {
  const body = req.body || {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const role = ['admin', 'editor', 'manager'].includes(body.role) ? body.role : 'manager';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !name || password.length < 10) {
    res.status(400).json({ error: 'Email, name, and 10+ char password required' });
    return;
  }
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) {
    res.status(409).json({ error: 'User with this email already exists' });
    return;
  }
  const now = new Date().toISOString();
  const resInsert = db
    .prepare('INSERT INTO users (email, name, role, password_hash, totp_secret, totp_enabled, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)')
    .run(email, name, role, hashPassword(password), '', now);

  writeAudit(req.user!.sub, req.user!.email, 'user_created', 'user', Number(resInsert.lastInsertRowid), `${email} (${role})`);
  res.status(201).json({ id: Number(resInsert.lastInsertRowid), email, name, role });
});

// ============================================================
// ADMIN SETTINGS & CONTENT MANAGEMENT
// ============================================================
app.delete('/api/admin/users/:id', checkSameOrigin, requireAuth(['admin']), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(id) as { id: number; email: string; role: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  if (id === req.user!.sub) {
    res.status(400).json({ error: 'Cannot delete yourself' });
    return;
  }
  if (existing.role === 'admin') {
    const adminCount = (db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'").get() as { cnt: number }).cnt;
    if (adminCount <= 1) {
      res.status(400).json({ error: 'Cannot delete the last remaining administrator' });
      return;
    }
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  writeAudit(req.user!.sub, req.user!.email, 'user_deleted', 'user', id, existing.email);
  res.json({ ok: true });
});

app.patch('/api/admin/users/:id', checkSameOrigin, requireAuth(['admin']), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id, email, name, role FROM users WHERE id = ?').get(id) as { id: number; email: string; name: string; role: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const body = req.body || {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : existing.email;
  const name = typeof body.name === 'string' ? body.name.trim() : existing.name;
  const role = ['admin', 'editor', 'manager'].includes(body.role) ? body.role : existing.role;
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !name) {
    res.status(400).json({ error: 'Email and name are required' });
    return;
  }

  // Check email uniqueness if changed
  if (email !== existing.email) {
    const emailExists = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email, id);
    if (emailExists) {
      res.status(409).json({ error: 'User with this email already exists' });
      return;
    }
  }

  // Prevent demoting the last admin
  if (existing.role === 'admin' && role !== 'admin') {
    const adminCount = (db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'").get() as { cnt: number }).cnt;
    if (adminCount <= 1) {
      res.status(400).json({ error: 'Cannot demote the last remaining administrator' });
      return;
    }
  }

  if (password && password.length < 10) {
    res.status(400).json({ error: 'Password must be at least 10 characters if provided' });
    return;
  }

  if (password) {
    db.prepare('UPDATE users SET email = ?, name = ?, role = ?, password_hash = ? WHERE id = ?').run(
      email,
      name,
      role,
      hashPassword(password),
      id
    );
  } else {
    db.prepare('UPDATE users SET email = ?, name = ?, role = ? WHERE id = ?').run(
      email,
      name,
      role,
      id
    );
  }

  writeAudit(req.user!.sub, req.user!.email, 'user_updated', 'user', id, `${email} (${role})`);
  res.json({ id, email, name, role });
});

app.get('/api/admin/settings/content', requireAuth(['admin', 'editor']), (_req, res) => {
  res.json(getContentPayload());
});

app.put('/api/admin/settings/content', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const now = new Date().toISOString();
  const upsert = db.prepare(
    `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  );

  const flatSource =
    body.content && typeof body.content === 'object' && !Array.isArray(body.content)
      ? (body.content as Record<string, unknown>)
      : body;

  for (const key of CONTENT_SETTING_KEYS) {
    if (flatSource[key] !== undefined) {
      const val = typeof flatSource[key] === 'string' ? sanitizePlainText(flatSource[key].trim().slice(0, 1000)) : '';
      upsert.run(key, val, now);
    }
  }

  if (body.contacts && typeof body.contacts === 'object' && !Array.isArray(body.contacts)) {
    const contacts = body.contacts as Record<string, unknown>;
    if (typeof contacts.phone === 'string') {
      upsert.run('site_contact_phone', sanitizePlainText(contacts.phone.trim().slice(0, 60)), now);
    }
    if (typeof contacts.email === 'string') {
      upsert.run('site_contact_email', sanitizePlainText(contacts.email.trim().slice(0, 160)), now);
    }
    if (typeof contacts.brandSubline === 'string') {
      upsert.run('site_brand_subline', sanitizePlainText(contacts.brandSubline.trim().slice(0, 120)), now);
    }
  }

  if (body.formSettings && typeof body.formSettings === 'object' && !Array.isArray(body.formSettings)) {
    const formSettings = body.formSettings as Record<string, unknown>;
    if (typeof formSettings.showMessage === 'boolean') {
      upsert.run('form_show_message', formSettings.showMessage ? 'true' : 'false', now);
    }
    if (typeof formSettings.showContactTime === 'boolean') {
      upsert.run('form_show_contact_time', formSettings.showContactTime ? 'true' : 'false', now);
    }
    if (typeof formSettings.showMarketing === 'boolean') {
      upsert.run('form_show_marketing', formSettings.showMarketing ? 'true' : 'false', now);
    }
  }

  if (body.dictionary && typeof body.dictionary === 'object' && !Array.isArray(body.dictionary)) {
    const dictMap = body.dictionary as Record<string, unknown>;
    for (const lang of ['ro', 'en', 'ru'] as const) {
      if (dictMap[lang] && typeof dictMap[lang] === 'object' && !Array.isArray(dictMap[lang])) {
        const sanitizedTree = sanitizeContentTree(dictMap[lang]) as Record<string, unknown>;
        upsert.run(`site_texts_${lang}`, JSON.stringify(sanitizedTree), now);
      }
    }
  }

  if (body.legal && typeof body.legal === 'object' && !Array.isArray(body.legal)) {
    const legalMap = body.legal as Record<string, unknown>;
    for (const lang of ['ro', 'en', 'ru'] as const) {
      if (legalMap[lang] && typeof legalMap[lang] === 'object' && !Array.isArray(legalMap[lang])) {
        const sanitizedTree = sanitizeContentTree(legalMap[lang]);
        upsert.run(`legal_docs_${lang}`, JSON.stringify(sanitizedTree), now);
      }
    }
  }

  writeAudit(req.user!.sub, req.user!.email, 'content_settings_updated', 'settings', 'content', 'Updated website texts');
  res.json({ ok: true, ...getContentPayload() });
});

app.get('/api/admin/settings/seo', requireAuth(['admin', 'editor']), (_req, res) => {
  res.json({ seo: getSeoSettings() });
});

app.put('/api/admin/settings/seo', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const now = new Date().toISOString();
  const upsert = db.prepare(
    `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  );

  if (body.seo_canonical_base !== undefined) {
    const rawBase = typeof body.seo_canonical_base === 'string' ? body.seo_canonical_base.trim().slice(0, 300) : '';
    if (rawBase.length > 0) {
      let parsedOrigin = '';
      try {
        const parsed = new URL(rawBase);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          parsedOrigin = parsed.origin;
        }
      } catch {
        parsedOrigin = '';
      }
      if (!parsedOrigin) {
        res.status(400).json({ error: 'Канонический URL должен начинаться с https:// или http://' });
        return;
      }
      upsert.run('seo_canonical_base', parsedOrigin, now);
    } else {
      upsert.run('seo_canonical_base', '', now);
    }
  }

  if (body.seo_default_og_image !== undefined) {
    const rawOg = typeof body.seo_default_og_image === 'string' ? body.seo_default_og_image.trim().slice(0, 300) : '';
    if (rawOg.length > 0) {
      let validOg = rawOg.startsWith('/') && !rawOg.startsWith('//');
      if (!validOg) {
        try {
          const parsed = new URL(rawOg);
          validOg = parsed.protocol === 'https:' || parsed.protocol === 'http:';
        } catch {
          validOg = false;
        }
      }
      if (!validOg) {
        res.status(400).json({ error: 'OG-изображение должно быть локальным путём (/...) или URL https://' });
        return;
      }
      upsert.run('seo_default_og_image', rawOg, now);
    } else {
      upsert.run('seo_default_og_image', SEO_DEFAULTS.seo_default_og_image, now);
    }
  }

  if (body.seo_allow_indexing !== undefined) {
    const allow = body.seo_allow_indexing === false || body.seo_allow_indexing === 'false' ? 'false' : 'true';
    upsert.run('seo_allow_indexing', allow, now);
  }

  for (const key of SEO_SETTING_KEYS) {
    if (key === 'seo_canonical_base' || key === 'seo_default_og_image' || key === 'seo_allow_indexing') {
      continue;
    }
    if (body[key] !== undefined) {
      const maxLen = key.includes('_desc_') ? 320 : 160;
      const val = typeof body[key] === 'string' ? sanitizePlainText(body[key].trim().slice(0, maxLen)) : '';
      upsert.run(key, val, now);
    }
  }

  writeAudit(req.user!.sub, req.user!.email, 'seo_settings_updated', 'settings', 'seo', 'Updated SEO settings');
  res.json({ ok: true, seo: getSeoSettings() });
});

// ============================================================
// ADMIN MINI-CRM LEADS ROUTES
// ============================================================
function buildLeadFilters(query: Request['query']) {
  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (query.status && typeof query.status === 'string' && query.status !== 'all') {
    clauses.push('l.status = ?');
    params.push(query.status);
  }
  if (query.lang && typeof query.lang === 'string' && query.lang !== 'all') {
    clauses.push('l.language = ?');
    params.push(query.lang);
  }
  if (query.course_slug && typeof query.course_slug === 'string' && query.course_slug !== 'all') {
    clauses.push('l.course_slug = ?');
    params.push(query.course_slug);
  }
  if (query.utm_source && typeof query.utm_source === 'string') {
    clauses.push('l.utm_source LIKE ?');
    params.push(`%${query.utm_source.trim()}%`);
  }
  if (query.utm_medium && typeof query.utm_medium === 'string') {
    clauses.push('l.utm_medium LIKE ?');
    params.push(`%${query.utm_medium.trim()}%`);
  }
  if (query.utm_campaign && typeof query.utm_campaign === 'string') {
    clauses.push('l.utm_campaign LIKE ?');
    params.push(`%${query.utm_campaign.trim()}%`);
  }
  if (query.assigned_to && typeof query.assigned_to === 'string' && query.assigned_to !== 'all') {
    if (query.assigned_to === 'unassigned') {
      clauses.push('l.assigned_to IS NULL');
    } else {
      clauses.push('l.assigned_to = ?');
      params.push(Number(query.assigned_to));
    }
  }
  if (query.date_from && typeof query.date_from === 'string') {
    clauses.push('l.created_at >= ?');
    params.push(query.date_from);
  }
  if (query.date_to && typeof query.date_to === 'string') {
    clauses.push('l.created_at <= ?');
    params.push(`${query.date_to}T23:59:59.999Z`);
  }
  if (query.q && typeof query.q === 'string' && query.q.trim().length > 0) {
    const like = `%${query.q.trim()}%`;
    clauses.push(
      '(l.name LIKE ? OR l.phone LIKE ? OR l.email LIKE ? OR l.course_slug LIKE ? OR l.utm_source LIKE ? OR l.utm_medium LIKE ? OR l.utm_campaign LIKE ? OR l.utm_term LIKE ? OR l.utm_content LIKE ?)'
    );
    params.push(like, like, like, like, like, like, like, like, like);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  return { whereSql, params };
}

app.get('/api/admin/leads', requireAuth(['admin', 'manager', 'editor']), (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
  const offset = (page - 1) * limit;

  const { whereSql, params } = buildLeadFilters(req.query);
  const totalRow = db.prepare(`SELECT COUNT(*) as total FROM leads l ${whereSql}`).get(...params) as { total: number };
  const rows = db
    .prepare(
      `SELECT l.*, u.name as assigned_to_name
       FROM leads l
       LEFT JOIN users u ON l.assigned_to = u.id
       ${whereSql}
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  const stats = db
    .prepare(
      `SELECT
         COUNT(*) as total,
         SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as status_new,
         SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as status_in_progress,
         SUM(CASE WHEN status = 'closed_won' THEN 1 ELSE 0 END) as status_closed_won,
         SUM(CASE WHEN status = 'closed_lost' THEN 1 ELSE 0 END) as status_closed_lost,
         SUM(CASE WHEN status = 'spam' THEN 1 ELSE 0 END) as status_spam
       FROM leads`
    )
    .get();

  res.json({ leads: rows, total: totalRow.total, page, limit, stats });
});

function csvSafeCell(val: unknown): string {
  let str = val === null || val === undefined ? '' : String(val);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

app.get('/api/admin/leads/export.csv', requireAuth(['admin', 'manager']), (req, res) => {
  const { whereSql, params } = buildLeadFilters(req.query);
  const rows = db
    .prepare(
      `SELECT l.*, u.name as assigned_to_name
       FROM leads l
       LEFT JOIN users u ON l.assigned_to = u.id
       ${whereSql}
       ORDER BY l.created_at DESC, l.id DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  const headers = [
    'id',
    'created_at',
    'updated_at',
    'status',
    'course_slug',
    'name',
    'phone',
    'email',
    'language',
    'assigned_to_name',
    'source_form_id',
    'consent_privacy_bool',
    'consent_privacy_version',
    'consent_privacy_ts',
    'subscribe_marketing_bool',
    'subscribe_marketing_ts',
    'double_optin_confirmed',
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'gclid',
    'fbclid',
    'referrer',
    'landing_page',
    'ip',
    'user_agent',
    'session_id',
    'message',
    'preferred_contact_time',
    'comments',
    'history_summary',
  ];

  const getComments = db.prepare('SELECT author_name, body, created_at FROM lead_comments WHERE lead_id = ? ORDER BY created_at ASC');
  const getHistory = db.prepare('SELECT actor_name, action, delta_json, created_at FROM lead_history WHERE lead_id = ? ORDER BY created_at ASC');

  const lines = [headers.join(',')];
  for (const row of rows) {
    const comments = (getComments.all(Number(row.id)) as Array<{ author_name: string; body: string; created_at: string }>)
      .map((c) => `[${c.created_at}] ${c.author_name}: ${c.body}`)
      .join(' | ');
    const history = (getHistory.all(Number(row.id)) as Array<{ actor_name: string; action: string; delta_json: string; created_at: string }>)
      .map((h) => `[${h.created_at}] ${h.actor_name} ${h.action} ${h.delta_json}`)
      .join(' | ');

    const record: Record<string, unknown> = { ...row, comments, history_summary: history };
    lines.push(headers.map((h) => csvSafeCell(record[h])).join(','));
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="2b-leads-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(`\uFEFF${lines.join('\r\n')}`);
});

app.get('/api/admin/leads/:id', requireAuth(['admin', 'manager', 'editor']), (req, res) => {
  const id = Number(req.params.id);
  const lead = db
    .prepare(
      `SELECT l.*, u.name as assigned_to_name
       FROM leads l
       LEFT JOIN users u ON l.assigned_to = u.id
       WHERE l.id = ?`
    )
    .get(id);
  if (!lead) {
    res.status(404).json({ error: 'Lead not found' });
    return;
  }
  const comments = db.prepare('SELECT * FROM lead_comments WHERE lead_id = ? ORDER BY created_at ASC, id ASC').all(id);
  const history = db.prepare('SELECT * FROM lead_history WHERE lead_id = ? ORDER BY created_at DESC, id DESC').all(id);
  res.json({ lead, comments, history });
});

app.patch('/api/admin/leads/:id', checkSameOrigin, requireAuth(['admin', 'manager']), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM leads WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Lead not found' });
    return;
  }

  const body = req.body || {};
  const updates: string[] = [];
  const params: Array<string | number | null> = [];
  const delta: Record<string, { from: unknown; to: unknown }> = {};

  if (body.status !== undefined) {
    const allowed = ['new', 'in_progress', 'closed_won', 'closed_lost', 'spam'];
    if (!allowed.includes(String(body.status))) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }
    if (existing.status !== body.status) {
      updates.push('status = ?');
      params.push(String(body.status));
      delta.status = { from: existing.status, to: body.status };
    }
  }

  if (body.assigned_to !== undefined) {
    const nextAssignee = body.assigned_to === null || body.assigned_to === '' ? null : Number(body.assigned_to);
    if (existing.assigned_to !== nextAssignee) {
      updates.push('assigned_to = ?');
      params.push(nextAssignee);
      delta.assigned_to = { from: existing.assigned_to, to: nextAssignee };
    }
  }

  if (body.double_optin_confirmed !== undefined) {
    const nextOptin = body.double_optin_confirmed ? 1 : 0;
    if (existing.double_optin_confirmed !== nextOptin) {
      updates.push('double_optin_confirmed = ?');
      params.push(nextOptin);
      delta.double_optin_confirmed = { from: existing.double_optin_confirmed, to: nextOptin };
    }
  }

  if (updates.length === 0) {
    res.json({ lead: existing });
    return;
  }

  const now = new Date().toISOString();
  updates.push('updated_at = ?');
  params.push(now, id);
  db.prepare(`UPDATE leads SET ${updates.join(', ')} WHERE id = ?`).run(...params);

  db.prepare('INSERT INTO lead_history (lead_id, actor_id, actor_name, action, delta_json, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
    id,
    req.user!.sub,
    req.user!.name,
    'lead_updated',
    JSON.stringify(delta),
    now
  );
  writeAudit(req.user!.sub, req.user!.email, 'lead_updated', 'lead', id, JSON.stringify(delta));

  const updated = db
    .prepare(
      `SELECT l.*, u.name as assigned_to_name FROM leads l LEFT JOIN users u ON l.assigned_to = u.id WHERE l.id = ?`
    )
    .get(id);
  res.json({ lead: updated });
});

app.post('/api/admin/leads/:id/comments', checkSameOrigin, requireAuth(['admin', 'manager', 'editor']), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM leads WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ error: 'Lead not found' });
    return;
  }

  const commentBody = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
  const parentId = req.body?.parent_id ? Number(req.body.parent_id) : null;
  if (!commentBody || commentBody.length > 2000) {
    res.status(400).json({ error: 'Comment text must be 1-2000 characters' });
    return;
  }

  const now = new Date().toISOString();
  const result = db
    .prepare('INSERT INTO lead_comments (lead_id, parent_id, author_id, author_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, parentId, req.user!.sub, req.user!.name, commentBody, now);

  db.prepare('INSERT INTO lead_history (lead_id, actor_id, actor_name, action, delta_json, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
    id,
    req.user!.sub,
    req.user!.name,
    'comment_added',
    JSON.stringify({ comment_id: Number(result.lastInsertRowid), parent_id: parentId }),
    now
  );
  writeAudit(req.user!.sub, req.user!.email, 'lead_comment_added', 'lead', id, `Comment #${result.lastInsertRowid}`);

  const comment = db.prepare('SELECT * FROM lead_comments WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ comment });
});

app.delete('/api/admin/leads/:id/gdpr', checkSameOrigin, requireAuth(['admin']), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const lead = db.prepare('SELECT id, session_id FROM leads WHERE id = ?').get(id) as { id: number; session_id: string } | undefined;
  if (!lead) {
    res.status(404).json({ error: 'Lead not found' });
    return;
  }

  if (lead.session_id) {
    db.prepare('DELETE FROM cookie_consents WHERE session_id = ?').run(lead.session_id);
  }
  db.prepare('DELETE FROM leads WHERE id = ?').run(id);
  writeAudit(req.user!.sub, req.user!.email, 'gdpr_hard_delete', 'lead', `anonymized-${id}`, 'Hard deleted lead + comments + history + consent records');

  res.json({ ok: true });
});

// ============================================================
// ADMIN CMS: COURSES, NEWS, FAQ, MEDIA UPLOAD, AUDIT
// ============================================================
function parseOrderedIds(raw: unknown): number[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const seen = new Set<number>();
  const out: number[] = [];
  for (const val of raw) {
    const id = Number(val);
    if (!Number.isInteger(id) || id <= 0 || seen.has(id)) return null;
    seen.add(id);
    out.push(id);
  }
  return out;
}

app.get('/api/admin/courses', requireAuth(['admin', 'editor', 'manager']), (_req, res) => {
  const courses = db.prepare('SELECT * FROM courses ORDER BY order_index ASC, id ASC').all();
  res.json({ courses });
});

app.put('/api/admin/courses/reorder', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const orderedIds = parseOrderedIds(req.body?.orderedIds);
  if (!orderedIds) {
    res.status(400).json({ error: 'orderedIds must be a non-empty array of unique positive integers' });
    return;
  }
  const now = new Date().toISOString();
  const stmt = db.prepare('UPDATE courses SET order_index = ?, updated_at = ? WHERE id = ?');
  db.exec('BEGIN IMMEDIATE;');
  try {
    orderedIds.forEach((id, index) => {
      stmt.run(index + 1, now, id);
    });
    db.exec('COMMIT;');
  } catch (err) {
    try { db.exec('ROLLBACK;'); } catch {}
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to reorder courses' });
    return;
  }
  writeAudit(req.user!.sub, req.user!.email, 'courses_reordered', 'course', 'batch', orderedIds.join(','));
  const courses = db.prepare('SELECT * FROM courses ORDER BY order_index ASC, id ASC').all();
  res.json({ courses });
});

app.post('/api/admin/courses', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const slug = String(b.slug || '').trim().toLowerCase();
  if (!isValidSlug(slug)) {
    res.status(400).json({ error: 'Valid kebab-case slug required' });
    return;
  }
  const now = new Date().toISOString();
  try {
    const result = db
      .prepare(
        `INSERT INTO courses (
          slug, order_index, active, image_url,
          name_ro, name_en, name_ru,
          brief_ro, brief_en, brief_ru,
          full_ro, full_en, full_ru,
          program_ro, program_en, program_ru,
          audience_ro, audience_en, audience_ru,
          format_ro, format_en, format_ru,
          duration_ro, duration_en, duration_ru,
          seo_title_ro, seo_title_en, seo_title_ru,
          seo_desc_ro, seo_desc_en, seo_desc_ru,
          teacher_name, teacher_role_ro, teacher_role_en, teacher_role_ru, teacher_photo_url,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        slug,
        Number(b.order_index || 0),
        b.active ? 1 : 0,
        String(b.image_url || '/src/assets/images/course_video_production_1796423037242.jpg'),
        String(b.name_ro || ''),
        String(b.name_en || ''),
        String(b.name_ru || ''),
        String(b.brief_ro || ''),
        String(b.brief_en || ''),
        String(b.brief_ru || ''),
        sanitizeRichHtml(String(b.full_ro || '')),
        sanitizeRichHtml(String(b.full_en || '')),
        sanitizeRichHtml(String(b.full_ru || '')),
        sanitizeRichHtml(String(b.program_ro || '')),
        sanitizeRichHtml(String(b.program_en || '')),
        sanitizeRichHtml(String(b.program_ru || '')),
        String(b.audience_ro || ''),
        String(b.audience_en || ''),
        String(b.audience_ru || ''),
        String(b.format_ro || ''),
        String(b.format_en || ''),
        String(b.format_ru || ''),
        String(b.duration_ro || ''),
        String(b.duration_en || ''),
        String(b.duration_ru || ''),
        String(b.seo_title_ro || ''),
        String(b.seo_title_en || ''),
        String(b.seo_title_ru || ''),
        String(b.seo_desc_ro || ''),
        String(b.seo_desc_en || ''),
        String(b.seo_desc_ru || ''),
        String(b.teacher_name || ''),
        String(b.teacher_role_ro || ''),
        String(b.teacher_role_en || ''),
        String(b.teacher_role_ru || ''),
        String(b.teacher_photo_url || ''),
        now,
        now
      );
    const id = Number(result.lastInsertRowid);
    writeAudit(req.user!.sub, req.user!.email, 'course_created', 'course', id, slug);
    res.status(201).json({ course: db.prepare('SELECT * FROM courses WHERE id = ?').get(id) });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create course' });
  }
});

app.put('/api/admin/courses/:id', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  const slug = String(b.slug || '').trim().toLowerCase();
  if (!isValidSlug(slug)) {
    res.status(400).json({ error: 'Valid kebab-case slug required' });
    return;
  }
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE courses SET
      slug = ?, order_index = ?, active = ?, image_url = ?,
      name_ro = ?, name_en = ?, name_ru = ?,
      brief_ro = ?, brief_en = ?, brief_ru = ?,
      full_ro = ?, full_en = ?, full_ru = ?,
      program_ro = ?, program_en = ?, program_ru = ?,
      audience_ro = ?, audience_en = ?, audience_ru = ?,
      format_ro = ?, format_en = ?, format_ru = ?,
      duration_ro = ?, duration_en = ?, duration_ru = ?,
      seo_title_ro = ?, seo_title_en = ?, seo_title_ru = ?,
      seo_desc_ro = ?, seo_desc_en = ?, seo_desc_ru = ?,
      teacher_name = ?, teacher_role_ro = ?, teacher_role_en = ?, teacher_role_ru = ?, teacher_photo_url = ?,
      updated_at = ?
     WHERE id = ?`
  ).run(
    slug,
    Number(b.order_index || 0),
    b.active ? 1 : 0,
    String(b.image_url || ''),
    String(b.name_ro || ''),
    String(b.name_en || ''),
    String(b.name_ru || ''),
    String(b.brief_ro || ''),
    String(b.brief_en || ''),
    String(b.brief_ru || ''),
    sanitizeRichHtml(String(b.full_ro || '')),
    sanitizeRichHtml(String(b.full_en || '')),
    sanitizeRichHtml(String(b.full_ru || '')),
    sanitizeRichHtml(String(b.program_ro || '')),
    sanitizeRichHtml(String(b.program_en || '')),
    sanitizeRichHtml(String(b.program_ru || '')),
    String(b.audience_ro || ''),
    String(b.audience_en || ''),
    String(b.audience_ru || ''),
    String(b.format_ro || ''),
    String(b.format_en || ''),
    String(b.format_ru || ''),
    String(b.duration_ro || ''),
    String(b.duration_en || ''),
    String(b.duration_ru || ''),
    String(b.seo_title_ro || ''),
    String(b.seo_title_en || ''),
    String(b.seo_title_ru || ''),
    String(b.seo_desc_ro || ''),
    String(b.seo_desc_en || ''),
    String(b.seo_desc_ru || ''),
    String(b.teacher_name || ''),
    String(b.teacher_role_ro || ''),
    String(b.teacher_role_en || ''),
    String(b.teacher_role_ru || ''),
    String(b.teacher_photo_url || ''),
    now,
    id
  );
  writeAudit(req.user!.sub, req.user!.email, 'course_updated', 'course', id, slug);
  res.json({ course: db.prepare('SELECT * FROM courses WHERE id = ?').get(id) });
});

app.post('/api/admin/courses/:id/duplicate', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const src = db.prepare('SELECT * FROM courses WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!src) {
    res.status(404).json({ error: 'Course not found' });
    return;
  }
  const now = new Date().toISOString();
  const newSlug = `${src.slug}-copy-${Date.now().toString(36)}`;
  const result = db
    .prepare(
      `INSERT INTO courses (
        slug, order_index, active, image_url,
        name_ro, name_en, name_ru,
        brief_ro, brief_en, brief_ru,
        full_ro, full_en, full_ru,
        program_ro, program_en, program_ru,
        audience_ro, audience_en, audience_ru,
        format_ro, format_en, format_ru,
        duration_ro, duration_en, duration_ru,
        seo_title_ro, seo_title_en, seo_title_ru,
        seo_desc_ro, seo_desc_en, seo_desc_ru,
        teacher_name, teacher_role_ro, teacher_role_en, teacher_role_ru, teacher_photo_url,
        created_at, updated_at
      ) VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      newSlug,
      Number(src.order_index || 0) + 1,
      String(src.image_url),
      `${src.name_ro} (Copie)`,
      `${src.name_en} (Copy)`,
      `${src.name_ru} (Копия)`,
      String(src.brief_ro),
      String(src.brief_en),
      String(src.brief_ru),
      String(src.full_ro),
      String(src.full_en),
      String(src.full_ru),
      String(src.program_ro),
      String(src.program_en),
      String(src.program_ru),
      String(src.audience_ro),
      String(src.audience_en),
      String(src.audience_ru),
      String(src.format_ro),
      String(src.format_en),
      String(src.format_ru),
      String(src.duration_ro),
      String(src.duration_en),
      String(src.duration_ru),
      String(src.seo_title_ro),
      String(src.seo_title_en),
      String(src.seo_title_ru),
      String(src.seo_desc_ro),
      String(src.seo_desc_en),
      String(src.seo_desc_ru),
      String(src.teacher_name || ''),
      String(src.teacher_role_ro || ''),
      String(src.teacher_role_en || ''),
      String(src.teacher_role_ru || ''),
      String(src.teacher_photo_url || ''),
      now,
      now
    );
  const newId = Number(result.lastInsertRowid);
  writeAudit(req.user!.sub, req.user!.email, 'course_duplicated', 'course', newId, `from #${id}`);
  res.status(201).json({ course: db.prepare('SELECT * FROM courses WHERE id = ?').get(newId) });
});

app.delete('/api/admin/courses/:id', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM courses WHERE id = ?').run(id);
  writeAudit(req.user!.sub, req.user!.email, 'course_deleted', 'course', id, '');
  res.json({ ok: true });
});

app.get('/api/admin/news', requireAuth(['admin', 'editor', 'manager']), (_req, res) => {
  const news = db.prepare('SELECT * FROM news ORDER BY order_index ASC, published_at DESC, id DESC').all();
  res.json({ news });
});

app.put('/api/admin/news/reorder', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const orderedIds = parseOrderedIds(req.body?.orderedIds);
  if (!orderedIds) {
    res.status(400).json({ error: 'orderedIds must be a non-empty array of unique positive integers' });
    return;
  }
  const now = new Date().toISOString();
  const stmt = db.prepare('UPDATE news SET order_index = ?, updated_at = ? WHERE id = ?');
  db.exec('BEGIN IMMEDIATE;');
  try {
    orderedIds.forEach((id, index) => {
      stmt.run(index + 1, now, id);
    });
    db.exec('COMMIT;');
  } catch (err) {
    try { db.exec('ROLLBACK;'); } catch {}
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to reorder news' });
    return;
  }
  writeAudit(req.user!.sub, req.user!.email, 'news_reordered', 'news', 'batch', orderedIds.join(','));
  const news = db.prepare('SELECT * FROM news ORDER BY order_index ASC, published_at DESC, id DESC').all();
  res.json({ news });
});

app.post('/api/admin/news', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const slug = String(b.slug || '').trim().toLowerCase();
  if (!isValidSlug(slug)) {
    res.status(400).json({ error: 'Valid kebab-case slug required' });
    return;
  }
  const now = new Date().toISOString();
  const status = b.status === 'draft' ? 'draft' : 'published';
  const result = db
    .prepare(
      `INSERT INTO news (
        slug, order_index, status, cover_url, published_at,
        title_ro, title_en, title_ru,
        brief_ro, brief_en, brief_ru,
        body_ro, body_en, body_ru,
        seo_title_ro, seo_title_en, seo_title_ru,
        seo_desc_ro, seo_desc_en, seo_desc_ru,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      slug,
      Number(b.order_index || 0),
      status,
      String(b.cover_url || '/src/assets/images/news_showcase_screening_1796423038717.jpg'),
      String(b.published_at || now),
      String(b.title_ro || ''),
      String(b.title_en || ''),
      String(b.title_ru || ''),
      String(b.brief_ro || ''),
      String(b.brief_en || ''),
      String(b.brief_ru || ''),
      sanitizeRichHtml(String(b.body_ro || '')),
      sanitizeRichHtml(String(b.body_en || '')),
      sanitizeRichHtml(String(b.body_ru || '')),
      String(b.seo_title_ro || ''),
      String(b.seo_title_en || ''),
      String(b.seo_title_ru || ''),
      String(b.seo_desc_ro || ''),
      String(b.seo_desc_en || ''),
      String(b.seo_desc_ru || ''),
      now,
      now
    );
  const id = Number(result.lastInsertRowid);
  writeAudit(req.user!.sub, req.user!.email, 'news_created', 'news', id, slug);

  if (status === 'published') {
    try {
      void sendTelegramNewsPost({
        slug,
        title_ro: String(b.title_ro || ''),
        brief_ro: String(b.brief_ro || ''),
        published_at: String(b.published_at || now),
      });
    } catch (err) {
      console.error('[Telegram Content Post Error]', err);
    }
  }

  res.status(201).json({ article: db.prepare('SELECT * FROM news WHERE id = ?').get(id) });
});

app.put('/api/admin/news/:id', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  const slug = String(b.slug || '').trim().toLowerCase();
  if (!isValidSlug(slug)) {
    res.status(400).json({ error: 'Valid kebab-case slug required' });
    return;
  }
  const now = new Date().toISOString();
  const status = b.status === 'draft' ? 'draft' : 'published';
  db.prepare(
    `UPDATE news SET
      slug = ?, order_index = ?, status = ?, cover_url = ?, published_at = ?,
      title_ro = ?, title_en = ?, title_ru = ?,
      brief_ro = ?, brief_en = ?, brief_ru = ?,
      body_ro = ?, body_en = ?, body_ru = ?,
      seo_title_ro = ?, seo_title_en = ?, seo_title_ru = ?,
      seo_desc_ro = ?, seo_desc_en = ?, seo_desc_ru = ?,
      updated_at = ?
     WHERE id = ?`
  ).run(
    slug,
    Number(b.order_index || 0),
    status,
    String(b.cover_url || ''),
    String(b.published_at || now),
    String(b.title_ro || ''),
    String(b.title_en || ''),
    String(b.title_ru || ''),
    String(b.brief_ro || ''),
    String(b.brief_en || ''),
    String(b.brief_ru || ''),
    sanitizeRichHtml(String(b.body_ro || '')),
    sanitizeRichHtml(String(b.body_en || '')),
    sanitizeRichHtml(String(b.body_ru || '')),
    String(b.seo_title_ro || ''),
    String(b.seo_title_en || ''),
    String(b.seo_title_ru || ''),
    String(b.seo_desc_ro || ''),
    String(b.seo_desc_en || ''),
    String(b.seo_desc_ru || ''),
    now,
    id
  );
  writeAudit(req.user!.sub, req.user!.email, 'news_updated', 'news', id, slug);

  if (status === 'published') {
    try {
      void sendTelegramNewsPost({
        slug,
        title_ro: String(b.title_ro || ''),
        brief_ro: String(b.brief_ro || ''),
        published_at: String(b.published_at || now),
      });
    } catch (err) {
      console.error('[Telegram Content Post Error]', err);
    }
  }

  res.json({ article: db.prepare('SELECT * FROM news WHERE id = ?').get(id) });
});

app.delete('/api/admin/news/:id', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM news WHERE id = ?').run(id);
  writeAudit(req.user!.sub, req.user!.email, 'news_deleted', 'news', id, '');
  res.json({ ok: true });
});

app.post('/api/admin/news/:id/telegram', checkSameOrigin, requireAuth(['admin', 'editor']), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const article = db.prepare('SELECT * FROM news WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!article) {
    res.status(404).json({ error: 'Article not found' });
    return;
  }
  if (article.status !== 'published') {
    res.status(400).json({ error: 'Only published articles can be posted' });
    return;
  }
  const result = await sendTelegramNewsPost({
    slug: String(article.slug || ''),
    title_ro: String(article.title_ro || ''),
    brief_ro: String(article.brief_ro || ''),
    published_at: String(article.published_at || ''),
  });
  writeAudit(req.user!.sub, req.user!.email, 'news_telegram_posted', 'news', id, String(article.slug || ''));
  res.json(result);
});

app.get('/api/admin/faqs', requireAuth(['admin', 'editor', 'manager']), (_req, res) => {
  const faqs = db.prepare('SELECT * FROM faqs ORDER BY order_index ASC, id ASC').all();
  res.json({ faqs });
});

app.put('/api/admin/faqs/reorder', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const orderedIds = parseOrderedIds(req.body?.orderedIds);
  if (!orderedIds) {
    res.status(400).json({ error: 'orderedIds must be a non-empty array of unique positive integers' });
    return;
  }
  const now = new Date().toISOString();
  const stmt = db.prepare('UPDATE faqs SET order_index = ?, updated_at = ? WHERE id = ?');
  db.exec('BEGIN IMMEDIATE;');
  try {
    orderedIds.forEach((id, index) => {
      stmt.run(index + 1, now, id);
    });
    db.exec('COMMIT;');
  } catch (err) {
    try { db.exec('ROLLBACK;'); } catch {}
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to reorder faqs' });
    return;
  }
  writeAudit(req.user!.sub, req.user!.email, 'faqs_reordered', 'faq', 'batch', orderedIds.join(','));
  const faqs = db.prepare('SELECT * FROM faqs ORDER BY order_index ASC, id ASC').all();
  res.json({ faqs });
});

app.post('/api/admin/faqs', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO faqs (order_index, active, question_ro, question_en, question_ru, answer_ro, answer_en, answer_ru, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      Number(b.order_index || 0),
      b.active ? 1 : 0,
      sanitizePlainText(String(b.question_ro || '')),
      sanitizePlainText(String(b.question_en || '')),
      sanitizePlainText(String(b.question_ru || '')),
      sanitizePlainText(String(b.answer_ro || '')),
      sanitizePlainText(String(b.answer_en || '')),
      sanitizePlainText(String(b.answer_ru || '')),
      now,
      now
    );
  const id = Number(result.lastInsertRowid);
  writeAudit(req.user!.sub, req.user!.email, 'faq_created', 'faq', id, '');
  res.status(201).json({ faq: db.prepare('SELECT * FROM faqs WHERE id = ?').get(id) });
});

app.put('/api/admin/faqs/:id', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE faqs SET order_index = ?, active = ?, question_ro = ?, question_en = ?, question_ru = ?, answer_ro = ?, answer_en = ?, answer_ru = ?, updated_at = ? WHERE id = ?`
  ).run(
    Number(b.order_index || 0),
    b.active ? 1 : 0,
    sanitizePlainText(String(b.question_ro || '')),
    sanitizePlainText(String(b.question_en || '')),
    sanitizePlainText(String(b.question_ru || '')),
    sanitizePlainText(String(b.answer_ro || '')),
    sanitizePlainText(String(b.answer_en || '')),
    sanitizePlainText(String(b.answer_ru || '')),
    now,
    id
  );
  writeAudit(req.user!.sub, req.user!.email, 'faq_updated', 'faq', id, '');
  res.json({ faq: db.prepare('SELECT * FROM faqs WHERE id = ?').get(id) });
});

app.delete('/api/admin/faqs/:id', checkSameOrigin, requireAuth(['admin', 'editor']), (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM faqs WHERE id = ?').run(id);
  writeAudit(req.user!.sub, req.user!.email, 'faq_deleted', 'faq', id, '');
  res.json({ ok: true });
});

app.get('/api/admin/audit', requireAuth(['admin', 'manager', 'editor']), (_req, res) => {
  const logs = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 200').all();
  res.json({ logs });
});

// ============================================================
// ADMIN TELEGRAM SETTINGS
// ============================================================
app.get('/api/admin/settings/telegram', requireAuth(['admin', 'manager', 'editor']), (_req, res) => {
  const cfg = getTelegramConfig();
  const channel = getTelegramChannelConfig();
  res.json({
    enabled: cfg.enabled,
    chatId: cfg.chatId,
    hasToken: Boolean(cfg.token),
    tokenMasked: maskSecretToken(cfg.token),
    envConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim() && process.env.TELEGRAM_CHAT_ID?.trim()),
    source: cfg.source,
    updatedAt: cfg.updatedAt,
    channelEnabled: channel.enabled,
    channelId: channel.channelId,
  });
});

app.put('/api/admin/settings/telegram', checkSameOrigin, requireAuth(['admin']), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const enabled = Boolean(b.enabled);
  const chatId = typeof b.chatId === 'string' ? b.chatId.trim().slice(0, 120) : '';
  const botToken = typeof b.botToken === 'string' ? b.botToken.trim().slice(0, 200) : '';
  const clearToken = b.clearToken === true;
  const channelEnabled = b.channelEnabled === true;
  const channelId = typeof b.channelId === 'string' ? b.channelId.trim().slice(0, 120) : '';
  const hasChannelFields = b.channelEnabled !== undefined || b.channelId !== undefined;
  const now = new Date().toISOString();

  const upsert = db.prepare(
    `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  );

  upsert.run('telegram_enabled', enabled ? 'true' : 'false', now);
  upsert.run('telegram_chat_id', chatId, now);

  if (hasChannelFields) {
    upsert.run('telegram_channel_enabled', channelEnabled ? 'true' : 'false', now);
    upsert.run('telegram_channel_id', channelId, now);
  }

  if (clearToken) {
    db.prepare("DELETE FROM app_settings WHERE key = 'telegram_bot_token'").run();
  } else if (botToken.length > 0) {
    upsert.run('telegram_bot_token', botToken, now);
  }

  writeAudit(
    req.user!.sub,
    req.user!.email,
    'telegram_settings_updated',
    'settings',
    'telegram',
    `enabled=${enabled}, chatId=${chatId || 'empty'}, channelEnabled=${channelEnabled}, channelId=${channelId || 'empty'}, tokenChanged=${Boolean(botToken || clearToken)}`
  );

  const cfg = getTelegramConfig();
  const channel = getTelegramChannelConfig();
  res.json({
    enabled: cfg.enabled,
    chatId: cfg.chatId,
    hasToken: Boolean(cfg.token),
    tokenMasked: maskSecretToken(cfg.token),
    envConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim() && process.env.TELEGRAM_CHAT_ID?.trim()),
    source: cfg.source,
    updatedAt: cfg.updatedAt,
    channelEnabled: channel.enabled,
    channelId: channel.channelId,
  });
});

app.post('/api/admin/settings/telegram/test', checkSameOrigin, requireAuth(['admin']), async (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const overrideToken = typeof b.botToken === 'string' ? b.botToken.trim() : '';
  const overrideChatId = typeof b.chatId === 'string' ? b.chatId.trim() : '';

  const result = await sendTelegramTestMessage(overrideToken, overrideChatId);
  writeAudit(
    req.user!.sub,
    req.user!.email,
    'telegram_test_sent',
    'settings',
    'telegram',
    result.sent ? 'success' : `error: ${result.error || 'unknown'}`
  );
  if (!result.sent) {
    res.status(400).json({ ok: false, error: result.error || 'Failed to deliver Telegram message' });
    return;
  }
  res.json({ ok: true });
});

// ============================================================
// ADMIN SOCIAL LINKS SETTINGS
// ============================================================
app.get('/api/admin/settings/socials', requireAuth(['admin', 'manager', 'editor']), (_req, res) => {
  res.json({ socials: getSocialLinksConfig() });
});

app.put('/api/admin/settings/socials', checkSameOrigin, requireAuth(['admin']), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const incomingMap: Record<string, unknown> = Array.isArray(b.socials)
    ? Object.fromEntries(
        (b.socials as Array<{ id?: string; url?: unknown }>)
          .filter((item) => item && typeof item.id === 'string')
          .map((item) => [item.id as string, item.url])
      )
    : b;

  const now = new Date().toISOString();
  const upsert = db.prepare(
    `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  );

  for (const item of SOCIAL_PLATFORMS) {
    const rawVal = incomingMap[item.id];
    const raw = typeof rawVal === 'string' ? rawVal.trim().slice(0, 300) : '';
    if (raw.length > 0) {
      let valid = false;
      try {
        const parsed = new URL(raw);
        valid = parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        valid = false;
      }
      if (!valid) {
        res.status(400).json({ error: `Invalid URL for ${item.id}. Must start with https:// or http://` });
        return;
      }
    }
    upsert.run(item.dbKey, raw, now);
  }

  writeAudit(req.user!.sub, req.user!.email, 'socials_settings_updated', 'settings', 'socials', 'Updated YT/TT/TG/IG URLs');
  res.json({ socials: getSocialLinksConfig() });
});

// Media upload with strict MIME, size (4MB), and filename sanitization
const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIMES[file.mimetype] || '.jpg';
    const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES[file.mimetype]) {
      cb(new Error('Only JPG, PNG, and WebP images are allowed'));
      return;
    }
    cb(null, true);
  },
});

app.get('/api/admin/media', requireAuth(['admin', 'editor', 'manager']), (_req, res) => {
  const items = db.prepare('SELECT * FROM uploaded_media ORDER BY id DESC LIMIT 100').all();
  res.json({ media: items });
});

app.post(
  '/api/admin/media/upload',
  checkSameOrigin,
  requireAuth(['admin', 'editor']),
  upload.single('file'),
  (req: AuthenticatedRequest, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'No image file provided' });
      return;
    }
    const resolved = path.resolve(req.file.path);
    if (!resolved.startsWith(uploadDir + path.sep)) {
      fs.unlinkSync(resolved);
      res.status(400).json({ error: 'Invalid upload path' });
      return;
    }
    const url = `/uploads/${req.file.filename}`;
    const now = new Date().toISOString();
    const resInsert = db
      .prepare('INSERT INTO uploaded_media (filename, original_name, mime_type, size_bytes, url, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(req.file.filename, req.file.originalname.slice(0, 180), req.file.mimetype, req.file.size, url, now);
    writeAudit(req.user!.sub, req.user!.email, 'media_uploaded', 'media', Number(resInsert.lastInsertRowid), url);
    res.status(201).json({
      media: {
        id: Number(resInsert.lastInsertRowid),
        filename: req.file.filename,
        url,
        mime_type: req.file.mimetype,
        size_bytes: req.file.size,
      },
    });
  }
);

// ============================================================
// UPLOADS & VITE / STATIC SPA FALLBACK
// ============================================================
app.use('/uploads', express.static(uploadDir));

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

// ---- Server-side SEO head injection + real status codes for the SPA shell ----
// Non-JS crawlers (and the raw HTML response) get a correct title/meta/
// canonical/robots and HTTP status (200 for known routes, 404 for unknown
// or missing entities) instead of an empty shell served with a blanket 200.
// The React app overwrites these tags with identical values via its upsert
// helpers once it boots. Values come from the same DB sources the client
// uses (seo_* settings, site_texts/legal_docs, course/news rows).
type SeoLang = 'ro' | 'en' | 'ru';
const SEO_LANGS: SeoLang[] = ['ro', 'en', 'ru'];
const SEO_LEGAL_SLUGS = ['privacy-policy', 'cookie-policy', 'terms', 'consent-processing', 'enrollment-rules', 'minors-policy'];

function digSeoText(tree: unknown, path: string[]): string {
  let cur: unknown = tree;
  for (const k of path) {
    if (!cur || typeof cur !== 'object') return '';
    cur = (cur as Record<string, unknown>)[k];
  }
  return typeof cur === 'string' ? cur : '';
}

type SeoContentPayload = ReturnType<typeof getContentPayload>;

function seoDictText(payload: SeoContentPayload, lang: SeoLang, path: string[]): string {
  return digSeoText(payload.dictionary[lang], path) || digSeoText(NEUTRAL_DICTIONARY[lang], path);
}

function toAbsoluteSeoUrl(origin: string, raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${origin}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

let cachedInlinedCss: { href: string; css: string } | null = null;
let cachedFontPreloads: string[] | null = null;

function getFontPreloadHrefs(indexPath: string): string[] {
  if (cachedFontPreloads) return cachedFontPreloads;
  const hrefs: string[] = [];
  try {
    const assetsDir = path.join(path.dirname(indexPath), 'assets');
    for (const f of fs.readdirSync(assetsDir)) {
      if (/^onest-(latin|latin-ext|cyrillic)-wght-normal-.*\.woff2$/.test(f)) hrefs.push(`/assets/${f}`);
    }
  } catch {
    // no font preloads if assets cannot be listed
  }
  cachedFontPreloads = hrefs;
  return hrefs;
}

function serveIndexWithSeo(req: Request, res: Response, indexPath: string) {
  const seo = getSeoSettings();
  const origin = resolvePublicBaseUrl(req, seo);
  const payload = getContentPayload();
  const clean = (req.path || '/').replace(/\/+$/, '') || '/';
  const parts = clean.split('/').filter(Boolean);
  let lang: SeoLang = 'ro';
  let rest = parts;
  if (parts[0] === 'ro' || parts[0] === 'en' || parts[0] === 'ru') {
    lang = parts[0] as SeoLang;
    rest = parts.slice(1);
  }

  const isAdmin = (clean === '/admin' || clean.startsWith('/admin/')) && !isPublicPreviewMode;
  const siteName = seo.seo_site_name?.trim() || seoDictText(payload, lang, ['brandName']) || '2B Media School';
  const homeDescFallback =
    seo[`seo_home_desc_${lang}`]?.trim() || seoDictText(payload, lang, ['hero', 'subtitle']);

  let title = seo[`seo_home_title_${lang}`]?.trim() || siteName;
  let desc = homeDescFallback;
  let ogTitle = seo[`seo_og_title_${lang}`]?.trim() || title;
  let ogDesc = seo[`seo_og_desc_${lang}`]?.trim() || desc;
  let ogImagePath = seo.seo_default_og_image?.trim() || '/og-image.png';
  let entityImagePath = '';
  let status = 200;
  let missing = false;
  let canonicalPath: string | null = lang === 'ro' ? '/' : `/${lang}`;
  const subPath = rest.length > 0 ? `/${rest.join('/')}` : '';

  if (isAdmin) {
    title = 'Админ-панель · 2B Media School';
    desc = '';
    ogTitle = title;
    ogDesc = '';
    canonicalPath = null;
  } else if (rest.length === 0) {
    // home (canonicalPath already set above)
  } else if (rest.length === 1 && rest[0] === 'news') {
    title = `${seoDictText(payload, lang, ['news', 'allTitle']) || 'News'} — ${siteName}`;
    desc = seoDictText(payload, lang, ['news', 'allSubtitle']);
    ogTitle = title;
    ogDesc = desc;
    canonicalPath = `/${lang}/news`;
  } else if (rest.length === 2 && rest[0] === 'courses') {
    const row = db
      .prepare('SELECT * FROM courses WHERE slug = ? AND active = 1')
      .get(rest[1]) as Record<string, string> | undefined;
    if (!row) {
      missing = true;
    } else {
      const pick = (prefix: string) => row[`${prefix}_${lang}`] || row[`${prefix}_ro`] || '';
      const name = pick('name');
      title = pick('seo_title') || `${name} — ${siteName}`;
      desc = pick('seo_desc') || pick('brief');
      ogTitle = title;
      ogDesc = desc;
      ogImagePath = row.image_url || ogImagePath;
      entityImagePath = row.image_url || '';
      canonicalPath = `/${lang}/courses/${rest[1]}`;
    }
  } else if (rest.length === 2 && rest[0] === 'news') {
    const row = db
      .prepare("SELECT * FROM news WHERE slug = ? AND status = 'published'")
      .get(rest[1]) as Record<string, string> | undefined;
    if (!row) {
      missing = true;
    } else {
      const pick = (prefix: string) => row[`${prefix}_${lang}`] || row[`${prefix}_ro`] || '';
      const headline = pick('title');
      title = pick('seo_title') || `${headline} — ${siteName}`;
      desc = pick('seo_desc') || pick('brief');
      ogTitle = title;
      ogDesc = desc;
      ogImagePath = row.cover_url || ogImagePath;
      entityImagePath = row.cover_url || '';
      canonicalPath = `/${lang}/news/${rest[1]}`;
    }
  } else if (rest.length === 2 && rest[0] === 'legal' && SEO_LEGAL_SLUGS.includes(rest[1])) {
    const slug = rest[1] as keyof typeof NEUTRAL_LEGAL.ro;
    const doc =
      ((payload.legal[lang] as Record<string, { title?: string; sections?: Array<{ paragraphs?: string[] }> }>)[slug] as
        | { title?: string; sections?: Array<{ paragraphs?: string[] }> }
        | undefined) || NEUTRAL_LEGAL[lang][slug];
    const docTitle = doc?.title || slug;
    title = `${docTitle} — ${siteName}`;
    const firstPara = (doc?.sections?.[0]?.paragraphs?.[0] || '').replace(/<[^>]*>/g, '').trim();
    desc = firstPara
      ? firstPara.length > 160
        ? firstPara.slice(0, 160).replace(/\s+\S*$/, '')
        : firstPara
      : homeDescFallback;
    ogTitle = title;
    ogDesc = desc;
    canonicalPath = `/${lang}/legal/${slug}`;
  } else {
    missing = true;
  }

  if (missing) {
    title = `404 — ${seoDictText(payload, lang, ['notFound', 'title'])} · ${siteName}`;
    ogTitle = title;
    desc = homeDescFallback;
    ogDesc = desc;
    canonicalPath = null;
    status = 404;
  }

  const allowIndexing = seo.seo_allow_indexing !== 'false' && !missing && !isAdmin;
  const robots = allowIndexing ? 'index, follow' : 'noindex, nofollow';
  const ogImage = toAbsoluteSeoUrl(origin, ogImagePath || '/og-image.png');

  let html = fs.readFileSync(indexPath, 'utf8');
  // Inline the built stylesheet instead of serving it as a render-blocking
  // request (PageSpeed render-blocking audit). The CSS is immutable per
  // deploy (hashed filename), so it is cached in-process keyed by href.
  const cssLink = html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*\/?>/);
  if (cssLink) {
    const cssHref = cssLink[1];
    if (!cachedInlinedCss || cachedInlinedCss.href !== cssHref) {
      try {
        const css = fs.readFileSync(path.join(path.dirname(indexPath), cssHref.replace(/^\//, '')), 'utf8');
        cachedInlinedCss = { href: cssHref, css: css.replace(/<\/style/gi, '<\\/style') };
      } catch {
        cachedInlinedCss = null;
      }
    }
    if (cachedInlinedCss) {
      html = html.replace(cssLink[0], `<style>${cachedInlinedCss.css}</style>`);
    }
  }
  html = html.replace(/<title>.*?<\/title>/s, `<title>${escapeXml(title)}</title>`);
  const tag = (name: string, attr: 'name' | 'property', content: string) =>
    content ? `<meta ${attr}="${name}" content="${escapeXml(content)}">` : '';
  const tags: string[] = [
    tag('description', 'name', desc),
    tag('og:title', 'property', ogTitle),
    tag('og:description', 'property', ogDesc),
    tag('og:site_name', 'property', siteName),
    tag('twitter:title', 'name', ogTitle),
    tag('twitter:description', 'name', ogDesc),
    isAdmin ? '' : `<meta name="twitter:image" content="${escapeXml(ogImage)}">`,
  ];
  if (!isAdmin) {
    for (const fontHref of getFontPreloadHrefs(indexPath)) {
      tags.push(`<link rel="preload" as="font" type="font/woff2" crossorigin href="${escapeXml(fontHref)}">`);
    }
  }
  if (entityImagePath && !missing && !isAdmin) {
    tags.push(`<link rel="preload" as="image" href="${escapeXml(entityImagePath)}" fetchpriority="high">`);
  }
  if (rest.length === 0 && !missing && !isAdmin) {
    // Hero LCP image: preload with the exact URL the <img> uses (a static
    // preload in index.html gets rewritten by Vite to a hashed asset URL
    // that the rendered <img> never requests).
    tags.push('<link rel="preload" as="image" href="/src/assets/images/hero_media_studio_1796423036779.jpg" fetchpriority="high">');
  }
  if (canonicalPath) {
    const canonicalUrl = `${origin}${canonicalPath}`;
    tags.push(`<meta property="og:url" content="${escapeXml(canonicalUrl)}">`);
    tags.push(`<link rel="canonical" href="${escapeXml(canonicalUrl)}">`);
    for (const code of SEO_LANGS) {
      const href = `${origin}${subPath ? `/${code}${subPath}` : code === 'ro' ? '/' : `/${code}`}`;
      tags.push(`<link rel="alternate" hreflang="${code}" href="${escapeXml(href)}">`);
    }
    const xDefault = `${origin}${subPath ? `/ro${subPath}` : '/'}`;
    tags.push(`<link rel="alternate" hreflang="x-default" href="${escapeXml(xDefault)}">`);
  }
  if (/<meta\s+property="og:image"/.test(html) && !isAdmin) {
    html = html.replace(/<meta\s+property="og:image"[^>]*>/, `<meta property="og:image" content="${escapeXml(ogImage)}">`);
  } else if (!isAdmin) {
    tags.push(`<meta property="og:image" content="${escapeXml(ogImage)}">`);
  }
  if (/<meta\s+name="robots"/.test(html)) {
    html = html.replace(/<meta\s+name="robots"[^>]*>/, `<meta name="robots" content="${robots}">`);
  } else {
    tags.push(`<meta name="robots" content="${robots}">`);
  }
  html = html.replace('</head>', `${tags.filter(Boolean).join('\n')}\n</head>`);

  if (isAdmin) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.status(status).type('html').send(html);
}

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT || 3000);
  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      serveIndexWithSeo(req, res, path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`2B Media School server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});

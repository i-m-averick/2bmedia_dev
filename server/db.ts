import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const isPreviewMode = process.env.PUBLIC_PREVIEW_MODE === 'true';
const rawStorageDir = process.env.APP_STORAGE_DIR ? path.resolve(process.env.APP_STORAGE_DIR) : '';
if (isPreviewMode) {
  if (!rawStorageDir) {
    console.error('[CRITICAL SECURITY ERROR] PUBLIC_PREVIEW_MODE requires APP_STORAGE_DIR to be configured.');
    process.exit(1);
  }
  const resolvedRoot = path.resolve(process.cwd());
  const resolvedStorage = path.resolve(rawStorageDir);
  const rel = path.relative(resolvedRoot, resolvedStorage);
  const isInside = rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
  const relRoot = path.relative(resolvedStorage, resolvedRoot);
  const isParentOrEqual = relRoot === '' || (!relRoot.startsWith('..') && !path.isAbsolute(relRoot));
  if (isInside || isParentOrEqual) {
    console.error('[CRITICAL SECURITY ERROR] PUBLIC_PREVIEW_MODE APP_STORAGE_DIR must be strictly isolated outside the project root tree.');
    process.exit(1);
  }
}
const storageBase = rawStorageDir || process.cwd();
const DATA_DIR = path.join(storageBase, 'data');
const UPLOAD_DIR = path.join(storageBase, 'public', 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'school.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA busy_timeout = 5000;');
db.exec('PRAGMA synchronous = NORMAL;');

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'editor', 'manager')) DEFAULT 'admin',
      password_hash TEXT NOT NULL,
      totp_secret TEXT NOT NULL,
      totp_enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      course_slug TEXT NOT NULL DEFAULT '',
      language TEXT NOT NULL DEFAULT 'ro',
      status TEXT NOT NULL CHECK(status IN ('new', 'in_progress', 'closed_won', 'closed_lost', 'spam')) DEFAULT 'new',
      assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
      source_form_id TEXT NOT NULL DEFAULT 'landing_main_form',
      consent_privacy_bool INTEGER NOT NULL DEFAULT 1,
      consent_privacy_version TEXT NOT NULL DEFAULT 'v1.0-2026',
      consent_privacy_ts TEXT NOT NULL,
      subscribe_marketing_bool INTEGER NOT NULL DEFAULT 0,
      subscribe_marketing_ts TEXT,
      double_optin_confirmed INTEGER NOT NULL DEFAULT 0,
      utm_source TEXT NOT NULL DEFAULT '',
      utm_medium TEXT NOT NULL DEFAULT '',
      utm_campaign TEXT NOT NULL DEFAULT '',
      utm_term TEXT NOT NULL DEFAULT '',
      utm_content TEXT NOT NULL DEFAULT '',
      gclid TEXT NOT NULL DEFAULT '',
      fbclid TEXT NOT NULL DEFAULT '',
      referrer TEXT NOT NULL DEFAULT '',
      landing_page TEXT NOT NULL DEFAULT '',
      ip TEXT NOT NULL DEFAULT '',
      user_agent TEXT NOT NULL DEFAULT '',
      session_id TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lead_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL,
      parent_id INTEGER REFERENCES lead_comments(id) ON DELETE CASCADE,
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      author_name TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lead_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL,
      actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      actor_name TEXT NOT NULL,
      action TEXT NOT NULL,
      delta_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      order_index INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      image_url TEXT NOT NULL,
      name_ro TEXT NOT NULL,
      name_en TEXT NOT NULL,
      name_ru TEXT NOT NULL,
      brief_ro TEXT NOT NULL,
      brief_en TEXT NOT NULL,
      brief_ru TEXT NOT NULL,
      full_ro TEXT NOT NULL,
      full_en TEXT NOT NULL,
      full_ru TEXT NOT NULL,
      program_ro TEXT NOT NULL,
      program_en TEXT NOT NULL,
      program_ru TEXT NOT NULL,
      audience_ro TEXT NOT NULL,
      audience_en TEXT NOT NULL,
      audience_ru TEXT NOT NULL,
      format_ro TEXT NOT NULL,
      format_en TEXT NOT NULL,
      format_ru TEXT NOT NULL,
      duration_ro TEXT NOT NULL,
      duration_en TEXT NOT NULL,
      duration_ru TEXT NOT NULL,
      seo_title_ro TEXT NOT NULL,
      seo_title_en TEXT NOT NULL,
      seo_title_ru TEXT NOT NULL,
      seo_desc_ro TEXT NOT NULL,
      seo_desc_en TEXT NOT NULL,
      seo_desc_ru TEXT NOT NULL,
      teacher_name TEXT NOT NULL DEFAULT '',
      teacher_role_ro TEXT NOT NULL DEFAULT '',
      teacher_role_en TEXT NOT NULL DEFAULT '',
      teacher_role_ru TEXT NOT NULL DEFAULT '',
      teacher_photo_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS news (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      order_index INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK(status IN ('draft', 'published')) DEFAULT 'published',
      cover_url TEXT NOT NULL,
      published_at TEXT NOT NULL,
      title_ro TEXT NOT NULL,
      title_en TEXT NOT NULL,
      title_ru TEXT NOT NULL,
      brief_ro TEXT NOT NULL,
      brief_en TEXT NOT NULL,
      brief_ru TEXT NOT NULL,
      body_ro TEXT NOT NULL,
      body_en TEXT NOT NULL,
      body_ru TEXT NOT NULL,
      seo_title_ro TEXT NOT NULL,
      seo_title_en TEXT NOT NULL,
      seo_title_ru TEXT NOT NULL,
      seo_desc_ro TEXT NOT NULL,
      seo_desc_en TEXT NOT NULL,
      seo_desc_ru TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_index INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      question_ro TEXT NOT NULL,
      question_en TEXT NOT NULL,
      question_ru TEXT NOT NULL,
      answer_ro TEXT NOT NULL,
      answer_en TEXT NOT NULL,
      answer_ru TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cookie_consents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      necessary INTEGER NOT NULL DEFAULT 1,
      analytics INTEGER NOT NULL DEFAULT 0,
      marketing INTEGER NOT NULL DEFAULT 0,
      ip TEXT NOT NULL DEFAULT '',
      user_agent TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id INTEGER,
      actor_email TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uploaded_media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      url TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  const leadCols = db.prepare('PRAGMA table_info(leads)').all() as Array<{ name: string }>;
  if (!leadCols.some((c) => c.name === 'course_slug')) {
    db.exec("ALTER TABLE leads ADD COLUMN course_slug TEXT NOT NULL DEFAULT ''");
  }
  if (!leadCols.some((c) => c.name === 'message')) {
    db.exec("ALTER TABLE leads ADD COLUMN message TEXT NOT NULL DEFAULT ''");
  }
  if (!leadCols.some((c) => c.name === 'preferred_contact_time')) {
    db.exec("ALTER TABLE leads ADD COLUMN preferred_contact_time TEXT NOT NULL DEFAULT ''");
  }

  const courseCols = db.prepare('PRAGMA table_info(courses)').all() as Array<{ name: string }>;
  const neededCourseCols: Array<[string, string]> = [
    ['teacher_name', "TEXT NOT NULL DEFAULT ''"],
    ['teacher_role_ro', "TEXT NOT NULL DEFAULT ''"],
    ['teacher_role_en', "TEXT NOT NULL DEFAULT ''"],
    ['teacher_role_ru', "TEXT NOT NULL DEFAULT ''"],
    ['teacher_photo_url', "TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [colName, colDef] of neededCourseCols) {
    if (!courseCols.some((c) => c.name === colName)) {
      db.exec(`ALTER TABLE courses ADD COLUMN ${colName} ${colDef}`);
    }
  }

  const newsCols = db.prepare('PRAGMA table_info(news)').all() as Array<{ name: string }>;
  if (!newsCols.some((c) => c.name === 'order_index')) {
    db.exec('ALTER TABLE news ADD COLUMN order_index INTEGER NOT NULL DEFAULT 0');
  }
}

export function purgeExpiredLeads(): number {
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - 24);
  const cutoffIso = cutoff.toISOString();
  const result = db.prepare('DELETE FROM leads WHERE created_at < ?').run(cutoffIso);
  return Number(result.changes || 0);
}

export function getUploadDir(): string {
  return UPLOAD_DIR;
}

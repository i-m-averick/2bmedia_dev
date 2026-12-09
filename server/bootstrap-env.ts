import 'dotenv/config';
import dotenv from 'dotenv';
import path from 'node:path';
import crypto from 'node:crypto';

dotenv.config();

const isPreviewMode = process.env.PUBLIC_PREVIEW_MODE === 'true';

if (isPreviewMode) {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    process.env.SESSION_SECRET = crypto.randomBytes(32).toString('hex');
  }
  if (!process.env.ADMIN_SETUP_TOKEN || process.env.ADMIN_SETUP_TOKEN.length < 32) {
    process.env.ADMIN_SETUP_TOKEN = crypto.randomBytes(32).toString('hex');
  }
  const previewUser = process.env.PREVIEW_ACCESS_USER;
  const previewPass = process.env.PREVIEW_ACCESS_PASSWORD;
  if (!previewUser || !previewPass || previewPass.length < 32) {
    console.error('[CRITICAL SECURITY ERROR] PUBLIC_PREVIEW_MODE requires PREVIEW_ACCESS_USER and PREVIEW_ACCESS_PASSWORD (password must be at least 32 characters).');
    process.exit(1);
  }
}

const hasExplicitSessionSecret = Boolean(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32);
if (hasExplicitSessionSecret) {
  process.env.__SESSION_SECRET_EXPLICIT = 'true';
} else {
  process.env.__SESSION_SECRET_EXPLICIT = 'false';
  process.env.SESSION_SECRET = crypto.randomBytes(32).toString('hex');
  if (process.env.NODE_ENV === 'production' && !isPreviewMode) {
    console.warn('[env] SESSION_SECRET not configured (>= 32 chars); using cryptographically generated runtime/persisted secret.');
  }
}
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

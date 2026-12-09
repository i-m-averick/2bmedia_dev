import crypto from 'node:crypto';

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('[CRITICAL SECURITY ERROR] SESSION_SECRET is missing or shorter than 32 characters.');
  }
  return secret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHex, 'hex');
  if (derivedBuf.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

export interface AuthTokenPayload {
  sub: number;
  email: string;
  name: string;
  role: 'admin' | 'editor' | 'manager';
  exp: number;
}

export function signAuthToken(payload: Omit<AuthTokenPayload, 'exp'>, ttlSeconds = 60 * 60 * 12): string {
  const fullPayload: AuthTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  try {
    const [encoded, signature] = token.split('.');
    if (!encoded || !signature) return null;
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encoded)
      .digest('base64url');
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AuthTokenPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}



// Sliding window in-memory rate limiter with capacity bound to prevent memory exhaustion
const rateBuckets = new Map<string, number[]>();
const MAX_RATE_LIMIT_KEYS = 10000;

export function clearRateLimitBuckets(prefix?: string): void {
  if (prefix) {
    for (const key of rateBuckets.keys()) {
      if (key.startsWith(prefix)) {
        rateBuckets.delete(key);
      }
    }
  } else {
    rateBuckets.clear();
  }
}

export function checkRateLimit(key: string, maxAttempts: number, windowMs: number): boolean {
  const now = Date.now();
  const existing = rateBuckets.get(key) ?? [];
  const valid = existing.filter((ts) => now - ts < windowMs);
  if (valid.length >= maxAttempts) {
    rateBuckets.set(key, valid);
    return false;
  }
  valid.push(now);
  if (!rateBuckets.has(key) && rateBuckets.size >= MAX_RATE_LIMIT_KEYS) {
    // Evict oldest entry if capacity exceeded
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey !== undefined) {
      rateBuckets.delete(oldestKey);
    }
  }
  rateBuckets.set(key, valid);
  return true;
}

// Server-side HTML sanitization for Tiptap WYSIWYG fields
export function sanitizeRichHtml(input: string): string {
  if (!input) return '';
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<(iframe|object|embed|form|input|button|meta|link)[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(?:"\s*(?:javascript|data|vbscript):[^"]*"|'\s*(?:javascript|data|vbscript):[^']*')/gi, '$1="#"');
}

export function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Strips angle brackets from plain-text fields (rendered as text, not rich HTML)
// so they cannot carry </script> or tag payloads into JSON-LD / inline output.
export function sanitizePlainText(input: string): string {
  return String(input).replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 120;
}

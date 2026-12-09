export interface TrackingPayload {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  utm_content: string;
  gclid: string;
  fbclid: string;
  referrer: string;
  landing_page: string;
  session_id: string;
}

const STORAGE_KEY = '2b_attribution_v1';
const CONSENT_COOKIE = '2b_cookie_consent';

export interface CookiePreferences {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  decidedAt: string;
}

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function captureInitialAttribution(): TrackingPayload {
  const fallback: TrackingPayload = {
    utm_source: '',
    utm_medium: '',
    utm_campaign: '',
    utm_term: '',
    utm_content: '',
    gclid: '',
    fbclid: '',
    referrer: typeof document !== 'undefined' ? document.referrer : '',
    landing_page: typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/',
    session_id: generateSessionId(),
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const existingRaw = window.sessionStorage.getItem(STORAGE_KEY);
    const params = new URLSearchParams(window.location.search);
    const hasNewUtm =
      params.has('utm_source') ||
      params.has('utm_medium') ||
      params.has('utm_campaign') ||
      params.has('gclid') ||
      params.has('fbclid');

    if (existingRaw && !hasNewUtm) {
      return JSON.parse(existingRaw) as TrackingPayload;
    }

    const existing = existingRaw ? (JSON.parse(existingRaw) as TrackingPayload) : null;
    const merged: TrackingPayload = {
      utm_source: params.get('utm_source') || existing?.utm_source || '',
      utm_medium: params.get('utm_medium') || existing?.utm_medium || '',
      utm_campaign: params.get('utm_campaign') || existing?.utm_campaign || '',
      utm_term: params.get('utm_term') || existing?.utm_term || '',
      utm_content: params.get('utm_content') || existing?.utm_content || '',
      gclid: params.get('gclid') || existing?.gclid || '',
      fbclid: params.get('fbclid') || existing?.fbclid || '',
      referrer: existing?.referrer || document.referrer || '',
      landing_page: existing?.landing_page || `${window.location.pathname}${window.location.search}`,
      session_id: existing?.session_id || generateSessionId(),
    };

    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return fallback;
  }
}

export function readStoredConsent(): CookiePreferences | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=([^;]*)`));
  if (!match) return null;
  try {
    return JSON.parse(decodeURIComponent(match[1])) as CookiePreferences;
  } catch {
    return null;
  }
}

export function saveConsentCookie(prefs: CookiePreferences): void {
  if (typeof document === 'undefined') return;
  const maxAge = 60 * 60 * 24 * 180; // 180 days
  const encoded = encodeURIComponent(JSON.stringify(prefs));
  document.cookie = `${CONSENT_COOKIE}=${encoded}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

let gaLoaded = false;
let metaPixelLoaded = false;

function loadMetaPixel(): void {
  if (typeof document === 'undefined') return;
  const pixelId = import.meta.env.VITE_META_PIXEL_ID;
  if (!pixelId) return;

  try {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);

    const checkFbq = () => {
      if (typeof window.fbq === 'function') {
        window.fbq('init', pixelId);
        window.fbq('track', 'PageView');
        return true;
      }
      return false;
    };

    if (!checkFbq()) {
      let attempts = 0;
      const interval = window.setInterval(() => {
        attempts += 1;
        if (checkFbq() || attempts >= 20) {
          window.clearInterval(interval);
        }
      }, 250);
    }
  } catch {
    // Tracking is best-effort; never break the page if the pixel fails to load.
  }
}

function ensureMetaPixel(): void {
  if (metaPixelLoaded) return;
  const pixelId = import.meta.env.VITE_META_PIXEL_ID;
  if (typeof pixelId !== 'string' || pixelId.length === 0) return;
  metaPixelLoaded = true;
  loadMetaPixel();
}

export function applyConsentModeV2(prefs: CookiePreferences): void {
  if (typeof window === 'undefined') return;

  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }

  window.gtag('consent', 'update', {
    analytics_storage: prefs.analytics ? 'granted' : 'denied',
    ad_storage: prefs.marketing ? 'granted' : 'denied',
    ad_user_data: prefs.marketing ? 'granted' : 'denied',
    ad_personalization: prefs.marketing ? 'granted' : 'denied',
  });

  const gaId = import.meta.env.VITE_GA4_MEASUREMENT_ID;
  if (prefs.analytics && gaId && !gaLoaded) {
    gaLoaded = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(script);
    window.gtag('js', new Date());
    window.gtag('config', gaId, { anonymize_ip: true });
  }

  const adsId = import.meta.env.VITE_GOOGLE_ADS_ID;
  if (prefs.marketing && adsId) {
    window.gtag('config', adsId);
  }

  if (prefs.marketing) {
    ensureMetaPixel();
  } else {
    try {
      window.fbq?.('consent', 'revoke');
    } catch {
      // fbq may not exist yet; nothing to revoke.
    }
  }
}

export function trackAnalyticsEvent(
  eventName:
    | 'click_cta'
    | 'form_submit'
    | 'form_success'
    | 'form_error'
    | 'language_switch'
    | 'course_details_view',
  params?: Record<string, string | number>
): void {
  const consent = readStoredConsent();
  if (!consent || !consent.analytics) return;
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', eventName, params || {});
  }
}

export function trackLeadConversion(params?: Record<string, string | number>): void {
  const consent = readStoredConsent();
  if (!consent) return;

  try {
    if (consent.marketing && typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', 'generate_lead', params || {});
    }
  } catch {
    // Tracking is best-effort; never break the form on failure.
  }

  try {
    if (consent.marketing && typeof window !== 'undefined' && window.fbq) {
      window.fbq('track', 'Lead', params || {});
    }
  } catch {
    // Tracking is best-effort; never break the form on failure.
  }
}

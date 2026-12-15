import type { Lang } from '../types';

export const SUPPORTED_LANGS: Lang[] = ['ro', 'en', 'ru'];
export const DEFAULT_LANG: Lang = 'ro';

export function getHomePath(lang: Lang): string {
  return lang === DEFAULT_LANG ? '/' : `/${lang}`;
}

// Eyebrow kickers are suppressed when they merely repeat the section title
// (e.g. "Noutăți" above "Toate noutățile") — the repeated red kicker over
// every H2 is a template rhythm, not a design system.
export function shouldShowKicker(kicker: string, title: string): boolean {
  const k = kicker.trim().toLowerCase();
  const t = title.trim().toLowerCase();
  if (!k) return false;
  return !(t.includes(k) || k.includes(t));
}

// Placeholder course meta ("duration/format will be confirmed at enrollment")
// is hidden instead of rendering the same service line on every card until
// real values are filled in the CMS.
const PLACEHOLDER_META_RE = /(se confirm|will be confirmed|to be confirmed|будет подтвержд|подтвердит|уточн|la înscriere.*confirm|se publică|publicate înainte|will be published|будут опублик)/i;
export function isPlaceholderMeta(value: string): boolean {
  return PLACEHOLDER_META_RE.test(value);
}

export function pickLocalized<T extends object>(obj: T, prefix: string, lang: Lang): string {
  const rec = obj as Record<string, unknown>;
  const val = rec[`${prefix}_${lang}`];
  if (typeof val === 'string' && val.trim().length > 0) {
    return val;
  }
  const fallback = rec[`${prefix}_${DEFAULT_LANG}`];
  return typeof fallback === 'string' ? fallback : '';
}

export interface UiDictionary {
  brandName: string;
  nav: {
    courses: string;
    news: string;
    about: string;
    teachers: string;
    faq: string;
    contacts: string;
    cta: string;
    openMenu: string;
    closeMenu: string;
  };
  hero: {
    badge: string;
    kicker: string;
    title: string;
    subtitle: string;
    cta: string;
    secondaryCta: string;
    studioCaption: string;
  };
  about: {
    kicker: string;
    title: string;
    lead: string;
    pillars: Array<{ num: string; title: string; desc: string }>;
    metrics: Array<{ value: string; label: string }>;
  };
  courses: {
    kicker: string;
    title: string;
    subtitle: string;
    btnSignup: string;
    btnDetails: string;
    formatLabel: string;
    durationLabel: string;
    audienceLabel: string;
    programTitle: string;
    backToCourses: string;
    noPricesNote: string;
  };
  news: {
    kicker: string;
    title: string;
    subtitle: string;
    readMore: string;
    backToNews: string;
    viewAll: string;
    allTitle: string;
    allSubtitle: string;
    empty: string;
  };
  enrollment: {
    kicker: string;
    title: string;
    subtitle: string;
    formTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    courseLabel: string;
    coursePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    contactTimeLabel: string;
    contactTimePlaceholder: string;
    contactTimeOptions: string[];
    consentPrefix: string;
    consentLinkText: string;
    marketingLabel: string;
    detailsToggle: string;
    submitBtn: string;
    submittingBtn: string;
    trustNote: string;
    successTitle: string;
    successBody: string;
    resetBtn: string;
    errors: {
      name: string;
      course: string;
      phone: string;
      email: string;
      consent: string;
      generic: string;
      rateLimit: string;
    };
  };
  teachers: {
    kicker: string;
    title: string;
    subtitle: string;
    items: Array<{ initials: string; name: string; role: string; bio: string }>;
  };
  faq: {
    kicker: string;
    title: string;
    subtitle: string;
    cta: string;
  };
  footer: {
    tagline: string;
    navTitle: string;
    legalTitle: string;
    contactsTitle: string;
    address: string;
    entityLine: string;
    gdprNotice: string;
    copyright: string;
    cookieSettings: string;
    legalLinks: {
      privacy: string;
      cookie: string;
      terms: string;
      consent: string;
      enrollment: string;
      minors: string;
    };
  };
  cookie: {
    title: string;
    description: string;
    necessaryLabel: string;
    necessaryDesc: string;
    analyticsLabel: string;
    analyticsDesc: string;
    marketingLabel: string;
    marketingDesc: string;
    acceptAll: string;
    rejectOptional: string;
    customize: string;
    savePrefs: string;
    policyLink: string;
  };
  notFound: {
    title: string;
    body: string;
    backHome: string;
  };
}

// Structure-only skeleton: public texts come exclusively from the database
// (Admin -> Content tab, app_settings site_texts_{lang}). No text defaults in code.
export function createEmptyDictionary(): UiDictionary {
  return {
    brandName: '',
    nav: { courses: '', news: '', about: '', teachers: '', faq: '', contacts: '', cta: '', openMenu: '', closeMenu: '' },
    hero: { badge: '', kicker: '', title: '', subtitle: '', cta: '', secondaryCta: '', studioCaption: '' },
    about: { kicker: '', title: '', lead: '', pillars: [], metrics: [] },
    courses: {
      kicker: '', title: '', subtitle: '', btnSignup: '', btnDetails: '', formatLabel: '',
      durationLabel: '', audienceLabel: '', programTitle: '', backToCourses: '', noPricesNote: '',
    },
    news: {
      kicker: '', title: '', subtitle: '', readMore: '', backToNews: '',
      viewAll: '', allTitle: '', allSubtitle: '', empty: '',
    },
    enrollment: {
      kicker: '', title: '', subtitle: '', formTitle: '',
      nameLabel: '', namePlaceholder: '', courseLabel: '', coursePlaceholder: '',
      phoneLabel: '', phonePlaceholder: '', emailLabel: '', emailPlaceholder: '',
      messageLabel: '', messagePlaceholder: '', contactTimeLabel: '', contactTimePlaceholder: '',
      contactTimeOptions: [], consentPrefix: '', consentLinkText: '', marketingLabel: '',
      detailsToggle: '', submitBtn: '', submittingBtn: '', trustNote: '',
      successTitle: '', successBody: '', resetBtn: '',
      errors: { name: '', course: '', phone: '', email: '', consent: '', generic: '', rateLimit: '' },
    },
    teachers: { kicker: '', title: '', subtitle: '', items: [] },
    faq: { kicker: '', title: '', subtitle: '', cta: '' },
    footer: {
      tagline: '', navTitle: '', legalTitle: '', contactsTitle: '', address: '', entityLine: '',
      gdprNotice: '', copyright: '', cookieSettings: '',
      legalLinks: { privacy: '', cookie: '', terms: '', consent: '', enrollment: '', minors: '' },
    },
    cookie: {
      title: '', description: '', necessaryLabel: '', necessaryDesc: '', analyticsLabel: '',
      analyticsDesc: '', marketingLabel: '', marketingDesc: '', acceptAll: '',
      rejectOptional: '', customize: '', savePrefs: '', policyLink: '',
    },
    notFound: { title: '', body: '', backHome: '' },
  };
}

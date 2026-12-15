import type { Lang } from '../types';

export const SUPPORTED_LANGS: Lang[] = ['ro', 'en', 'ru'];
export const DEFAULT_LANG: Lang = 'ro';

export function getHomePath(lang: Lang): string {
  return lang === DEFAULT_LANG ? '/' : `/${lang}`;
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
    videoBadge: string;
    videoTitle: string;
    videoPlaying: string;
    studentsCount: string;
    studentsLabel: string;
    aiAvatarDisclaimer: string;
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
      kicker: '', title: '', subtitle: '', videoBadge: '', videoTitle: '', videoPlaying: '',
      studentsCount: '', studentsLabel: '', aiAvatarDisclaimer: '', formTitle: '',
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

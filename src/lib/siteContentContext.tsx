import React, { createContext, useContext, useMemo } from 'react';
import { DICTIONARY, type UiDictionary } from './i18n';
import { getLegalDocument, type LegalDocumentContent } from './legalDocs';
import type { Lang, LegalDocSlug, SiteContacts, SiteContentPayload } from '../types';

const DEFAULT_CONTACTS: SiteContacts = {
  phone: '+373 60 000 202',
  email: 'admissions@2bmediaschool.md',
  brandSubline: 'Create The Next',
};

const EMPTY_PAYLOAD: SiteContentPayload = {
  content: {},
  dictionary: {},
  legal: {},
  contacts: DEFAULT_CONTACTS,
};

function mergeTree<T>(base: T, override: unknown): T {
  if (override === null || override === undefined) return base;
  if (typeof base === 'string') {
    return (typeof override === 'string' && override.trim().length > 0 ? override : base) as unknown as T;
  }
  if (Array.isArray(base)) {
    if (!Array.isArray(override)) return base;
    return base.map((item, idx) => mergeTree(item, override[idx])) as unknown as T;
  }
  if (typeof base === 'object' && base !== null) {
    if (typeof override !== 'object' || override === null || Array.isArray(override)) return base;
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    const ov = override as Record<string, unknown>;
    for (const key of Object.keys(out)) {
      if (ov[key] !== undefined) {
        out[key] = mergeTree(out[key], ov[key]);
      }
    }
    return out as T;
  }
  return base;
}

export function buildEffectiveDictionary(lang: Lang, payload: SiteContentPayload): UiDictionary {
  const base = DICTIONARY[lang];
  const merged = mergeTree(base, payload.dictionary?.[lang]);
  const legacy = payload.content || {};

  const heroTitle = legacy[`hero_title_${lang}`]?.trim();
  const heroSubtitle = legacy[`hero_subtitle_${lang}`]?.trim();
  const ctaPrimary = legacy[`cta_primary_${lang}`]?.trim();
  const ctaSecondary = legacy[`cta_secondary_${lang}`]?.trim();

  if (heroTitle || heroSubtitle || ctaPrimary || ctaSecondary) {
    return {
      ...merged,
      hero: {
        ...merged.hero,
        ...(heroTitle ? { title: heroTitle } : {}),
        ...(heroSubtitle ? { subtitle: heroSubtitle } : {}),
        ...(ctaPrimary ? { cta: ctaPrimary } : {}),
        ...(ctaSecondary ? { secondaryCta: ctaSecondary } : {}),
      },
    };
  }
  return merged;
}

export function buildEffectiveLegalDoc(
  slug: LegalDocSlug,
  lang: Lang,
  payload: SiteContentPayload
): LegalDocumentContent {
  const base = getLegalDocument(slug, lang);
  const override = payload.legal?.[lang]?.[slug];
  return mergeTree(base, override);
}

const SiteContentContext = createContext<SiteContentPayload>(EMPTY_PAYLOAD);

export function SiteContentProvider({
  value,
  children,
}: {
  value: SiteContentPayload;
  children: React.ReactNode;
}) {
  const normalized = useMemo<SiteContentPayload>(
    () => ({
      content: value.content || {},
      dictionary: value.dictionary || {},
      legal: value.legal || {},
      contacts: {
        phone: value.contacts?.phone?.trim() || DEFAULT_CONTACTS.phone,
        email: value.contacts?.email?.trim() || DEFAULT_CONTACTS.email,
        brandSubline: value.contacts?.brandSubline?.trim() || DEFAULT_CONTACTS.brandSubline,
      },
    }),
    [value]
  );

  return <SiteContentContext.Provider value={normalized}>{children}</SiteContentContext.Provider>;
}

export function useSiteContentPayload(): SiteContentPayload {
  return useContext(SiteContentContext);
}

export function useUiDictionary(lang: Lang): UiDictionary {
  const payload = useContext(SiteContentContext);
  return useMemo(() => buildEffectiveDictionary(lang, payload), [lang, payload]);
}

export function useSiteContacts(): SiteContacts {
  const payload = useContext(SiteContentContext);
  return payload.contacts;
}

export function useEffectiveLegalDoc(slug: LegalDocSlug, lang: Lang): LegalDocumentContent {
  const payload = useContext(SiteContentContext);
  return useMemo(() => buildEffectiveLegalDoc(slug, lang, payload), [slug, lang, payload]);
}

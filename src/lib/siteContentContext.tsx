import React, { createContext, useContext, useMemo } from 'react';
import { createEmptyDictionary, type UiDictionary } from './i18n';
import { createEmptyLegalDocument, type LegalDocumentContent } from './legalDocs';
import type { FormSettings, Lang, LegalDocSlug, SiteContacts, SiteContentPayload } from '../types';

// No code-side contact defaults: contacts come exclusively from the database.
const DEFAULT_CONTACTS: SiteContacts = {
  phone: '',
  email: '',
  brandSubline: '',
};

const EMPTY_FORM_SETTINGS: FormSettings = {
  showMessage: false,
  showContactTime: false,
  showMarketing: false,
};

const EMPTY_PAYLOAD: SiteContentPayload = {
  content: {},
  dictionary: {},
  legal: {},
  contacts: DEFAULT_CONTACTS,
  formSettings: EMPTY_FORM_SETTINGS,
};

function mergeTree<T>(base: T, override: unknown): T {
  // Database is the only source of texts: a present DB value always wins,
  // including an intentionally empty string/array set by the admin.
  if (override === null || override === undefined) return base;
  if (typeof base === 'string') {
    return (typeof override === 'string' ? override : base) as unknown as T;
  }
  if (Array.isArray(base)) {
    if (!Array.isArray(override)) return base;
    return override.map((item, idx) => (idx < base.length ? mergeTree(base[idx], item) : item)) as unknown as T;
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
  const base = createEmptyDictionary();
  return mergeTree(base, payload.dictionary?.[lang]);
}

export function buildEffectiveLegalDoc(
  slug: LegalDocSlug,
  lang: Lang,
  payload: SiteContentPayload
): LegalDocumentContent {
  const base = createEmptyLegalDocument(slug);
  const override = payload.legal?.[lang]?.[slug];
  const merged = mergeTree(base, override);
  // Guard against malformed DB arrays so a bad legal_docs_* row cannot crash the page.
  return {
    ...merged,
    title: typeof merged.title === 'string' ? merged.title : '',
    updatedAt: typeof merged.updatedAt === 'string' ? merged.updatedAt : '',
    sections: Array.isArray(merged.sections)
      ? merged.sections.map((s) => ({
          heading: typeof s?.heading === 'string' ? s.heading : '',
          paragraphs: Array.isArray(s?.paragraphs)
            ? s.paragraphs.filter((p): p is string => typeof p === 'string')
            : [],
        }))
      : [],
  };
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
        phone: (value.contacts?.phone ?? '').trim(),
        email: (value.contacts?.email ?? '').trim(),
        brandSubline: (value.contacts?.brandSubline ?? '').trim(),
      },
      formSettings: {
        showMessage: value.formSettings?.showMessage === true,
        showContactTime: value.formSettings?.showContactTime === true,
        showMarketing: value.formSettings?.showMarketing === true,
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

export function useFormSettings(): FormSettings {
  const payload = useContext(SiteContentContext);
  return payload.formSettings ?? EMPTY_FORM_SETTINGS;
}

export function useEffectiveLegalDoc(slug: LegalDocSlug, lang: Lang): LegalDocumentContent {
  const payload = useContext(SiteContentContext);
  return useMemo(() => buildEffectiveLegalDoc(slug, lang, payload), [slug, lang, payload]);
}

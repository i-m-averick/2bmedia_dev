import type { Lang, LegalDocSlug } from '../types';

export interface LegalDocumentContent {
  slug: LegalDocSlug;
  title: string;
  updatedAt: string;
  sections: Array<{ heading: string; paragraphs: string[] }>;
}

// Structure-only skeleton: legal texts come exclusively from the database
// (Admin -> Content tab, app_settings legal_docs_{lang}). No text defaults in code.
export function createEmptyLegalDocument(slug: LegalDocSlug): LegalDocumentContent {
  return { slug, title: '', updatedAt: '', sections: [] };
}

export const ALL_LEGAL_SLUGS: LegalDocSlug[] = [
  'privacy-policy',
  'cookie-policy',
  'terms',
  'consent-processing',
  'enrollment-rules',
  'minors-policy',
];

export type { Lang };

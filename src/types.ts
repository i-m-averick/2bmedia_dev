export type Lang = 'ro' | 'en' | 'ru';

export type LeadStatus = 'new' | 'in_progress' | 'closed_won' | 'closed_lost' | 'spam';

export interface Course {
  id: number;
  slug: string;
  order_index: number;
  active: number;
  image_url: string;
  name_ro: string;
  name_en: string;
  name_ru: string;
  brief_ro: string;
  brief_en: string;
  brief_ru: string;
  full_ro: string;
  full_en: string;
  full_ru: string;
  program_ro: string;
  program_en: string;
  program_ru: string;
  audience_ro: string;
  audience_en: string;
  audience_ru: string;
  format_ro: string;
  format_en: string;
  format_ru: string;
  duration_ro: string;
  duration_en: string;
  duration_ru: string;
  seo_title_ro: string;
  seo_title_en: string;
  seo_title_ru: string;
  seo_desc_ro: string;
  seo_desc_en: string;
  seo_desc_ru: string;
  teacher_name: string;
  teacher_role_ro: string;
  teacher_role_en: string;
  teacher_role_ru: string;
  teacher_photo_url: string;
  created_at: string;
  updated_at: string;
}

export type SocialPlatform = 'yt' | 'tiktok' | 'tg' | 'ig';

export interface SocialLinkItem {
  id: SocialPlatform;
  label: string;
  url: string;
}

export interface NewsArticle {
  id: number;
  slug: string;
  order_index?: number;
  status: 'draft' | 'published';
  cover_url: string;
  published_at: string;
  title_ro: string;
  title_en: string;
  title_ru: string;
  brief_ro: string;
  brief_en: string;
  brief_ru: string;
  body_ro: string;
  body_en: string;
  body_ru: string;
  seo_title_ro: string;
  seo_title_en: string;
  seo_title_ru: string;
  seo_desc_ro: string;
  seo_desc_en: string;
  seo_desc_ru: string;
  created_at: string;
  updated_at: string;
}

export interface FaqItem {
  id: number;
  order_index: number;
  active: number;
  question_ro: string;
  question_en: string;
  question_ru: string;
  answer_ro: string;
  answer_en: string;
  answer_ru: string;
  created_at: string;
  updated_at: string;
}

export interface Lead {
  id: number;
  name: string;
  phone: string;
  email: string;
  course_slug: string;
  language: Lang;
  message?: string;
  preferred_contact_time?: string;
  status: LeadStatus;
  assigned_to: number | null;
  assigned_to_name?: string | null;
  source_form_id: string;
  consent_privacy_bool: number;
  consent_privacy_version: string;
  consent_privacy_ts: string;
  subscribe_marketing_bool: number;
  subscribe_marketing_ts: string | null;
  double_optin_confirmed: number;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  utm_content: string;
  gclid: string;
  fbclid: string;
  referrer: string;
  landing_page: string;
  ip: string;
  user_agent: string;
  session_id: string;
  created_at: string;
  updated_at: string;
}

export interface LeadComment {
  id: number;
  lead_id: number;
  parent_id: number | null;
  author_id: number | null;
  author_name: string;
  body: string;
  created_at: string;
}

export interface LeadHistoryEntry {
  id: number;
  lead_id: number;
  actor_id: number | null;
  actor_name: string;
  action: string;
  delta_json: string;
  created_at: string;
}

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: 'admin' | 'editor' | 'manager';
  totp_enabled?: number;
  created_at?: string;
}

export type LegalDocSlug =
  | 'privacy-policy'
  | 'cookie-policy'
  | 'terms'
  | 'consent-processing'
  | 'enrollment-rules'
  | 'minors-policy';

export interface SeoSettings {
  seo_site_name: string;
  seo_canonical_base: string;
  seo_allow_indexing: 'true' | 'false';
  seo_default_og_image: string;
  seo_google_verification: string;
  seo_home_title_ro: string;
  seo_home_title_en: string;
  seo_home_title_ru: string;
  seo_home_desc_ro: string;
  seo_home_desc_en: string;
  seo_home_desc_ru: string;
  seo_og_title_ro: string;
  seo_og_title_en: string;
  seo_og_title_ru: string;
  seo_og_desc_ro: string;
  seo_og_desc_en: string;
  seo_og_desc_ru: string;
}

export interface SiteContacts {
  phone: string;
  email: string;
  brandSubline: string;
}

export interface FormSettings {
  showMessage: boolean;
  showContactTime: boolean;
  showMarketing: boolean;
}

export interface SiteContentPayload {
  content: Record<string, string>;
  dictionary: Partial<Record<Lang, Record<string, unknown>>>;
  legal: Partial<Record<Lang, Record<string, unknown>>>;
  contacts: SiteContacts;
  formSettings?: FormSettings;
}



import React from 'react';
import { getHomePath } from '../lib/i18n';
import { useSiteContacts, useUiDictionary } from '../lib/siteContentContext';
import type { Lang, LegalDocSlug, SocialLinkItem } from '../types';
import { BrandLogo, SocialIcon } from './BrandMark';

interface FooterProps {
  lang: Lang;
  socials: SocialLinkItem[];
  onNavigate: (path: string) => void;
  onScrollToSection: (sectionId: string) => void;
  onOpenCookieSettings: () => void;
  hasMobileCtaBar?: boolean;
  hasTeachers?: boolean;
}

export function Footer({
  lang,
  socials,
  onNavigate,
  onScrollToSection,
  onOpenCookieSettings,
  hasMobileCtaBar = true,
  hasTeachers = true,
}: FooterProps) {
  const t = useUiDictionary(lang);
  const contacts = useSiteContacts();
  const homeHref = getHomePath(lang);
  const visibleSocials = socials.filter((s) => Boolean(s.url?.trim()));

  const isPreviewMode = import.meta.env.VITE_PUBLIC_PREVIEW_MODE === 'true';

  const legalItems: Array<{ slug: LegalDocSlug; label: string }> = isPreviewMode ? [] : [
    { slug: 'privacy-policy', label: t.footer.legalLinks.privacy },
    { slug: 'cookie-policy', label: t.footer.legalLinks.cookie },
    { slug: 'terms', label: t.footer.legalLinks.terms },
    { slug: 'consent-processing', label: t.footer.legalLinks.consent },
    { slug: 'enrollment-rules', label: t.footer.legalLinks.enrollment },
    { slug: 'minors-policy', label: t.footer.legalLinks.minors },
  ];

  return (
    <footer
      id="contacts"
      className={`bg-[#0A0A0A] text-[#FAFAFA] border-t border-[#242429] pt-16 ${
        hasMobileCtaBar ? 'pb-24 sm:pb-10' : 'pb-10'
      }`}
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#242429]">
          <div className="lg:col-span-4">
            <a
              href={homeHref}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(homeHref);
              }}
              className="inline-block mb-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E43232] rounded"
            >
              <BrandLogo title={t.brandName} subline={contacts.brandSubline} />
            </a>
            <p className="text-sm text-[#B0B0B5] leading-relaxed mb-5 max-w-sm">
              {t.footer.tagline}
            </p>
            {visibleSocials.length > 0 && (
              <div className="flex items-center gap-2">
                {visibleSocials.map((s) => (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#303036] bg-[#131316] text-[#B0B0B5] hover:text-[#FAFAFA] hover:border-[#E43232]/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232]"
                  >
                    <SocialIcon platform={s.id} />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-[#FAFAFA] mb-4">{t.footer.navTitle}</h3>
            <ul className="space-y-0.5 text-sm text-[#B0B0B5]">
              <li>
                <a
                  href={`${homeHref}#about`}
                  onClick={(e) => {
                    e.preventDefault();
                    onScrollToSection('about');
                  }}
                  className="inline-flex min-h-[44px] items-center hover:text-[#FAFAFA] transition-colors"
                >
                  {t.nav.about}
                </a>
              </li>
              <li>
                <a
                  href={`${homeHref}#courses`}
                  onClick={(e) => {
                    e.preventDefault();
                    onScrollToSection('courses');
                  }}
                  className="inline-flex min-h-[44px] items-center hover:text-[#FAFAFA] transition-colors"
                >
                  {t.nav.courses}
                </a>
              </li>
              {hasTeachers && (
                <li>
                  <a
                    href={`${homeHref}#teachers`}
                    onClick={(e) => {
                      e.preventDefault();
                      onScrollToSection('teachers');
                    }}
                    className="inline-flex min-h-[44px] items-center hover:text-[#FAFAFA] transition-colors"
                  >
                    {t.nav.teachers}
                  </a>
                </li>
              )}
              <li>
                <a
                  href={`${homeHref}#news`}
                  onClick={(e) => {
                    e.preventDefault();
                    onScrollToSection('news');
                  }}
                  className="inline-flex min-h-[44px] items-center hover:text-[#FAFAFA] transition-colors"
                >
                  {t.nav.news}
                </a>
              </li>
              <li>
                <a
                  href={`${homeHref}#faq`}
                  onClick={(e) => {
                    e.preventDefault();
                    onScrollToSection('faq');
                  }}
                  className="inline-flex min-h-[44px] items-center hover:text-[#FAFAFA] transition-colors"
                >
                  {t.nav.faq}
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-[#FAFAFA] mb-4">{t.footer.legalTitle}</h3>
            <ul className="space-y-0.5 text-sm text-[#B0B0B5]">
              {legalItems.map((item) => (
                <li key={item.slug}>
                  <a
                    href={`/${lang}/legal/${item.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/${lang}/legal/${item.slug}`);
                    }}
                    className="inline-flex min-h-[44px] items-center hover:text-[#FAFAFA] transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={onOpenCookieSettings}
                  className="inline-flex min-h-[44px] items-center text-left text-[#B0B0B5] hover:text-[#FAFAFA] transition-colors underline underline-offset-2"
                >
                  {t.footer.cookieSettings}
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-[#FAFAFA] mb-4">{t.footer.contactsTitle}</h3>
            <div className="space-y-2 text-sm text-[#B0B0B5] break-words">
              {t.footer.address?.trim() && <p>{t.footer.address}</p>}
              {!isPreviewMode && contacts.phone?.trim() && (
                <p className="tabular-nums">
                  <a href={`tel:${contacts.phone.replace(/[^\d+]/g, '')}`} className="inline-flex min-h-[44px] items-center hover:text-[#FAFAFA] transition-colors">
                    {contacts.phone}
                  </a>
                </p>
              )}
              {!isPreviewMode && contacts.email?.trim() && (
                <p>
                  <a href={`mailto:${contacts.email}`} className="inline-flex min-h-[44px] items-center hover:text-[#FAFAFA] transition-colors break-all">
                    {contacts.email}
                  </a>
                </p>
              )}
              {t.footer.entityLine?.trim() && (
                <p className="pt-2 text-xs text-[#9CA3AF]">{t.footer.entityLine}</p>
              )}
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#9CA3AF]">
          <p>{t.footer.copyright}</p>
          <p className="max-w-xl">{t.footer.gdprNotice}</p>
        </div>
      </div>
    </footer>
  );
}

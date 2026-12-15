import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Globe, Menu, X } from 'lucide-react';
import { getHomePath, SUPPORTED_LANGS } from '../lib/i18n';
import { useSiteContacts, useUiDictionary } from '../lib/siteContentContext';
import { trackAnalyticsEvent } from '../lib/tracking';
import type { Lang, SocialLinkItem } from '../types';
import { BrandLogo, SocialIcon } from './BrandMark';

interface HeaderProps {
  lang: Lang;
  socials: SocialLinkItem[];
  activeSection?: string;
  hasTeachers?: boolean;
  onSwitchLang: (nextLang: Lang) => void;
  onNavigate: (path: string) => void;
  onScrollToSection: (sectionId: string) => void;
}

const LANG_NAMES: Record<Lang, string> = {
  ro: 'Română',
  en: 'English',
  ru: 'Русский',
};

export function Header({
  lang,
  socials,
  activeSection = '',
  hasTeachers = true,
  onSwitchLang,
  onNavigate,
  onScrollToSection,
}: HeaderProps) {
  const t = useUiDictionary(lang);
  const contacts = useSiteContacts();
  const homeHref = getHomePath(lang);
  const [menuOpen, setMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const langDropdownRef = useRef<HTMLDivElement | null>(null);

  const visibleSocials = socials.filter((s) => Boolean(s.url?.trim()));

  useEffect(() => {
    if (!langMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [langMenuOpen]);

  useEffect(() => {
    if (!menuOpen) return;

    const drawerEl = drawerRef.current;
    const focusableSelector =
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const getFocusable = () =>
      drawerEl ? Array.from(drawerEl.querySelectorAll<HTMLElement>(focusableSelector)) : [];

    const initialFocusable = getFocusable();
    initialFocusable[0]?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMenuOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key === 'Tab') {
        const items = getFocusable();
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !drawerEl?.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !drawerEl?.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  // Sequential navigation strictly matching page vertical order;
  // the teachers anchor is omitted while the section renders nothing.
  const navItems: Array<{ id: string; label: string }> = [
    { id: 'about', label: t.nav.about },
    { id: 'courses', label: t.nav.courses },
    ...(hasTeachers ? [{ id: 'teachers', label: t.nav.teachers }] : []),
    { id: 'news', label: t.nav.news },
    { id: 'faq', label: t.nav.faq },
    { id: 'contacts', label: t.nav.contacts },
  ];

  const handleNavClick = (e: React.MouseEvent, sectionId: string) => {
    e.preventDefault();
    setMenuOpen(false);
    onScrollToSection(sectionId);
  };

  const handleCtaClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setMenuOpen(false);
    trackAnalyticsEvent('click_cta', { location: 'header' });
    onScrollToSection('form');
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-16 bg-[#0A0A0A]/92 backdrop-blur-md border-b border-[#242429]">
        <div className="max-w-[1200px] mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <a
            href={homeHref}
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
              onNavigate(homeHref);
            }}
            className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E43232] rounded-md whitespace-nowrap shrink-0"
          >
            <BrandLogo compact title={t.brandName} subline={contacts.brandSubline} />
          </a>

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-4 xl:gap-6">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`${homeHref}#${item.id}`}
                  onClick={(e) => handleNavClick(e, item.id)}
                  className={`relative inline-flex min-h-[44px] items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E43232] rounded-sm ${
                    isActive ? 'text-[#FAFAFA]' : 'text-[#B0B0B5] hover:text-[#FAFAFA]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-[#E43232] rounded-full"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {visibleSocials.length > 0 && (
              <div className="hidden xl:flex items-center gap-0.5" aria-label="Social media">
                {visibleSocials.map((s) => (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="inline-flex w-11 h-11 items-center justify-center text-[#B0B0B5] hover:text-[#FAFAFA] hover:bg-[#252528]/70 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232]"
                  >
                    <SocialIcon platform={s.id} />
                  </a>
                ))}
              </div>
            )}

            {/* Compact Language Dropdown */}
            <div ref={langDropdownRef} className="relative shrink-0">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={langMenuOpen}
                aria-label="Language switcher"
                onClick={() => setLangMenuOpen((prev) => !prev)}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-2.5 py-2 text-xs font-bold uppercase text-[#FAFAFA] bg-[#131316] hover:bg-[#252528] border border-[#303036] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232]"
              >
                <Globe className="w-3.5 h-3.5 text-[#F87171]" aria-hidden="true" />
                <span>{lang}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#B0B0B5] transition-transform ${
                    langMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {langMenuOpen && (
                <ul
                  role="listbox"
                  aria-label="Select language"
                  className="absolute right-0 mt-1.5 w-36 bg-[#131316] border border-[#303036] rounded-lg shadow-2xl py-1 z-50"
                >
                  {SUPPORTED_LANGS.map((code) => (
                    <li key={code} role="option" aria-selected={lang === code}>
                      <button
                        type="button"
                        onClick={() => {
                          setLangMenuOpen(false);
                          if (code !== lang) {
                            trackAnalyticsEvent('language_switch', { from: lang, to: code });
                            onSwitchLang(code);
                          }
                        }}
                        className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E43232] ${
                          lang === code
                            ? 'bg-[#E43232]/15 text-[#FAFAFA] font-bold'
                            : 'text-[#B0B0B5] hover:bg-[#252528] hover:text-[#FAFAFA]'
                        }`}
                      >
                        <span className="uppercase font-bold">{code}</span>
                        <span className="text-[11px] font-normal text-[#B0B0B5]">{LANG_NAMES[code]}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <a
              href={`${homeHref}#form`}
              onClick={handleCtaClick}
              className="hidden sm:inline-flex min-h-[44px] items-center justify-center px-4 py-2 text-sm font-semibold text-[#0A0A0A] bg-[#E43232] hover:bg-[#F04444] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAFA]"
            >
              {t.nav.cta}
            </a>

            <button
              ref={triggerRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={t.nav.openMenu}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#303036] bg-[#131316] text-[#FAFAFA] hover:bg-[#252528] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          className="fixed inset-0 z-[60] lg:hidden bg-black/70 backdrop-blur-xs flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMenuOpen(false);
              triggerRef.current?.focus();
            }
          }}
        >
          <div
            id="mobile-nav-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile menu"
            className="w-full max-w-xs h-full bg-[#131316] border-l border-[#242429] text-[#FAFAFA] p-6 flex flex-col justify-between overflow-y-auto"
          >
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#242429]">
                <BrandLogo compact title={t.brandName} subline={contacts.brandSubline} />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    triggerRef.current?.focus();
                  }}
                  aria-label={t.nav.closeMenu}
                  className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#303036] bg-[#252528] text-[#FAFAFA] hover:bg-[#313135] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232]"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label="Mobile navigation" className="mt-6 flex flex-col gap-1.5">
                {navItems.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`${homeHref}#${item.id}`}
                      onClick={(e) => handleNavClick(e, item.id)}
                      className={`px-3 py-3 text-base font-medium rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232] ${
                        isActive
                          ? 'bg-[#252528] text-[#FAFAFA] border-l-2 border-[#E43232]'
                          : 'text-[#FAFAFA] hover:bg-[#252528]'
                      }`}
                    >
                      {item.label}
                    </a>
                  );
                })}
              </nav>

              <div className="mt-6 pt-6 border-t border-[#242429]">
                <div className="flex items-center gap-2" role="group" aria-label="Mobile language switcher">
                  {SUPPORTED_LANGS.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        trackAnalyticsEvent('language_switch', { from: lang, to: code });
                        onSwitchLang(code);
                      }}
                      aria-pressed={lang === code}
                      className={`flex-1 py-2.5 text-sm font-bold uppercase rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAFA] ${
                        lang === code
                          ? 'bg-[#E43232] text-[#0A0A0A] border-[#E43232]'
                          : 'bg-[#252528] text-[#B0B0B5] border-[#303036] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-[#242429] flex flex-col gap-4">
              {visibleSocials.length > 0 && (
                <div className="flex items-center gap-2">
                  {visibleSocials.map((s) => (
                    <a
                      key={s.id}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label}
                      className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#303036] bg-[#252528] text-[#B0B0B5] hover:text-[#FAFAFA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232]"
                    >
                      <SocialIcon platform={s.id} />
                    </a>
                  ))}
                </div>
              )}
              <a
                href={`${homeHref}#form`}
                onClick={handleCtaClick}
                className="w-full inline-flex items-center justify-center px-5 py-3 text-base font-semibold text-[#0A0A0A] bg-[#E43232] hover:bg-[#F04444] rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAFA]"
              >
                {t.nav.cta}
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

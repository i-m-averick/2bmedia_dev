import React, { useEffect, useState } from 'react';
import { getHomePath } from '../lib/i18n';
import { useUiDictionary } from '../lib/siteContentContext';
import { trackAnalyticsEvent } from '../lib/tracking';
import type { Lang } from '../types';

interface MobileCtaBarProps {
  lang: Lang;
  onScrollToSection: (sectionId: string) => void;
}

export function MobileCtaBar({ lang, onScrollToSection }: MobileCtaBarProps) {
  const t = useUiDictionary(lang);
  const [visible, setVisible] = useState(false);
  const [formVisible, setFormVisible] = useState(false);

  // Hide the bar while the enrollment form itself is on screen: one
  // primary CTA at a time, and the bar must not cover submit/errors.
  useEffect(() => {
    const formEl = document.getElementById('form');
    if (!formEl || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setFormVisible(entry.intersectionRatio >= 0.3),
      { threshold: [0, 0.3] }
    );
    observer.observe(formEl);
    return () => observer.disconnect();
  }, []);

  const shown = visible && !formVisible;

  useEffect(() => {
    const checkPastHero = () => {
      const heroEl = document.getElementById('hero');
      if (!heroEl) {
        setVisible(false);
        return;
      }
      const rect = heroEl.getBoundingClientRect();
      // Visible only once user scrolls below the Hero block (header height ~64px)
      setVisible(rect.bottom <= 64);
    };

    checkPastHero();
    window.addEventListener('scroll', checkPastHero, { passive: true });
    window.addEventListener('resize', checkPastHero, { passive: true });
    return () => {
      window.removeEventListener('scroll', checkPastHero);
      window.removeEventListener('resize', checkPastHero);
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    trackAnalyticsEvent('click_cta', { location: 'mobile_sticky_bar' });
    onScrollToSection('form');
  };

  return (
    <div
      aria-hidden={!shown}
      className={`fixed bottom-0 inset-x-0 z-30 sm:hidden border-t border-[#242429] bg-[#0A0A0A]/95 pb-[env(safe-area-inset-bottom)] transition-all duration-200 ${
        shown ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <a
        href={`${getHomePath(lang)}#form`}
        onClick={handleClick}
        tabIndex={shown ? 0 : -1}
        aria-label={t.nav.cta}
        className="flex min-h-[48px] w-full items-center justify-center bg-[#E43232] px-4 py-3 text-base font-semibold text-[#0A0A0A] hover:bg-[#F04444] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAFA]"
      >
        {t.nav.cta}
      </a>
    </div>
  );
}

import React, { useState } from 'react';
import { useUiDictionary } from '../lib/siteContentContext';
import {
  applyConsentModeV2,
  captureInitialAttribution,
  saveConsentCookie,
  type CookiePreferences,
} from '../lib/tracking';
import type { Lang } from '../types';

interface CookieConsentBannerProps {
  lang: Lang;
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

export function CookieConsentBanner({
  lang,
  isOpen,
  onClose,
  onNavigate,
}: CookieConsentBannerProps) {
  const t = useUiDictionary(lang);
  const [showDetails, setShowDetails] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  if (!isOpen) return null;

  const commitPreferences = async (nextAnalytics: boolean, nextMarketing: boolean) => {
    const prefs: CookiePreferences = {
      necessary: true,
      analytics: nextAnalytics,
      marketing: nextMarketing,
      decidedAt: new Date().toISOString(),
    };
    saveConsentCookie(prefs);
    applyConsentModeV2(prefs);

    try {
      const attr = captureInitialAttribution();
      await fetch('/api/public/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: attr.session_id,
          analytics: nextAnalytics,
          marketing: nextMarketing,
        }),
      });
    } catch {
      // Cookie consent is stored locally even if network fails
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-label={t.cookie.title}
      className={`fixed bottom-3 sm:bottom-4 right-3 left-3 sm:right-4 sm:left-auto sm:max-w-lg z-50 overflow-y-auto bg-[#131316]/95 border border-[#303036] rounded-xl shadow-2xl p-4 sm:p-5 text-[#FAFAFA] ${showDetails ? 'max-h-[85dvh]' : 'max-h-[42dvh]'}`}
    >
      <h3 className="text-base font-bold text-[#FAFAFA] mb-1.5">{t.cookie.title}</h3>
      <p className="text-xs sm:text-sm text-[#B0B0B5] leading-relaxed mb-3 line-clamp-2 sm:line-clamp-none">
        {t.cookie.description}{' '}
        <a
          href={`/${lang}/legal/cookie-policy`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(`/${lang}/legal/cookie-policy`);
          }}
          className="inline-block py-1 -my-1 text-[#F87171] underline underline-offset-2 hover:text-[#FAFAFA]"
        >
          {t.cookie.policyLink}
        </a>
      </p>

      {showDetails && (
        <div id="cookie-preferences-details" className="mb-4 space-y-2.5 border-t border-b border-[#242429] py-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#FAFAFA]">{t.cookie.necessaryLabel}</div>
              <div className="text-xs text-[#B0B0B5]">{t.cookie.necessaryDesc}</div>
            </div>
            <input
              type="checkbox"
              checked
              disabled
              aria-label={t.cookie.necessaryLabel}
              className="mt-1 w-6 h-6 rounded accent-[#E43232]"
            />
          </div>

          <label className="flex items-start justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-[#FAFAFA]">{t.cookie.analyticsLabel}</div>
              <div className="text-xs text-[#B0B0B5]">{t.cookie.analyticsDesc}</div>
            </div>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="mt-1 w-6 h-6 rounded border-[#303036] accent-[#E43232]"
            />
          </label>

          <label className="flex items-start justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-[#FAFAFA]">{t.cookie.marketingLabel}</div>
              <div className="text-xs text-[#B0B0B5]">{t.cookie.marketingDesc}</div>
            </div>
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
              className="mt-1 w-6 h-6 rounded border-[#303036] accent-[#E43232]"
            />
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void commitPreferences(true, true)}
          className="inline-flex min-h-[44px] items-center px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0A0A0A] bg-[#E43232] hover:bg-[#F04444] rounded-lg transition-colors whitespace-nowrap"
        >
          {t.cookie.acceptAll}
        </button>
        <button
          type="button"
          onClick={() => void commitPreferences(false, false)}
          className="inline-flex min-h-[44px] items-center px-3.5 py-2 text-xs sm:text-sm font-medium text-[#FAFAFA] bg-[#252528] border border-[#303036] hover:bg-[#313135] rounded-lg transition-colors whitespace-nowrap"
        >
          {t.cookie.rejectOptional}
        </button>
        {!showDetails ? (
          <button
            type="button"
            onClick={() => setShowDetails(true)}
            aria-expanded={showDetails}
            aria-controls="cookie-preferences-details"
            className="inline-flex min-h-[44px] items-center px-3 py-2 text-xs sm:text-sm font-medium text-[#B0B0B5] hover:text-[#FAFAFA] underline underline-offset-2 whitespace-nowrap"
          >
            {t.cookie.customize}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void commitPreferences(analytics, marketing)}
            className="inline-flex min-h-[44px] items-center px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#F87171] border border-[#F87171]/60 hover:bg-[#252528] rounded-lg transition-colors whitespace-nowrap"
          >
            {t.cookie.savePrefs}
          </button>
        )}
      </div>
    </div>
  );
}

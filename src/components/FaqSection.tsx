import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { getHomePath, pickLocalized, shouldShowKicker } from '../lib/i18n';
import { useUiDictionary } from '../lib/siteContentContext';
import { trackAnalyticsEvent } from '../lib/tracking';
import { ScrollReveal } from './ScrollReveal';
import type { FaqItem, Lang } from '../types';

interface FaqSectionProps {
  lang: Lang;
  faqs: FaqItem[];
  onScrollToSection: (sectionId: string) => void;
}

export function FaqSection({ lang, faqs, onScrollToSection }: FaqSectionProps) {
  const t = useUiDictionary(lang);
  const [openId, setOpenId] = useState<number | null>(faqs[0]?.id ?? null);

  return (
    <section id="faq" className="scroll-mt-20 py-14 sm:py-24 bg-[#131316]/60 border-b border-[#242429]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <ScrollReveal>
          <div className="max-w-2xl mb-10 sm:mb-12">
            {shouldShowKicker(t.faq.kicker, t.faq.title) && (
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F87171] mb-2">
                {t.faq.kicker}
              </p>
            )}
            <h2
              className="text-2xl sm:text-4xl font-bold tracking-tight text-[#FAFAFA] mb-3 break-words"
              style={{ textWrap: 'balance' }}
            >
              {t.faq.title}
            </h2>
            <p className="text-sm sm:text-base text-[#B0B0B5] leading-relaxed">
              {t.faq.subtitle}
            </p>
          </div>
        </ScrollReveal>

        <div className="space-y-3.5">
          {faqs.map((faq, idx) => {
            const isOpen = openId === faq.id;
            const question = pickLocalized(faq, 'question', lang);
            const answer = pickLocalized(faq, 'answer', lang);
            const panelId = `faq-panel-${faq.id}`;
            const btnId = `faq-btn-${faq.id}`;

            return (
              <ScrollReveal key={faq.id} delay={idx * 50}>
                <div
                  className="surface-card rounded-xl overflow-hidden transition-colors"
                >
                  <h3>
                    <button
                      id={btnId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenId(isOpen ? null : faq.id)}
                      className="w-full px-4 sm:px-5 py-4 text-left flex items-center justify-between gap-3 sm:gap-4 text-sm sm:text-lg font-semibold text-[#FAFAFA] hover:bg-[#252528]/50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E43232]"
                    >
                      <span className="min-w-0 flex-1 break-words">{question}</span>
                      <ChevronDown
                        className={`w-5 h-5 shrink-0 text-[#B0B0B5] transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#F87171]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={btnId}
                      className="px-4 sm:px-5 pb-5 pt-4 text-sm sm:text-base text-[#B0B0B5] leading-relaxed border-t border-[#242429]/70 break-words"
                    >
                      {answer}
                    </div>
                  )}
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        <ScrollReveal delay={100}>
          <div className="mt-10 text-center">
            <a
              href={`${getHomePath(lang)}#form`}
              onClick={(e) => {
                e.preventDefault();
                trackAnalyticsEvent('click_cta', { location: 'faq_bottom' });
                onScrollToSection('form');
              }}
              className="inline-flex items-center justify-center px-7 py-3 text-sm sm:text-base font-semibold text-[#0A0A0A] bg-[#E43232] hover:bg-[#F04444] rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAFA]"
            >
              {t.faq.cta}
            </a>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

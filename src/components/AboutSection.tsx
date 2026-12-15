import React from 'react';
import { useUiDictionary } from '../lib/siteContentContext';
import { ScrollReveal } from './ScrollReveal';
import type { Lang } from '../types';

export function AboutSection({ lang }: { lang: Lang }) {
  const t = useUiDictionary(lang);

  return (
    <section id="about" className="scroll-mt-20 py-14 sm:py-24 bg-[#0A0A0A] border-b border-[#242429]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <ScrollReveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5 min-w-0">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F87171] mb-3">
                {t.about.kicker}
              </p>
              <h2
                className="text-2xl sm:text-4xl font-bold tracking-tight text-[#FAFAFA] mb-4 sm:mb-5 break-words"
                style={{ textWrap: 'balance' }}
              >
                {t.about.title}
              </h2>
              <p className="text-sm sm:text-base text-[#B0B0B5] leading-relaxed break-words">
                {t.about.lead}
              </p>
            </div>

            <div className="lg:col-span-7 space-y-4 min-w-0">
              {t.about.pillars.map((pillar, idx) => (
                <ScrollReveal key={pillar.num} delay={idx * 80}>
                  <div
                    className="glass-card rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6"
                  >
                    <span className="text-sm font-bold text-[#F87171] tabular-nums shrink-0 w-10">
                      {pillar.num}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base sm:text-lg font-semibold text-[#FAFAFA] mb-1.5 break-words">
                        {pillar.title}
                      </h3>
                      <p className="text-sm sm:text-base text-[#B0B0B5] leading-relaxed break-words">
                        {pillar.desc}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={150}>
          <div className="mt-10 sm:mt-12 glass-card rounded-xl p-5 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8">
            {t.about.metrics.map((m) => (
              <div key={m.label} className="min-w-0">
                <div className="text-2xl sm:text-4xl font-bold tracking-tight text-[#FAFAFA] tabular-nums">
                  {m.value}
                </div>
                <div className="mt-1 text-xs sm:text-sm text-[#B0B0B5] break-words">{m.label}</div>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

import React, { useState } from 'react';
import { ArrowRight, Newspaper } from 'lucide-react';
import { pickLocalized } from '../lib/i18n';
import { useUiDictionary } from '../lib/siteContentContext';
import type { Lang, NewsArticle } from '../types';
import { ScrollReveal } from './ScrollReveal';

interface NewsSectionProps {
  lang: Lang;
  news: NewsArticle[];
  onNavigate: (path: string) => void;
}

function NewsImage({ src, alt, title }: { src: string; alt: string; title: string }) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="w-full h-full bg-[#131316] text-[#FAFAFA] flex flex-col items-center justify-center p-6 text-center">
        <Newspaper className="w-7 h-7 text-[#F87171] mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-[#D4D4D8]">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

export function NewsSection({ lang, news, onNavigate }: NewsSectionProps) {
  const t = useUiDictionary(lang);

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(lang === 'ro' ? 'ro-MD' : lang === 'ru' ? 'ru-RU' : 'en-GB', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  return (
    <section id="news" className="scroll-mt-20 py-14 sm:py-24 bg-[#131316]/60 border-b border-[#242429]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10 sm:mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#F87171] mb-2">
            {t.news.kicker}
          </p>
          <h2
            className="text-2xl sm:text-4xl font-bold tracking-tight text-[#FAFAFA] mb-3 break-words"
            style={{ textWrap: 'balance' }}
          >
            {t.news.title}
          </h2>
          <p className="text-sm sm:text-base text-[#B0B0B5] leading-relaxed">
            {t.news.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {news.map((article, idx) => {
            const title = pickLocalized(article, 'title', lang);
            const brief = pickLocalized(article, 'brief', lang);

            return (
              <ScrollReveal key={article.id} delay={idx * 80}>
                <article
                  className="group glass-card rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#E43232]/40 transition-colors h-full"
                >
                <div>
                  <a
                    href={`/${lang}/news/${article.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/${lang}/news/${article.slug}`);
                    }}
                    className="block aspect-[16/10] bg-[#131316] overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232]"
                  >
                    <NewsImage src={article.cover_url} alt={title} title={title} />
                  </a>
                  <div className="p-6">
                    <div className="text-xs text-[#B0B0B5] mb-2 tabular-nums">
                      <time dateTime={article.published_at}>{formatDate(article.published_at)}</time>
                    </div>
                    <h3 className="text-lg font-bold tracking-tight text-[#FAFAFA] mb-2.5">
                      <a
                        href={`/${lang}/news/${article.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/${lang}/news/${article.slug}`);
                        }}
                        className="hover:text-[#F87171] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232] rounded-sm"
                      >
                        {title}
                      </a>
                    </h3>
                    <p className="text-sm text-[#B0B0B5] leading-relaxed line-clamp-3">
                      {brief}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-1">
                  <a
                    href={`/${lang}/news/${article.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/${lang}/news/${article.slug}`);
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F87171] hover:text-[#FAFAFA] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232] rounded-sm"
                  >
                    <span>{t.news.readMore}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import React, { useState } from 'react';
import { ArrowRight, Newspaper } from 'lucide-react';
import { pickLocalized, shouldShowKicker } from '../lib/i18n';
import { useUiDictionary } from '../lib/siteContentContext';
import type { Lang, NewsArticle } from '../types';
import { ScrollReveal } from './ScrollReveal';

interface NewsSectionProps {
  lang: Lang;
  news: NewsArticle[];
  onNavigate: (path: string) => void;
}

export function formatNewsDate(iso: string, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(lang === 'ro' ? 'ro-MD' : lang === 'ru' ? 'ru-RU' : 'en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function NewsCard({
  article,
  lang,
  onNavigate,
  headingLevel = 3,
}: {
  article: NewsArticle;
  lang: Lang;
  onNavigate: (path: string) => void;
  headingLevel?: 2 | 3;
}) {
  const t = useUiDictionary(lang);
  const title = pickLocalized(article, 'title', lang);
  const brief = pickLocalized(article, 'brief', lang);
  const href = `/${lang}/news/${article.slug}`;

  return (
    <article className="group surface-card rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#E43232]/40 transition-colors h-full">
      <div>
        <a
          href={href}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(href);
          }}
          className="block aspect-[16/10] bg-[#131316] overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232]"
        >
          <NewsImage src={article.cover_url} alt={title} title={title} />
        </a>
        <div className="p-6">
          <div className="text-xs text-[#B0B0B5] mb-2 tabular-nums">
            <time dateTime={article.published_at}>{formatNewsDate(article.published_at, lang)}</time>
          </div>
          {headingLevel === 2 ? (
            <h2 className="text-lg font-bold tracking-tight text-[#FAFAFA] mb-2.5">
              <a
                href={href}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(href);
                }}
                className="hover:text-[#F87171] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232] rounded-sm"
              >
                {title}
              </a>
            </h2>
          ) : (
            <h3 className="text-lg font-bold tracking-tight text-[#FAFAFA] mb-2.5">
              <a
                href={href}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(href);
                }}
                className="hover:text-[#F87171] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232] rounded-sm"
              >
                {title}
              </a>
            </h3>
          )}
          <p className="text-sm text-[#B0B0B5] leading-relaxed line-clamp-3">{brief}</p>
        </div>
      </div>
      <div className="px-6 pb-6 pt-1">
        <a
          href={href}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(href);
          }}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#F87171] hover:text-[#FAFAFA] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232] rounded-sm"
        >
          <span>{t.news.readMore}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

export function NewsImage({ src, alt, title, eager = false }: { src: string; alt: string; title: string; eager?: boolean }) {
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
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

export function NewsSection({ lang, news, onNavigate }: NewsSectionProps) {
  const t = useUiDictionary(lang);
  const latest = news.slice(0, 3);
  const allNewsHref = `/${lang}/news`;

  return (
    <section id="news" className="scroll-mt-20 py-14 sm:py-24 bg-[#131316]/60 border-b border-[#242429]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10 sm:mb-12">
          {shouldShowKicker(t.news.kicker, t.news.title) && (
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F87171] mb-2">
              {t.news.kicker}
            </p>
          )}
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
          {latest.map((article, idx) => (
            <ScrollReveal key={article.id} delay={idx * 80}>
              <NewsCard article={article} lang={lang} onNavigate={onNavigate} />
            </ScrollReveal>
          ))}
        </div>

        {news.length > 3 && (
          <div className="mt-10 flex justify-center">
            <a
              href={allNewsHref}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(allNewsHref);
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 px-6 py-3 text-sm font-semibold text-[#FAFAFA] border border-[#303036] bg-[#131316] hover:border-[#E43232]/60 hover:text-[#F87171] rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232]"
            >
              <span>{t.news.viewAll}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        )}

        {news.length === 0 && (
          <p className="border border-dashed border-[#303036] rounded-xl p-8 text-center text-sm text-[#B0B0B5]">
            {t.news.empty}
          </p>
        )}
      </div>
    </section>
  );
}

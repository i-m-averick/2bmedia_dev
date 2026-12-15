import React from 'react';
import DOMPurify from 'dompurify';
import { ArrowLeft, Calendar, ChevronRight, Clock, Monitor, Users } from 'lucide-react';
import { getHomePath, isPlaceholderMeta, pickLocalized, shouldShowKicker } from '../lib/i18n';
import { useEffectiveLegalDoc, useUiDictionary } from '../lib/siteContentContext';
import { trackAnalyticsEvent } from '../lib/tracking';
import type { Course, Lang, LegalDocSlug, NewsArticle } from '../types';
import { CourseThumbnail, InstructorAvatar } from './CoursesSection';
import { formatNewsDate, NewsCard, NewsImage } from './NewsSection';
import { ScrollReveal } from './ScrollReveal';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

function Breadcrumbs({
  items,
  onNavigate,
}: {
  items: BreadcrumbItem[];
  onNavigate: (path: string) => void;
}) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 sm:mb-5">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#9CA3AF]">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#52525B] shrink-0" aria-hidden="true" />}
              {item.href && !isLast ? (
                <a
                  title={item.label}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.href!);
                  }}
                  className="inline-flex min-h-[28px] items-center hover:text-[#FAFAFA] transition-colors truncate"
                >
                  {item.label}
                </a>
              ) : (
                <span aria-current="page" title={item.label} className="inline-flex min-h-[28px] items-center text-[#D4D4D8] font-medium truncate">
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function CourseDetailPage({
  lang,
  course,
  onNavigate,
  onSignup,
}: {
  lang: Lang;
  course: Course;
  onNavigate: (path: string) => void;
  onSignup: (slug: string) => void;
}) {
  const t = useUiDictionary(lang);
  const homeHref = getHomePath(lang);
  const name = pickLocalized(course, 'name', lang);
  const brief = pickLocalized(course, 'brief', lang);
  const fullHtml = DOMPurify.sanitize(pickLocalized(course, 'full', lang));
  const programHtml = DOMPurify.sanitize(pickLocalized(course, 'program', lang));
  const audience = pickLocalized(course, 'audience', lang);
  const format = pickLocalized(course, 'format', lang);
  const duration = pickLocalized(course, 'duration', lang);
  const teacherRole = pickLocalized(course, 'teacher_role', lang);
  const hasFull = fullHtml.replace(/<[^>]*>/g, '').trim().length > 0;
  const hasProgram = programHtml.replace(/<[^>]*>/g, '').trim().length > 0;
  const metaItems = [
    { Icon: Clock, label: t.courses.durationLabel, value: duration },
    { Icon: Monitor, label: t.courses.formatLabel, value: format },
    { Icon: Users, label: t.courses.audienceLabel, value: audience },
  ].filter((item) => item.value?.trim() && !isPlaceholderMeta(item.value));

  return (
    <main className="py-10 sm:py-16 bg-[#0A0A0A] text-[#FAFAFA] min-h-[70vh]">
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6">
        <Breadcrumbs
          items={[
            { label: t.brandName, href: homeHref },
            { label: t.nav.courses, href: `${homeHref}#courses` },
            { label: name },
          ]}
          onNavigate={onNavigate}
        />

        <div className="surface-card rounded-xl overflow-hidden flex flex-col">
          {course.image_url && (
            <div className="order-2 sm:order-1 aspect-[16/7] bg-[#131316] overflow-hidden border-b border-[#242429]">
              <CourseThumbnail src={course.image_url} alt={name} title={name} eager />
            </div>
          )}

          <div className="order-1 sm:order-2 p-5 sm:p-10 pb-4 sm:pb-0">
            <h1
              className="text-2xl sm:text-5xl font-bold tracking-tight text-[#FAFAFA] mb-4 break-words"
              style={{ textWrap: 'balance' }}
            >
              {name}
            </h1>
            <p className="text-sm sm:text-lg text-[#D4D4D8] leading-relaxed mb-6 break-words">
              {brief}
            </p>

            {course.teacher_name && (
              <div className="mb-2 sm:mb-8 p-4 rounded-xl bg-[#131316]/80 border border-[#242429] flex items-center gap-3.5">
                <InstructorAvatar src={course.teacher_photo_url} name={course.teacher_name} size={56} />
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-bold text-[#FAFAFA] break-words">
                    {course.teacher_name}
                  </div>
                  {teacherRole && (
                    <div className="text-xs sm:text-sm font-medium text-[#F87171] break-words">
                      {teacherRole}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="order-3 px-5 pt-5 pb-5 sm:px-10 sm:pt-0 sm:pb-10">
            {metaItems.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-5 border-t border-b border-[#242429] mb-8">
                {metaItems.map(({ Icon, label, value }) => (
                  <div key={label} className="flex items-start gap-3">
                    <Icon className="w-5 h-5 text-[#F87171] mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <div className="text-xs font-semibold text-[#B0B0B5]">{label}</div>
                      <div className="text-sm font-medium text-[#FAFAFA]">{value}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {hasFull && <div className="tiptap-prose mb-8" dangerouslySetInnerHTML={{ __html: fullHtml }} />}

            {hasProgram && (
              <div className="pt-6 border-t border-[#242429] mb-8">
                <h2 className="text-xl font-bold text-[#FAFAFA] mb-4">{t.courses.programTitle}</h2>
                <div className="tiptap-prose" dangerouslySetInnerHTML={{ __html: programHtml }} />
              </div>
            )}

            <div className="pt-6 border-t border-[#242429] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-[#B0B0B5]">{t.courses.noPricesNote}</p>
              <button
                type="button"
                onClick={() => {
                  trackAnalyticsEvent('click_cta', { location: 'course_detail', course: course.slug });
                  onSignup(course.slug);
                }}
                className="inline-flex items-center justify-center px-6 py-3 text-base font-semibold text-[#0A0A0A] bg-[#E43232] hover:bg-[#F04444] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAFA]"
              >
                {t.courses.btnSignup}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export function NewsListPage({
  lang,
  news,
  onNavigate,
}: {
  lang: Lang;
  news: NewsArticle[];
  onNavigate: (path: string) => void;
}) {
  const t = useUiDictionary(lang);
  const homeHref = getHomePath(lang);

  return (
    <main className="py-10 sm:py-16 bg-[#0A0A0A] text-[#FAFAFA] min-h-[70vh]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <Breadcrumbs
          items={[
            { label: t.brandName, href: homeHref },
            { label: t.news.allTitle },
          ]}
          onNavigate={onNavigate}
        />

        <div className="max-w-2xl mb-10 sm:mb-12">
          {shouldShowKicker(t.news.kicker, t.news.allTitle) && (
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F87171] mb-2">
              {t.news.kicker}
            </p>
          )}
          <h1
            className="text-2xl sm:text-4xl font-bold tracking-tight text-[#FAFAFA] mb-3 break-words"
            style={{ textWrap: 'balance' }}
          >
            {t.news.allTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#B0B0B5] leading-relaxed">
            {t.news.allSubtitle}
          </p>
        </div>

        {news.length > 0 ? (
          <div className={`grid grid-cols-1 gap-6 ${news.length === 1 ? 'sm:max-w-xl' : 'md:grid-cols-3'}`}>
            {news.map((article, idx) => (
              <ScrollReveal key={article.id} delay={(idx % 3) * 80}>
                <NewsCard article={article} lang={lang} onNavigate={onNavigate} headingLevel={2} />
              </ScrollReveal>
            ))}
          </div>
        ) : (
          <p className="border border-dashed border-[#303036] rounded-xl p-8 text-center text-sm text-[#B0B0B5]">
            {t.news.empty}
          </p>
        )}

        <div className="mt-10">
          <a
            href={`${homeHref}#news`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`${homeHref}#news`);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#B0B0B5] hover:text-[#FAFAFA] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232] rounded-sm"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.news.backToNews}</span>
          </a>
        </div>
      </div>
    </main>
  );
}

export function NewsDetailPage({
  lang,
  article,
  onNavigate,
}: {
  lang: Lang;
  article: NewsArticle;
  onNavigate: (path: string) => void;
}) {
  const t = useUiDictionary(lang);
  const homeHref = getHomePath(lang);
  const newsListHref = `/${lang}/news`;
  const title = pickLocalized(article, 'title', lang);
  const brief = pickLocalized(article, 'brief', lang);
  const bodyHtml = DOMPurify.sanitize(pickLocalized(article, 'body', lang));

  return (
    <main className="py-12 sm:py-16 bg-[#0A0A0A] text-[#FAFAFA] min-h-[70vh]">
      <article className="max-w-[820px] mx-auto px-4 sm:px-6">
        <Breadcrumbs
          items={[
            { label: t.brandName, href: homeHref },
            { label: t.nav.news, href: newsListHref },
            { label: title },
          ]}
          onNavigate={onNavigate}
        />

        {article.cover_url && (
          <div className="aspect-[16/8] bg-[#131316] rounded-xl overflow-hidden border border-[#242429] mb-8 sm:mb-10">
            <NewsImage src={article.cover_url} alt={title} title={title} eager />
          </div>
        )}
        <div>
            <div className="flex items-center gap-2 text-xs text-[#B0B0B5] mb-3 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-[#F87171]" aria-hidden="true" />
              <time dateTime={article.published_at}>{formatNewsDate(article.published_at, lang)}</time>
            </div>
            <h1
              className="text-3xl sm:text-5xl font-bold tracking-tight text-[#FAFAFA] mb-4"
              style={{ textWrap: 'balance' }}
            >
              {title}
            </h1>
            <p className="text-base sm:text-lg text-[#D4D4D8] leading-relaxed mb-8 pb-6 border-b border-[#242429]">
              {brief}
            </p>
            <div className="tiptap-prose" dangerouslySetInnerHTML={{ __html: bodyHtml }} />
        </div>
      </article>
    </main>
  );
}

export function LegalPage({
  lang,
  docSlug,
  onNavigate,
}: {
  lang: Lang;
  docSlug: LegalDocSlug;
  onNavigate: (path: string) => void;
}) {
  const t = useUiDictionary(lang);
  const homeHref = getHomePath(lang);
  const doc = useEffectiveLegalDoc(docSlug, lang);

  return (
    <main className="py-12 sm:py-16 bg-[#0A0A0A] text-[#FAFAFA] min-h-[70vh]">
      <div className="max-w-[820px] mx-auto px-4 sm:px-6">
        <Breadcrumbs
          items={[
            { label: t.brandName, href: homeHref },
            { label: doc.title },
          ]}
          onNavigate={onNavigate}
        />

        <div className="border-t border-[#242429] pt-8 sm:pt-10">
          {doc.updatedAt && (
            <div className="text-xs text-[#B0B0B5] mb-2 tabular-nums">
              {doc.updatedAt}
            </div>
          )}
          <h1 className="text-3xl font-bold tracking-tight text-[#FAFAFA] mb-8 pb-5 border-b border-[#242429]">
            {doc.title}
          </h1>

          <div className="space-y-6">
            {doc.sections.map((s) => (
              <section key={s.heading}>
                <h2 className="text-lg font-semibold text-[#FAFAFA] mb-2">{s.heading}</h2>
                {(Array.isArray(s.paragraphs) ? s.paragraphs : []).map((p, idx) => (
                  <p key={idx} className="text-sm sm:text-base text-[#B0B0B5] leading-relaxed mb-2">
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

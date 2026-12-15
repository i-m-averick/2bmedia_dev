import React, { useState } from 'react';
import { ArrowRight, Film, User } from 'lucide-react';
import { isPlaceholderMeta, pickLocalized, shouldShowKicker } from '../lib/i18n';
import { useUiDictionary } from '../lib/siteContentContext';
import { trackAnalyticsEvent } from '../lib/tracking';
import type { Course, Lang } from '../types';
import { ScrollReveal } from './ScrollReveal';

interface CoursesSectionProps {
  lang: Lang;
  courses: Course[];
  onNavigate: (path: string) => void;
  onSelectCourseForForm: (courseSlug: string) => void;
}

export function CourseThumbnail({ src, alt, title, eager = false }: { src: string; alt: string; title: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="w-full h-full min-h-[200px] bg-[#131316] text-[#FAFAFA] flex flex-col items-center justify-center p-6 text-center">
        <Film className="w-8 h-8 text-[#F87171] mb-2" aria-hidden="true" />
        <span className="text-sm font-medium text-[#D4D4D8]">{title}</span>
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
      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
    />
  );
}

export function InstructorAvatar({ src, name, size = 44 }: { src?: string; name: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (failed || !src) {
    return (
      <span
        style={{ width: size, height: size }}
        className="rounded-full bg-[#252528] border border-[#303036] text-[#FAFAFA] inline-flex items-center justify-center shrink-0 text-xs font-bold"
        aria-hidden="true"
      >
        {initials || <User className="w-4 h-4 text-[#B0B0B5]" />}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className="rounded-full object-cover object-center border border-[#303036] bg-[#18181D] shrink-0"
    />
  );
}

export function CoursesSection({
  lang,
  courses,
  onNavigate,
  onSelectCourseForForm,
}: CoursesSectionProps) {
  const t = useUiDictionary(lang);

  return (
    <section id="courses" className="scroll-mt-20 py-14 sm:py-24 bg-[#0A0A0A] border-b border-[#242429]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10 sm:mb-12">
          {shouldShowKicker(t.courses.kicker, t.courses.title) && (
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F87171] mb-2">
              {t.courses.kicker}
            </p>
          )}
          <h2
            className="text-2xl sm:text-[2.75rem] sm:leading-[1.05] font-bold tracking-tight text-[#FAFAFA] mb-3 break-words"
            style={{ textWrap: 'balance' }}
          >
            {t.courses.title}
          </h2>
          <p className="text-sm sm:text-lg text-[#B0B0B5] leading-relaxed">
            {t.courses.subtitle}
          </p>
        </div>

        <div className="space-y-6 max-w-5xl mx-auto">
          {courses.map((course, idx) => {
            const name = pickLocalized(course, 'name', lang);
            const brief = pickLocalized(course, 'brief', lang);
            const format = pickLocalized(course, 'format', lang);
            const duration = pickLocalized(course, 'duration', lang);
            const teacherRole = pickLocalized(course, 'teacher_role', lang);
            const showDuration = Boolean(duration.trim()) && !isPlaceholderMeta(duration);
            const showFormat = Boolean(format.trim()) && !isPlaceholderMeta(format);

            return (
              <ScrollReveal key={course.id} delay={idx * 60}>
                <article
                  className="group surface-card rounded-xl overflow-hidden flex flex-col md:flex-row hover:border-[#E43232]/45 transition-colors"
                >
                <div className="md:w-80 md:shrink-0 h-52 sm:h-56 md:h-auto bg-[#131316] overflow-hidden border-b md:border-b-0 md:border-r border-[#242429]">
                  <CourseThumbnail src={course.image_url} alt={name} title={name} />
                </div>

                <div className="flex-1 min-w-0 p-5 sm:p-6 lg:p-8 flex flex-col justify-between gap-5">
                  <div className="min-w-0">
                    {(showDuration || showFormat) && (
                      <div className="text-xs font-medium text-[#B0B0B5] mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                        {showDuration && <span>{duration}</span>}
                        {showDuration && showFormat && <span aria-hidden="true">·</span>}
                        {showFormat && <span className="break-words">{format}</span>}
                      </div>
                    )}
                    <h3 className="text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-[#FAFAFA] mb-2.5 break-words">
                      {name}
                    </h3>
                    <p className="text-sm sm:text-base text-[#B0B0B5] leading-relaxed break-words">
                      {brief}
                    </p>

                    {course.teacher_name && (
                      <div className="mt-4 pt-4 border-t border-[#242429]/80 flex items-center gap-3 min-w-0">
                        <InstructorAvatar src={course.teacher_photo_url} name={course.teacher_name} size={44} />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#FAFAFA] truncate">
                            {course.teacher_name}
                          </div>
                          {teacherRole && (
                            <div className="text-xs text-[#F87171] leading-snug break-words">
                              {teacherRole}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        trackAnalyticsEvent('click_cta', { location: 'course_card', course: course.slug });
                        onSelectCourseForForm(course.slug);
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center px-5 py-2.5 text-sm font-semibold text-[#0A0A0A] bg-[#E43232] hover:bg-[#F04444] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAFA]"
                    >
                      {t.courses.btnSignup}
                    </button>
                    <a
                      href={`/${lang}/courses/${course.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        trackAnalyticsEvent('course_details_view', { course: course.slug });
                        onNavigate(`/${lang}/courses/${course.slug}`);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-[#FAFAFA] bg-[#252528] border border-[#303036] hover:bg-[#313135] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232]"
                    >
                      <span>{t.courses.btnDetails}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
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

import React from 'react';
import { pickLocalized, shouldShowKicker } from '../lib/i18n';
import { useUiDictionary } from '../lib/siteContentContext';
import type { Course, Lang } from '../types';
import { InstructorAvatar } from './CoursesSection';
import { ScrollReveal } from './ScrollReveal';

export function TeachersSection({ lang, courses = [] }: { lang: Lang; courses?: Course[] }) {
  const t = useUiDictionary(lang);

  const courseMentors = courses
    .filter((c) => Boolean(c.teacher_name?.trim()))
    .map((c) => ({
      id: String(c.id),
      photoUrl: c.teacher_photo_url,
      name: c.teacher_name,
      role: pickLocalized(c, 'teacher_role', lang),
      courseName: pickLocalized(c, 'name', lang),
    }));

  // No mentors assigned to any course and no dictionary entries: render
  // nothing instead of an empty heading block (nav links are hidden by
  // Header/Footer via the matching hasTeachers prop).
  if (courseMentors.length === 0 && (t.teachers.items?.length ?? 0) === 0) {
    return null;
  }

  return (
    <section id="teachers" className="scroll-mt-20 py-14 sm:py-24 bg-[#0A0A0A] border-b border-[#242429]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10 sm:mb-12">
          {shouldShowKicker(t.teachers.kicker, t.teachers.title) && (
            <p className="text-xs font-semibold uppercase tracking-widest text-[#F87171] mb-2">
              {t.teachers.kicker}
            </p>
          )}
          <h2
            className="text-2xl sm:text-4xl font-bold tracking-tight text-[#FAFAFA] mb-3 break-words"
            style={{ textWrap: 'balance' }}
          >
            {t.teachers.title}
          </h2>
          <p className="text-sm sm:text-lg text-[#B0B0B5] leading-relaxed">
            {t.teachers.subtitle}
          </p>
        </div>

        {courseMentors.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {courseMentors.map((mentor, idx) => (
              <ScrollReveal key={mentor.id} delay={idx * 50}>
                <article
                  className="surface-card rounded-xl p-6 text-center flex flex-col items-center hover:border-[#E43232]/40 transition-colors h-full"
                >
                <div className="mb-4 rounded-full p-1 border border-[#303036] bg-[#131316]">
                  <InstructorAvatar src={mentor.photoUrl} name={mentor.name} size={88} />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-[#FAFAFA] break-words">
                  {mentor.name}
                </h3>
                <p className="text-xs sm:text-sm font-medium text-[#F87171] mt-1 mb-2.5 break-words">
                  {mentor.role}
                </p>
                <p className="text-xs sm:text-sm text-[#B0B0B5] leading-relaxed break-words">
                  {mentor.courseName}
                </p>
              </article>
              </ScrollReveal>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {t.teachers.items.map((mentor, idx) => (
              <ScrollReveal key={mentor.name} delay={idx * 60}>
                <article
                  className="surface-card rounded-xl p-6 sm:p-8 text-center flex flex-col items-center hover:border-[#E43232]/40 transition-colors h-full"
                >
                <div
                  aria-hidden="true"
                  className="w-24 h-24 rounded-full bg-[#252528] border border-[#303036] flex items-center justify-center mb-5"
                >
                  <span className="text-xl font-bold tracking-wider text-[#FAFAFA]">
                    {mentor.initials}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#FAFAFA]">{mentor.name}</h3>
                <p className="text-sm font-medium text-[#F87171] mt-1 mb-3">{mentor.role}</p>
                <p className="text-sm text-[#B0B0B5] leading-relaxed">{mentor.bio}</p>
              </article>
              </ScrollReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

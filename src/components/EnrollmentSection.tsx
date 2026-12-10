import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Pause, Play, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { CountryIso2 } from 'react-international-phone';
import { pickLocalized } from '../lib/i18n';
import { useUiDictionary } from '../lib/siteContentContext';
import { captureInitialAttribution, trackAnalyticsEvent, trackLeadConversion } from '../lib/tracking';
import type { Course, Lang } from '../types';
import { InternationalPhoneField, resolveValidPhone } from './InternationalPhoneField';

interface EnrollmentSectionProps {
  lang: Lang;
  courses: Course[];
  selectedCourseSlug: string;
  onSelectCourseSlug: (slug: string) => void;
  sourceFormId?: string;
  onNavigate: (path: string) => void;
}

interface EnrollmentFormProps extends EnrollmentSectionProps {
  idPrefix?: string;
  onBeforeNavigate?: () => void;
  autoFocusName?: boolean;
}

interface EnrollmentModalProps extends EnrollmentSectionProps {
  isOpen: boolean;
  onClose: () => void;
}

const PLACEHOLDER_SILHOUETTES = [
  { id: 'av1', bg: '#E43232', top: '0px', left: '0px' },
  { id: 'av2', bg: '#252528', top: '5px', left: '30px' },
  { id: 'av3', bg: '#313135', top: '-2px', left: '60px' },
  { id: 'av4', bg: '#B91C1C', top: '4px', left: '90px' },
  { id: 'av5', bg: '#3F3F46', top: '0px', left: '120px' },
];

export function EnrollmentForm({
  lang,
  courses,
  selectedCourseSlug,
  onSelectCourseSlug,
  sourceFormId = 'landing_main_form',
  onNavigate,
  idPrefix = 'lead',
  onBeforeNavigate,
  autoFocusName = false,
}: EnrollmentFormProps) {
  const t = useUiDictionary(lang);
  const reduceMotion = useReducedMotion();
  const formOpenedAtRef = useRef<number>(Date.now());
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const isPreviewMode = import.meta.env.VITE_PUBLIC_PREVIEW_MODE === 'true';

  const [name, setName] = useState('');
  const [countryIso2, setCountryIso2] = useState<CountryIso2>('md');
  const [dialCode, setDialCode] = useState('373');
  const [phoneInput, setPhoneInput] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [preferredContactTime, setPreferredContactTime] = useState('');
  const [consentPrivacy, setConsentPrivacy] = useState(false);
  const [subscribeMarketing, setSubscribeMarketing] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    formOpenedAtRef.current = Date.now();
  }, [lang]);

  useEffect(() => {
    if (autoFocusName) {
      window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 40);
    }
  }, [autoFocusName]);

  useEffect(() => {
    if (selectedCourseSlug && errors.course_slug) {
      setErrors((prev) => ({ ...prev, course_slug: '' }));
    }
  }, [selectedCourseSlug, errors.course_slug]);

  useEffect(() => {
    if (!turnstileSiteKey || !turnstileRef.current) return;
    const existing = document.getElementById('cf-turnstile-script');
    if (!existing) {
      const s = document.createElement('script');
      s.id = 'cf-turnstile-script';
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      s.async = true;
      s.defer = true;
      document.head.appendChild(s);
    }
    const w = window as unknown as {
      turnstile?: {
        render: (el: HTMLElement, opts: Record<string, unknown>) => string;
        reset: (widgetId: string) => void;
        remove?: (widgetId: string) => void;
      };
    };
    const timer = window.setInterval(() => {
      if (w.turnstile && turnstileRef.current && !turnstileWidgetIdRef.current) {
        if (turnstileRef.current.hasChildNodes()) {
          turnstileRef.current.innerHTML = '';
        }
        const widgetId = w.turnstile.render(turnstileRef.current, {
          sitekey: turnstileSiteKey,
          callback: (tok: string) => setTurnstileToken(tok),
          'expired-callback': () => setTurnstileToken(''),
          'error-callback': () => setTurnstileToken(''),
        });
        turnstileWidgetIdRef.current = widgetId;
        window.clearInterval(timer);
      }
    }, 300);
    return () => {
      window.clearInterval(timer);
      if (w.turnstile && turnstileWidgetIdRef.current) {
        try {
          if (w.turnstile.remove) {
            w.turnstile.remove(turnstileWidgetIdRef.current);
          } else {
            w.turnstile.reset(turnstileWidgetIdRef.current);
          }
        } catch {}
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [turnstileSiteKey, lang]);

  const validateClient = (): { validationErrors: Record<string, string>; validPhone: string | null } => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) {
      next.name = t.enrollment.errors.name;
    }

    if (!selectedCourseSlug || !courses.some((c) => c.slug === selectedCourseSlug)) {
      next.course_slug = t.enrollment.errors.course;
    }

    const validPhone = resolveValidPhone(phoneInput, countryIso2, dialCode);
    if (!validPhone) {
      next.phone = t.enrollment.errors.phone;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      next.email = t.enrollment.errors.email;
    }

    if (!consentPrivacy) {
      next.consent_privacy = t.enrollment.errors.consent;
    }
    return { validationErrors: next, validPhone };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const { validationErrors, validPhone } = validateClient();
    if (Object.keys(validationErrors).length > 0 || !validPhone) {
      setErrors(validationErrors);
      trackAnalyticsEvent('form_error', { type: 'client_validation' });
      return;
    }

    setErrors({});
    setSubmitting(true);
    trackAnalyticsEvent('form_submit', { source: sourceFormId, course: selectedCourseSlug });

    try {
      const attribution = captureInitialAttribution();

      const response = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          course_slug: selectedCourseSlug,
          phone: validPhone,
          email: email.trim().toLowerCase(),
          language: lang,
          consent_privacy: consentPrivacy,
          subscribe_marketing: subscribeMarketing,
          ...(message.trim() ? { message: message.trim() } : {}),
          ...(preferredContactTime ? { preferred_contact_time: preferredContactTime } : {}),
          website_url: honeypot,
          form_opened_at: formOpenedAtRef.current,
          turnstile_token: turnstileToken,
          source_form_id: sourceFormId,
          ...attribution,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        code?: string;
        fields?: Record<string, string>;
      };

      if (!response.ok) {
        if (turnstileWidgetIdRef.current) {
          const w = window as unknown as { turnstile?: { reset: (widgetId: string) => void } };
          if (w.turnstile) {
            try {
              w.turnstile.reset(turnstileWidgetIdRef.current);
            } catch {}
          }
        }
        setTurnstileToken('');

        if (response.status === 429) {
          setSubmitError(t.enrollment.errors.rateLimit);
        } else if (payload.fields) {
          const mapped: Record<string, string> = {};
          if (payload.fields.name) mapped.name = t.enrollment.errors.name;
          if (payload.fields.course_slug) mapped.course_slug = t.enrollment.errors.course;
          if (payload.fields.phone) mapped.phone = t.enrollment.errors.phone;
          if (payload.fields.email) mapped.email = t.enrollment.errors.email;
          if (payload.fields.consent_privacy) mapped.consent_privacy = t.enrollment.errors.consent;
          setErrors(mapped);
        } else {
          setSubmitError(t.enrollment.errors.generic);
        }
        trackAnalyticsEvent('form_error', { type: payload.code || 'server_error' });
        return;
      }

      setSubmittedSuccess(true);
      if (turnstileWidgetIdRef.current) {
        const w = window as unknown as { turnstile?: { reset: (widgetId: string) => void } };
        if (w.turnstile) {
          try {
            w.turnstile.reset(turnstileWidgetIdRef.current);
          } catch {}
        }
      }
      setTurnstileToken('');
      trackAnalyticsEvent('form_success', { source: sourceFormId, course: selectedCourseSlug });
      trackLeadConversion({ source: sourceFormId, course: selectedCourseSlug });
    } catch {
      setSubmitError(t.enrollment.errors.generic);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setName('');
    onSelectCourseSlug('');
    setPhoneInput('');
    setEmail('');
    setMessage('');
    setPreferredContactTime('');
    setConsentPrivacy(false);
    setSubscribeMarketing(false);
    setErrors({});
    setSubmitError('');
    setSubmittedSuccess(false);
    if (turnstileWidgetIdRef.current) {
      const w = window as unknown as { turnstile?: { reset: (widgetId: string) => void } };
      if (w.turnstile) {
        try {
          w.turnstile.reset(turnstileWidgetIdRef.current);
        } catch {}
      }
    }
    setTurnstileToken('');
    formOpenedAtRef.current = Date.now();
  };

  if (submittedSuccess) {
    return (
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="py-10 text-center"
        role="status"
        aria-live="polite"
      >
        <div className="relative mx-auto w-16 h-16 mb-5 flex items-center justify-center">
          {!reduceMotion && (
            <motion.span
              initial={{ scale: 0.5, opacity: 0.9 }}
              animate={{ scale: 1.7, opacity: 0 }}
              transition={{ duration: 0.7 }}
              className="absolute inset-0 rounded-full border-2 border-[#22C55E]"
              aria-hidden="true"
            />
          )}
          <span className="w-14 h-14 rounded-full bg-[#16A34A] text-white flex items-center justify-center">
            <Check className="w-7 h-7" aria-hidden="true" />
          </span>
        </div>
        <h3 className="text-2xl font-bold text-[#FAFAFA] mb-2">
          {t.enrollment.successTitle}
        </h3>
        <p className="text-sm sm:text-base text-[#B0B0B5] max-w-md mx-auto mb-6">
          {t.enrollment.successBody}
        </p>
        <button
          type="button"
          onClick={resetForm}
          className="px-5 py-2.5 text-sm font-medium text-[#FAFAFA] bg-[#252528] border border-[#303036] hover:bg-[#313135] rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232]"
        >
          {t.enrollment.resetBtn}
        </button>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-label={t.enrollment.formTitle}>
      <h3 className="text-xl font-bold text-[#FAFAFA] mb-6">
        {t.enrollment.formTitle}
      </h3>

      {isPreviewMode && (
        <div
          role="region"
          aria-label="Closed test preview warning"
          className="mb-6 p-4 rounded-lg bg-amber-950/40 border border-amber-600/60 text-amber-200 text-xs sm:text-sm leading-relaxed"
        >
          <p className="font-bold mb-1">
            {lang === 'ru'
              ? 'ЗАКРЫТОЕ ТЕСТОВОЕ ПРЕВЬЮ: Используйте только вымышленные данные.'
              : lang === 'en'
                ? 'CLOSED TEST PREVIEW: Use fictional values only. Never enter real contact details.'
                : 'PREVIU ÎNCHIS DE TEST: Utilizați doar valori fictive. Nu introduceți date reale de contact.'}
          </p>
          <p className="text-amber-300/90 text-[11px]">
            {lang === 'ru'
              ? 'Данные сохраняются только в изолированной тестовой БД. Никаких внешних уведомлений.'
              : lang === 'en'
                ? 'Submissions persist solely to an isolated test database. No outward lead notifications.'
                : 'Datele se înregistrează doar într-o bază de date izolată de test. Fără notificări externe.'}
          </p>
        </div>
      )}

      {/* Anti-spam honeypot field */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor={`${idPrefix}-website-url`}>Website</label>
        <input
          id={`${idPrefix}-website-url`}
          name="website_url"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="space-y-4">
        {/* Name (mandatory) */}
        <div>
          <label
            htmlFor={`${idPrefix}-name`}
            className="block text-sm font-medium text-[#FAFAFA] mb-1.5"
          >
            {t.enrollment.nameLabel} <span className="text-[#F87171]">*</span>
          </label>
          <input
            ref={nameInputRef}
            id={`${idPrefix}-name`}
            name="name"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
            }}
            placeholder={t.enrollment.namePlaceholder}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${idPrefix}-name-error` : undefined}
            className={`w-full px-3.5 py-2.5 text-sm bg-[#0A0A0A] border rounded-lg text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#E43232] ${
              errors.name ? 'border-[#F87171]' : 'border-[#303036]'
            }`}
          />
          {errors.name && (
            <p id={`${idPrefix}-name-error`} className="mt-1.5 text-xs font-medium text-[#F87171]">
              {errors.name}
            </p>
          )}
        </div>

        {/* Course Selector (mandatory) */}
        <div>
          <label
            htmlFor={`${idPrefix}-course`}
            className="block text-sm font-medium text-[#FAFAFA] mb-1.5"
          >
            {t.enrollment.courseLabel} <span className="text-[#F87171]">*</span>
          </label>
          <div className="relative">
            <select
              id={`${idPrefix}-course`}
              name="course_slug"
              required
              value={selectedCourseSlug}
              onChange={(e) => {
                onSelectCourseSlug(e.target.value);
                if (errors.course_slug) setErrors((prev) => ({ ...prev, course_slug: '' }));
              }}
              aria-invalid={Boolean(errors.course_slug)}
              aria-describedby={errors.course_slug ? `${idPrefix}-course-error` : undefined}
              className={`w-full appearance-none pl-3.5 pr-10 py-2.5 text-sm bg-[#0A0A0A] border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E43232] ${
                selectedCourseSlug ? 'text-[#FAFAFA]' : 'text-[#71717A]'
              } ${errors.course_slug ? 'border-[#F87171]' : 'border-[#303036]'}`}
            >
              <option value="">{t.enrollment.coursePlaceholder}</option>
              {courses.map((course) => (
                <option key={course.slug} value={course.slug} className="bg-[#131316] text-[#FAFAFA]">
                  {pickLocalized(course, 'name', lang)}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-[#B0B0B5] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          </div>
          {errors.course_slug && (
            <p id={`${idPrefix}-course-error`} className="mt-1.5 text-xs font-medium text-[#F87171]">
              {errors.course_slug}
            </p>
          )}
        </div>

        {/* International Phone (all countries, default MD +373) */}
        <div>
          <label
            htmlFor={`${idPrefix}-phone`}
            className="block text-sm font-medium text-[#FAFAFA] mb-1.5"
          >
            {t.enrollment.phoneLabel} <span className="text-[#F87171]">*</span>
          </label>
          <InternationalPhoneField
            id={`${idPrefix}-phone`}
            lang={lang}
            value={phoneInput}
            countryIso2={countryIso2}
            onChange={(nextVal, nextCountry) => {
              setPhoneInput(nextVal);
              setCountryIso2(nextCountry.iso2);
              setDialCode(nextCountry.dialCode);
              if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
            }}
            placeholder={t.enrollment.phonePlaceholder}
            hasError={Boolean(errors.phone)}
            errorId={`${idPrefix}-phone-error`}
          />
          {errors.phone && (
            <p id={`${idPrefix}-phone-error`} className="mt-1.5 text-xs font-medium text-[#F87171]">
              {errors.phone}
            </p>
          )}
        </div>

        {/* Email (mandatory) */}
        <div>
          <label
            htmlFor={`${idPrefix}-email`}
            className="block text-sm font-medium text-[#FAFAFA] mb-1.5"
          >
            {t.enrollment.emailLabel} <span className="text-[#F87171]">*</span>
          </label>
          <input
            id={`${idPrefix}-email`}
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
            }}
            placeholder={t.enrollment.emailPlaceholder}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${idPrefix}-email-error` : undefined}
            className={`w-full px-3.5 py-2.5 text-sm bg-[#0A0A0A] border rounded-lg text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#E43232] ${
              errors.email ? 'border-[#F87171]' : 'border-[#303036]'
            }`}
          />
          {errors.email && (
            <p id={`${idPrefix}-email-error`} className="mt-1.5 text-xs font-medium text-[#F87171]">
              {errors.email}
            </p>
          )}
        </div>

        {/* Message (optional) */}
        <div>
          <label
            htmlFor={`${idPrefix}-message`}
            className="block text-sm font-medium text-[#FAFAFA] mb-1.5"
          >
            {t.enrollment.messageLabel}
          </label>
          <textarea
            id={`${idPrefix}-message`}
            name="message"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t.enrollment.messagePlaceholder}
            className="w-full px-3.5 py-2.5 text-sm bg-[#0A0A0A] border border-[#303036] rounded-lg text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#E43232] resize-y"
          />
        </div>

        {/* Preferred contact time (optional) */}
        <div>
          <label
            htmlFor={`${idPrefix}-contact-time`}
            className="block text-sm font-medium text-[#FAFAFA] mb-1.5"
          >
            {t.enrollment.contactTimeLabel}
          </label>
          <div className="relative">
            <select
              id={`${idPrefix}-contact-time`}
              name="preferred_contact_time"
              value={preferredContactTime}
              onChange={(e) => setPreferredContactTime(e.target.value)}
              className={`w-full appearance-none pl-3.5 pr-10 py-2.5 text-sm bg-[#0A0A0A] border border-[#303036] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E43232] ${
                preferredContactTime ? 'text-[#FAFAFA]' : 'text-[#71717A]'
              }`}
            >
              <option value="">{t.enrollment.contactTimePlaceholder}</option>
              {t.enrollment.contactTimeOptions.map((option) => (
                <option key={option} value={option} className="bg-[#131316] text-[#FAFAFA]">
                  {option}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-[#B0B0B5] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Required Privacy Policy Consent */}
        <div className="pt-1">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              id={`${idPrefix}-consent-privacy`}
              name="consent_privacy"
              type="checkbox"
              required
              checked={consentPrivacy}
              onChange={(e) => {
                setConsentPrivacy(e.target.checked);
                if (errors.consent_privacy) {
                  setErrors((prev) => ({ ...prev, consent_privacy: '' }));
                }
              }}
              aria-invalid={Boolean(errors.consent_privacy)}
              aria-describedby={errors.consent_privacy ? `${idPrefix}-consent-error` : undefined}
              className="mt-0.5 w-4 h-4 rounded border-[#303036] accent-[#E43232] shrink-0"
            />
            <span className="text-xs sm:text-sm text-[#B0B0B5] leading-snug">
              {t.enrollment.consentPrefix}{' '}
              {isPreviewMode ? (
                <span className="text-[#FAFAFA] font-medium">
                  {lang === 'ru'
                    ? 'условия закрытого тестирования (синтетические данные)'
                    : lang === 'en'
                      ? 'closed test preview terms (synthetic values required)'
                      : 'termenii previului de test închis (necesită date sintetice)'}
                </span>
              ) : (
                <a
                  href={`/${lang}/legal/privacy-policy`}
                  onClick={(e) => {
                    e.preventDefault();
                    onBeforeNavigate?.();
                    onNavigate(`/${lang}/legal/privacy-policy`);
                  }}
                  className="text-[#FAFAFA] underline underline-offset-2 hover:text-[#F87171]"
                >
                  {t.enrollment.consentLinkText}
                </a>
              )}
              . <span className="text-[#F87171]">*</span>
            </span>
          </label>
          {errors.consent_privacy && (
            <p id={`${idPrefix}-consent-error`} className="mt-1.5 text-xs font-medium text-[#F87171]">
              {errors.consent_privacy}
            </p>
          )}
        </div>

        {/* Separate optional marketing checkbox (double opt-in) - hidden in preview */}
        {!isPreviewMode && (
          <div>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                id={`${idPrefix}-subscribe-marketing`}
                name="subscribe_marketing"
                type="checkbox"
                checked={subscribeMarketing}
                onChange={(e) => setSubscribeMarketing(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[#303036] accent-[#E43232] shrink-0"
              />
              <span className="text-xs sm:text-sm text-[#B0B0B5] leading-snug">
                {t.enrollment.marketingLabel}
              </span>
            </label>
          </div>
        )}

        {turnstileSiteKey && <div ref={turnstileRef} className="pt-1" />}

        {submitError && (
          <div
            role="alert"
            className="p-3 text-xs sm:text-sm font-medium text-[#FCA5A5] bg-red-950/60 border border-red-800/70 rounded-lg"
          >
            {submitError}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 px-6 text-base font-semibold text-[#0A0A0A] bg-[#E43232] hover:bg-[#F04444] disabled:opacity-60 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAFA]"
        >
          {submitting ? t.enrollment.submittingBtn : t.enrollment.submitBtn}
        </button>

        <p className="text-xs text-center text-[#9CA3AF]">
          {t.enrollment.trustNote}
        </p>
      </div>
    </form>
  );
}

export function EnrollmentModal({
  isOpen,
  onClose,
  lang,
  courses,
  selectedCourseSlug,
  onSelectCourseSlug,
  sourceFormId = 'modal_form',
  onNavigate,
}: EnrollmentModalProps) {
  const t = useUiDictionary(lang);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleEsc);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.enrollment.formTitle}
        className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto bg-[#131316] border border-[#242429] rounded-xl p-5 sm:p-8 shadow-2xl my-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.nav.closeMenu}
          className="absolute right-4 top-4 w-9 h-9 rounded-lg border border-[#303036] bg-[#252528] text-[#B0B0B5] hover:text-[#FAFAFA] hover:bg-[#313135] inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E43232]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <EnrollmentForm
          lang={lang}
          courses={courses}
          selectedCourseSlug={selectedCourseSlug}
          onSelectCourseSlug={onSelectCourseSlug}
          sourceFormId={sourceFormId}
          onNavigate={onNavigate}
          onBeforeNavigate={onClose}
          idPrefix="modal-lead"
          autoFocusName
        />
      </div>
    </div>
  );
}

export function EnrollmentSection({
  lang,
  courses,
  selectedCourseSlug,
  onSelectCourseSlug,
  sourceFormId = 'landing_main_form',
  onNavigate,
}: EnrollmentSectionProps) {
  const t = useUiDictionary(lang);
  const reduceMotion = useReducedMotion();
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);

  return (
    <section id="enrollment" className="scroll-mt-20 py-14 sm:py-24 bg-[#131316]/60 border-b border-[#242429]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left sticky column: Title, Studio reel preview, & alumni social proof */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-6 min-w-0">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F87171] mb-2">
                {t.enrollment.kicker}
              </p>
              <h2
                className="text-2xl sm:text-4xl font-bold tracking-tight text-[#FAFAFA] mb-3 break-words"
                style={{ textWrap: 'balance' }}
              >
                {t.enrollment.title}
              </h2>
              <p className="text-sm sm:text-lg text-[#B0B0B5] leading-relaxed break-words">
                {t.enrollment.subtitle}
              </p>
            </div>

            <div className="glass-card rounded-xl p-5 space-y-5">
              <div className="relative aspect-[16/9] rounded-lg overflow-hidden bg-[#0A0A0A] border border-[#242429]">
                <img
                  src="/src/assets/images/course_video_production_1796423037242.jpg"
                  alt={t.enrollment.videoTitle}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover transition-transform duration-700 ${
                    isPlayingPreview && !reduceMotion ? 'scale-105' : 'scale-100'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                {isPlayingPreview && (
                  <div
                    aria-live="polite"
                    className="absolute inset-x-4 top-4 flex items-center justify-between bg-black/80 border border-white/10 text-[#FAFAFA] px-3.5 py-2 rounded-md text-xs font-medium"
                  >
                    <span>{t.enrollment.videoPlaying}</span>
                    <span className="flex items-end gap-1 h-3" aria-hidden="true">
                      <span className="w-0.5 bg-[#E43232] h-2 animate-pulse" />
                      <span className="w-0.5 bg-[#E43232] h-3 animate-pulse" />
                      <span className="w-0.5 bg-[#E43232] h-1.5 animate-pulse" />
                    </span>
                  </div>
                )}

                <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-4">
                  <div className="text-[#FAFAFA]">
                    <div className="text-xs text-[#D4D4D8] mb-0.5">{t.enrollment.videoBadge}</div>
                    <div className="text-sm sm:text-base font-semibold">{t.enrollment.videoTitle}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPlayingPreview((prev) => !prev)}
                    aria-label={isPlayingPreview ? 'Pause studio preview' : 'Play studio preview'}
                    className="w-11 h-11 rounded-full bg-[#E43232] text-[#0A0A0A] hover:bg-[#F04444] flex items-center justify-center shrink-0 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAFA]"
                  >
                    {isPlayingPreview ? (
                      <Pause className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <Play className="w-5 h-5 ml-0.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xl font-bold text-[#FAFAFA] tabular-nums">
                    {t.enrollment.studentsCount}
                  </div>
                  <p className="text-xs sm:text-sm text-[#B0B0B5] mt-0.5">
                    {t.enrollment.studentsLabel}
                  </p>
                </div>

                <div
                  className="relative h-11 w-[166px] shrink-0"
                  role="img"
                  aria-label="AI-generated placeholder — not real students"
                >
                  {PLACEHOLDER_SILHOUETTES.map((p) => (
                    <svg
                      key={p.id}
                      width="38"
                      height="38"
                      viewBox="0 0 40 40"
                      style={{ top: p.top, left: p.left }}
                      className="absolute rounded-full border-2 border-[#0A0A0A] shadow-sm"
                      aria-hidden="true"
                    >
                      <circle cx="20" cy="20" r="20" fill={p.bg} />
                      <circle cx="20" cy="14" r="5" fill="#FAFAFA" opacity="0.88" />
                      <path
                        d="M9 33c1.8-5.5 6-8.5 11-8.5s9.2 3 11 8.5"
                        fill="#FAFAFA"
                        opacity="0.88"
                      />
                    </svg>
                  ))}
                </div>
              </div>
              <p className="text-xs text-[#9CA3AF]">
                {t.enrollment.aiAvatarDisclaimer}
              </p>
            </div>
          </div>

          {/* Right column: Anchor #form directly on the form card itself */}
          <div id="form" className="scroll-mt-2 lg:col-span-6 w-full glass-card rounded-xl p-6 sm:p-8 shadow-2xl">
            <EnrollmentForm
              lang={lang}
              courses={courses}
              selectedCourseSlug={selectedCourseSlug}
              onSelectCourseSlug={onSelectCourseSlug}
              sourceFormId={sourceFormId}
              onNavigate={onNavigate}
              idPrefix="lead"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

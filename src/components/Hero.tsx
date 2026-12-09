import React, { useEffect, useRef } from 'react';
import { ArrowDown, ArrowRight, Brain, Cpu, Monitor, Star } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { getHomePath } from '../lib/i18n';
import { useUiDictionary } from '../lib/siteContentContext';
import { trackAnalyticsEvent } from '../lib/tracking';
import type { Lang } from '../types';
import { BrandSquareSvg } from './BrandMark';

interface HeroProps {
  lang: Lang;
  contentOverrides?: Record<string, string>;
  onScrollToSection: (sectionId: string) => void;
}

export function Hero({ lang, contentOverrides, onScrollToSection }: HeroProps) {
  const t = useUiDictionary(lang);
  const homeHref = getHomePath(lang);
  const heroTitle = contentOverrides?.[`hero_title_${lang}`]?.trim() || t.hero.title;
  const heroSubtitle = contentOverrides?.[`hero_subtitle_${lang}`]?.trim() || t.hero.subtitle;
  const ctaPrimary = contentOverrides?.[`cta_primary_${lang}`]?.trim() || t.hero.cta;
  const ctaSecondary = contentOverrides?.[`cta_secondary_${lang}`]?.trim() || t.hero.secondaryCta;
  const reduceMotion = useReducedMotion();
  const logoTiltRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ nx: 0, ny: 0 });
  const currentRef = useRef({ nx: 0, ny: 0 });

  useEffect(() => {
    if (reduceMotion) return;
    const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (!hasFinePointer) return;
    let rafId = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const el = logoTiltRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const radiusX = Math.max(window.innerWidth * 0.38, 220);
      const radiusY = Math.max(window.innerHeight * 0.38, 220);
      const nx = Math.max(-1, Math.min(1, (e.clientX - centerX) / radiusX));
      const ny = Math.max(-1, Math.min(1, (e.clientY - centerY) / radiusY));
      targetRef.current = { nx, ny };
    };

    const handlePointerLeave = () => {
      targetRef.current = { nx: 0, ny: 0 };
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);

    const tick = () => {
      const cur = currentRef.current;
      const tgt = targetRef.current;
      cur.nx += (tgt.nx - cur.nx) * 0.14;
      cur.ny += (tgt.ny - cur.ny) * 0.14;

      if (logoTiltRef.current) {
        const rotateX = (-cur.ny * 22).toFixed(2);
        const rotateY = (cur.nx * 22).toFixed(2);
        const shiftX = (cur.nx * 14).toFixed(2);
        const shiftY = (cur.ny * 14).toFixed(2);
        logoTiltRef.current.style.transform = `perspective(620px) translate3d(${shiftX}px, ${shiftY}px, 0) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, [reduceMotion]);

  return (
    <section
      id="hero"
      className="relative min-h-[82vh] flex items-center justify-center overflow-hidden hero-bg border-b border-[#242429]"
    >
      <img
        src="/src/assets/images/hero_media_studio_1796423036779.jpg"
        alt={t.hero.studioCaption}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-20"
      />
      <div aria-hidden="true" className="absolute inset-0 hero-gradients" />
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="hero-orb-red" />
        <div className="hero-orb-blue" />
        <div className="hero-orb-violet" />
      </div>
      <div aria-hidden="true" className="absolute inset-0 hero-dots" />
      <div aria-hidden="true" className="absolute inset-0 hero-vignette" />

      <div className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-6 sm:space-y-7 flex flex-col items-center w-full"
        >
          {/* Animated white-only icon sequence -> animated 2B Logo tracking mouse cursor */}
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center">
            {!reduceMotion && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none" aria-hidden="true">
                <Brain className="absolute w-11 h-11 text-white animate-seq-1" />
                <Cpu className="absolute w-11 h-11 text-white animate-seq-2" />
                <Monitor className="absolute w-11 h-11 text-white animate-seq-3" />
                <Star className="absolute w-11 h-11 text-white animate-seq-4" />
              </div>
            )}

            <div className={reduceMotion ? '' : 'animate-hero-logo-enter'}>
              <div
                ref={logoTiltRef}
                data-testid="hero-tracking-logo"
                className="relative flex items-center justify-center will-change-transform"
                aria-label="2B Media School"
              >
                <div
                  aria-hidden="true"
                  className="absolute -inset-3 rounded-3xl bg-radial from-[#E43232]/25 via-transparent to-transparent blur-xl pointer-events-none"
                />
                <BrandSquareSvg size={96} />
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-[#F87171] max-w-full break-words">
            {t.hero.kicker}
          </p>

          <h1
            className="font-extrabold tracking-tight text-[#FAFAFA] max-w-full break-words"
            style={{
              fontSize: 'clamp(1.65rem, 4.7vw, 4.25rem)',
              lineHeight: 1.1,
              textWrap: 'balance',
            }}
          >
            {heroTitle}
          </h1>

          <p className="text-sm sm:text-lg md:text-xl text-[#D4D4D8] max-w-2xl mx-auto leading-relaxed break-words">
            {heroSubtitle}
          </p>

          <div className="pt-2 flex flex-col sm:flex-row w-full sm:w-auto items-stretch sm:items-center justify-center gap-3 sm:gap-4">
            <a
              href={`${homeHref}#form`}
              onClick={(e) => {
                e.preventDefault();
                trackAnalyticsEvent('click_cta', { location: 'hero' });
                onScrollToSection('form');
              }}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 text-base font-semibold text-[#0A0A0A] bg-[#E43232] hover:bg-[#F04444] rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAFA]"
            >
              <span>{ctaPrimary}</span>
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href={`${homeHref}#courses`}
              onClick={(e) => {
                e.preventDefault();
                onScrollToSection('courses');
              }}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base font-medium text-[#FAFAFA] glass-card hover:bg-[#252528] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAFA]"
            >
              <span>{ctaSecondary}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

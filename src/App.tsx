import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { DEFAULT_SOCIAL_LINKS } from './components/BrandMark';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { CoursesSection } from './components/CoursesSection';
import { EnrollmentModal, EnrollmentSection } from './components/EnrollmentSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { MobileCtaBar } from './components/MobileCtaBar';
import { NewsSection } from './components/NewsSection';
import { CourseDetailPage, LegalPage, NewsDetailPage, NewsListPage } from './components/SubPages';
import { TeachersSection } from './components/TeachersSection';
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
import { DEFAULT_LANG, getHomePath, pickLocalized, SUPPORTED_LANGS } from './lib/i18n';
import { ALL_LEGAL_SLUGS } from './lib/legalDocs';
import {
  buildEffectiveDictionary,
  buildEffectiveLegalDoc,
  SiteContentProvider,
} from './lib/siteContentContext';
import {
  applyConsentModeV2,
  captureInitialAttribution,
  readStoredConsent,
} from './lib/tracking';
import type {
  Course,
  FaqItem,
  Lang,
  LegalDocSlug,
  NewsArticle,
  SeoSettings,
  SiteContentPayload,
  SocialLinkItem,
} from './types';

type ParsedRoute =
  | { kind: 'admin' }
  | { kind: 'home'; lang: Lang }
  | { kind: 'course'; lang: Lang; slug: string }
  | { kind: 'news_list'; lang: Lang }
  | { kind: 'news'; lang: Lang; slug: string }
  | { kind: 'legal'; lang: Lang; slug: LegalDocSlug }
  | { kind: 'not_found'; lang: Lang };

function parseRoute(pathname: string): ParsedRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const isPreviewMode = import.meta.env.VITE_PUBLIC_PREVIEW_MODE === 'true';

  if (clean === '/admin' || clean.startsWith('/admin/')) {
    if (isPreviewMode) {
      const parts = clean.split('/').filter(Boolean);
      const maybeLang = parts[1] as Lang | undefined;
      const lang: Lang = maybeLang && SUPPORTED_LANGS.includes(maybeLang) ? maybeLang : DEFAULT_LANG;
      return { kind: 'home', lang };
    }
    return { kind: 'admin' };
  }

  const parts = clean.split('/').filter(Boolean);
  const maybeLang = parts[0] as Lang | undefined;
  const lang: Lang = maybeLang && SUPPORTED_LANGS.includes(maybeLang) ? maybeLang : DEFAULT_LANG;

  if (parts.length === 0 || (parts.length === 1 && SUPPORTED_LANGS.includes(parts[0] as Lang))) {
    return { kind: 'home', lang };
  }

  if (parts.length === 2 && SUPPORTED_LANGS.includes(parts[0] as Lang) && parts[1] === 'news') {
    return { kind: 'news_list', lang };
  }

  if (parts.length === 3 && SUPPORTED_LANGS.includes(parts[0] as Lang)) {
    const [, section, slug] = parts;
    if (section === 'courses') return { kind: 'course', lang, slug };
    if (section === 'news') return { kind: 'news', lang, slug };
    if (section === 'legal' && ALL_LEGAL_SLUGS.includes(slug as LegalDocSlug)) {
      if (isPreviewMode) {
        return { kind: 'home', lang };
      }
      return { kind: 'legal', lang, slug: slug as LegalDocSlug };
    }
  }

  return { kind: 'not_found', lang };
}

function upsertHeadLink(rel: string, attrs: Record<string, string>) {
  const selector = `link[rel="${rel}"]${attrs.hreflang ? `[hreflang="${attrs.hreflang}"]` : ''}`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
}

function upsertMeta(attrName: 'name' | 'property', attrVal: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrVal}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.content = content;
}

function removeMeta(attrName: 'name' | 'property', attrVal: string) {
  const el = document.head.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrVal}"]`);
  if (el) el.remove();
}

function toAbsoluteUrl(origin: string, rawPathOrUrl: string): string {
  const trimmed = rawPathOrUrl.trim();
  if (!trimmed) return `${origin}/og-image.png`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${origin}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

// JSON.stringify does not escape <, >, &, U+2028 or U+2029. Any of these in
// admin-authored content can terminate the inline JSON-LD script element and
// inject markup. Re-encode them as \uXXXX escapes (valid inside JSON strings).
function escapeJsonLd(json: string): string {
  return json
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const [courses, setCourses] = useState<Course[]>([]);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [socials, setSocials] = useState<SocialLinkItem[]>(DEFAULT_SOCIAL_LINKS);
  const [siteContentPayload, setSiteContentPayload] = useState<SiteContentPayload>({
    content: {},
    dictionary: {},
    legal: {},
    contacts: {
      phone: '+373 60 000 202',
      email: 'admissions@2bmediaschool.md',
      brandSubline: 'Create The Next',
    },
  });
  const [seoSettings, setSeoSettings] = useState<Partial<SeoSettings>>({});
  const [activeSection, setActiveSection] = useState<string>('');
  const [dataLoaded, setDataLoaded] = useState(false);
  const [selectedCourseSlug, setSelectedCourseSlug] = useState('');
  const [formSourceId, setFormSourceId] = useState('landing_main_form');
  const [enrollmentModalOpen, setEnrollmentModalOpen] = useState(false);
  const [showCookieBanner, setShowCookieBanner] = useState<boolean>(() => !readStoredConsent());
  const isPreviewMode = import.meta.env.VITE_PUBLIC_PREVIEW_MODE === 'true';

  // Capture attribution & stored consent on initial load; keep "/" directly in RO without redirecting to "/ro"
  useEffect(() => {
    captureInitialAttribution();
    const existingConsent = readStoredConsent();
    if (existingConsent) {
      applyConsentModeV2(existingConsent);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setEnrollmentModalOpen(false);
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const loadPublicData = useCallback(() => {
    Promise.all([
      fetch('/api/public/courses').then((r) => r.json()),
      fetch('/api/public/news').then((r) => r.json()),
      fetch('/api/public/faqs').then((r) => r.json()),
      fetch('/api/public/socials').then((r) => r.json()),
      fetch('/api/public/content')
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
      fetch('/api/public/seo')
        .then((r) => (r.ok ? r.json() : { seo: {} }))
        .catch(() => ({ seo: {} })),
    ])
      .then(([cRes, nRes, fRes, sRes, cntRes, seoRes]) => {
        setCourses((cRes as { courses: Course[] }).courses || []);
        setNews((nRes as { news: NewsArticle[] }).news || []);
        setFaqs((fRes as { faqs: FaqItem[] }).faqs || []);
        if (Array.isArray((sRes as { socials?: SocialLinkItem[] }).socials)) {
          setSocials((sRes as { socials: SocialLinkItem[] }).socials);
        }
        if (cntRes && typeof cntRes === 'object') {
          const parsed = cntRes as Partial<SiteContentPayload>;
          setSiteContentPayload({
            content: parsed.content || {},
            dictionary: parsed.dictionary || {},
            legal: parsed.legal || {},
            contacts: {
              phone: parsed.contacts?.phone || '+373 60 000 202',
              email: parsed.contacts?.email || 'admissions@2bmediaschool.md',
              brandSubline: parsed.contacts?.brandSubline || 'Create The Next',
            },
          });
        }
        if (seoRes && typeof (seoRes as { seo?: Partial<SeoSettings> }).seo === 'object') {
          setSeoSettings((seoRes as { seo: Partial<SeoSettings> }).seo || {});
        }
      })
      .catch(() => {})
      .finally(() => setDataLoaded(true));
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  const route = useMemo(() => parseRoute(pathname), [pathname]);

  useEffect(() => {
    if (route.kind !== 'home') {
      setActiveSection('');
      return;
    }

    const sectionIds = ['about', 'courses', 'teachers', 'news', 'form', 'faq', 'contacts'];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0 && visible[0].target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-20% 0px -55% 0px', threshold: [0.05, 0.25, 0.5] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [route.kind, dataLoaded]);

  const scrollToElementId = useCallback((elementId: string, behavior: ScrollBehavior) => {
    const el = document.getElementById(elementId);
    if (!el) return false;
    el.scrollIntoView({ behavior, block: 'start' });
    return true;
  }, []);

  const navigate = useCallback(
    (nextPath: string) => {
      setEnrollmentModalOpen(false);
      const [pathOnly, hashPart] = nextPath.split('#');
      const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const behavior: ScrollBehavior = isReduced ? 'auto' : 'smooth';

      if (pathOnly !== window.location.pathname) {
        window.history.pushState(null, '', nextPath);
        setPathname(pathOnly);
      } else if (hashPart) {
        window.history.replaceState(null, '', nextPath);
      }

      if (hashPart) {
        window.requestAnimationFrame(() => {
          window.setTimeout(() => {
            if (!scrollToElementId(hashPart, behavior)) {
              window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
            }
          }, 80);
        });
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        });
      }
    },
    [scrollToElementId]
  );

  const switchLang = useCallback(
    (nextLang: Lang) => {
      if (route.kind === 'admin') return;
      const cleanPath = pathname.replace(/\/+$/, '') || '/';
      const parts = cleanPath.split('/').filter(Boolean);
      const rest = SUPPORTED_LANGS.includes(parts[0] as Lang) ? parts.slice(1) : parts;
      const basePath = rest.length > 0 ? `/${nextLang}/${rest.join('/')}` : getHomePath(nextLang);
      const nextPath = `${basePath}${window.location.search}`;

      window.history.pushState(null, '', nextPath);
      setPathname(basePath);
      setActiveSection('');
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      });
    },
    [pathname, route.kind]
  );

  const scrollToSection = useCallback(
    (sectionId: string) => {
      if (sectionId === 'form' && route.kind !== 'home' && route.kind !== 'admin') {
        setFormSourceId('header_modal_form');
        setEnrollmentModalOpen(true);
        return;
      }

      const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const behavior: ScrollBehavior = isReduced ? 'auto' : 'smooth';

      if (route.kind === 'home') {
        const currentHome =
          pathname.replace(/\/+$/, '') === `/${DEFAULT_LANG}` ? `/${DEFAULT_LANG}` : getHomePath(route.lang);
        const targetUrl = `${currentHome}${window.location.search}#${sectionId}`;
        window.history.replaceState(null, '', targetUrl);
        setActiveSection(sectionId);
        scrollToElementId(sectionId, behavior);
        return;
      }
      if (route.kind !== 'admin') {
        navigate(`${getHomePath(route.lang)}#${sectionId}`);
      }
    },
    [navigate, pathname, route, scrollToElementId]
  );

  const canonicalOrigin = useMemo(() => {
    const raw = seoSettings.seo_canonical_base?.trim();
    if (raw) {
      try {
        const parsed = new URL(raw);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          return parsed.origin;
        }
      } catch {
        // fallback to runtime origin
      }
    }
    return window.location.origin;
  }, [seoSettings.seo_canonical_base]);

  // Dynamic SEO Meta, Canonical, Hreflang, Robots, and JSON-LD Schema.org
  const jsonLdPayload = useMemo(() => {
    if (route.kind === 'admin' || route.kind === 'not_found') return null;
    const lang = route.lang;
    const origin = canonicalOrigin;
    const siteName = seoSettings.seo_site_name?.trim() || '2B Media School';

    const organization = {
      '@context': 'https://schema.org',
      '@type': 'EducationalOrganization',
      name: siteName,
      legalName: 'Rubinden Group SRL',
      url: `${origin}${getHomePath(lang)}`,
      logo: `${origin}/favicon.svg`,
      sameAs: socials.map((s) => s.url).filter(Boolean),
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'str. București 68',
        addressLocality: 'Chisinau',
        addressCountry: 'MD',
      },
    };

    const schemas: unknown[] = [organization];

    const dict = buildEffectiveDictionary(lang, siteContentPayload);
    const homeLabel = lang === 'ru' ? 'Главная' : lang === 'en' ? 'Home' : 'Acasă';
    const coursesLabel = lang === 'ru' ? 'Курсы' : lang === 'en' ? 'Courses' : 'Cursuri';
    const newsLabel = dict.news.allTitle;
    const homeUrl = `${origin}${getHomePath(lang)}`;

    if (route.kind === 'home' && faqs.length > 0) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: pickLocalized(f, 'question', lang),
          acceptedAnswer: {
            '@type': 'Answer',
            text: pickLocalized(f, 'answer', lang),
          },
        })),
      });
    } else if (route.kind === 'course') {
      const c = courses.find((item) => item.slug === route.slug);
      if (c) {
        const courseUrl = `${origin}/${lang}/courses/${c.slug}`;
        schemas.push({
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: pickLocalized(c, 'name', lang),
          description: pickLocalized(c, 'brief', lang),
          url: courseUrl,
          provider: { '@type': 'Organization', name: `${siteName} · Rubinden Group SRL` },
          inLanguage: lang === 'en' ? 'en' : lang === 'ru' ? 'ru' : 'ro',
          ...(c.image_url ? { image: toAbsoluteUrl(origin, c.image_url) } : {}),
        });
        schemas.push({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: homeLabel, item: homeUrl },
            { '@type': 'ListItem', position: 2, name: coursesLabel, item: `${homeUrl}#courses` },
            { '@type': 'ListItem', position: 3, name: pickLocalized(c, 'name', lang), item: courseUrl },
          ],
        });
      }
    } else if (route.kind === 'news') {
      const a = news.find((item) => item.slug === route.slug);
      if (a) {
        const articleUrl = `${origin}/${lang}/news/${a.slug}`;
        schemas.push({
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: pickLocalized(a, 'title', lang),
          description: pickLocalized(a, 'brief', lang),
          url: articleUrl,
          mainEntityOfPage: articleUrl,
          datePublished: a.published_at,
          dateModified: a.updated_at || a.published_at,
          ...(a.cover_url ? { image: toAbsoluteUrl(origin, a.cover_url) } : {}),
          publisher: { '@type': 'Organization', name: siteName },
        });
        schemas.push({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: homeLabel, item: homeUrl },
            { '@type': 'ListItem', position: 2, name: newsLabel, item: `${origin}/${lang}/news` },
            { '@type': 'ListItem', position: 3, name: pickLocalized(a, 'title', lang), item: articleUrl },
          ],
        });
      }
    } else if (route.kind === 'news_list') {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: homeLabel, item: homeUrl },
          { '@type': 'ListItem', position: 2, name: newsLabel, item: `${origin}/${lang}/news` },
        ],
      });
      if (news.length > 0) {
        schemas.push({
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          itemListElement: news.map((a, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${origin}/${lang}/news/${a.slug}`,
            name: pickLocalized(a, 'title', lang),
          })),
        });
      }
    } else if (route.kind === 'legal') {
      const doc = buildEffectiveLegalDoc(route.slug, lang, siteContentPayload);
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: homeLabel, item: homeUrl },
          { '@type': 'ListItem', position: 2, name: doc.title, item: `${origin}/${lang}/legal/${route.slug}` },
        ],
      });
    }

    return JSON.stringify(schemas);
  }, [canonicalOrigin, courses, faqs, news, route, seoSettings.seo_site_name, siteContentPayload, socials]);

  useEffect(() => {
    if (route.kind === 'admin') {
      document.title = 'Админ-панель · 2B Media School';
      upsertMeta('name', 'robots', 'noindex, nofollow');
      return;
    }

    const lang = route.lang;
    const t = buildEffectiveDictionary(lang, siteContentPayload);
    const siteName = seoSettings.seo_site_name?.trim() || t.brandName;
    document.documentElement.lang = lang;

    const homeTitleOverride = seoSettings[`seo_home_title_${lang}` as keyof SeoSettings]?.trim();
    const homeDescOverride = seoSettings[`seo_home_desc_${lang}` as keyof SeoSettings]?.trim();
    const ogTitleOverride = seoSettings[`seo_og_title_${lang}` as keyof SeoSettings]?.trim();
    const ogDescOverride = seoSettings[`seo_og_desc_${lang}` as keyof SeoSettings]?.trim();

    const defaultHomeTitles: Record<Lang, string> = {
      ro: '2B Media School — Producție Video, SMM & Audio',
      en: '2B Media School — Video Production, SMM & Audio',
      ru: '2B Media School — Видеопродакшн, SMM и Аудио',
    };
    const defaultHomeDescs: Record<Lang, string> = {
      ro: '2B Media School (Rubinden Group SRL) — cursuri practice de producție video, SMM, podcasting și motion design cu mentori din industrie în Chișinău.',
      en: '2B Media School (Rubinden Group SRL) — hands-on courses in video production, SMM, podcasting, and motion design with industry mentors in Chisinau.',
      ru: '2B Media School (Rubinden Group SRL) — практические курсы видеопродакшна, SMM, подкастинга и моушн-дизайна с наставниками-практиками в Кишинёве.',
    };

    let title = homeTitleOverride || defaultHomeTitles[lang];
    let desc = homeDescOverride || defaultHomeDescs[lang];
    let ogTitle = ogTitleOverride || title;
    let ogDesc = ogDescOverride || desc;
    let ogImagePath = seoSettings.seo_default_og_image?.trim() || '/og-image.png';
    let isMissingEntity = route.kind === 'not_found';

    if (route.kind === 'course') {
      const c = courses.find((x) => x.slug === route.slug);
      if (c) {
        title = pickLocalized(c, 'seo_title', lang) || `${pickLocalized(c, 'name', lang)} — ${siteName}`;
        desc = pickLocalized(c, 'seo_desc', lang) || pickLocalized(c, 'brief', lang);
        ogTitle = title;
        ogDesc = desc;
        ogImagePath = c.image_url || ogImagePath;
      } else if (dataLoaded) {
        isMissingEntity = true;
      }
    } else if (route.kind === 'news') {
      const n = news.find((x) => x.slug === route.slug);
      if (n) {
        title = pickLocalized(n, 'seo_title', lang) || `${pickLocalized(n, 'title', lang)} — ${siteName}`;
        desc = pickLocalized(n, 'seo_desc', lang) || pickLocalized(n, 'brief', lang);
        ogTitle = title;
        ogDesc = desc;
        ogImagePath = n.cover_url || ogImagePath;
      } else if (dataLoaded) {
        isMissingEntity = true;
      }
    } else if (route.kind === 'news_list') {
      title = `${t.news.allTitle} — ${siteName}`;
      desc = t.news.allSubtitle;
      ogTitle = title;
      ogDesc = desc;
    } else if (route.kind === 'legal') {
      const doc = buildEffectiveLegalDoc(route.slug, lang, siteContentPayload);
      title = `${doc.title} — ${siteName}`;
      ogTitle = title;
    }

    if (isMissingEntity) {
      title = `404 — ${t.notFound.title} · ${siteName}`;
      ogTitle = title;
    }

    const allowIndexing = seoSettings.seo_allow_indexing !== 'false' && !isMissingEntity;
    upsertMeta('name', 'robots', allowIndexing ? 'index, follow' : 'noindex, nofollow');

    const googleVerification = seoSettings.seo_google_verification?.trim();
    if (googleVerification) {
      upsertMeta('name', 'google-site-verification', googleVerification);
    } else {
      removeMeta('name', 'google-site-verification');
    }

    document.title = title;
    upsertMeta('name', 'description', desc);
    upsertMeta('property', 'og:title', ogTitle);
    upsertMeta('property', 'og:description', ogDesc);
    upsertMeta('property', 'og:site_name', siteName);
    upsertMeta('property', 'og:locale', lang === 'en' ? 'en_US' : lang === 'ru' ? 'ru_RU' : 'ro_RO');
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', ogTitle);
    upsertMeta('name', 'twitter:description', ogDesc);

    const origin = canonicalOrigin;
    const parts = pathname.split('/').filter(Boolean);
    const suffix = SUPPORTED_LANGS.includes(parts[0] as Lang) ? parts.slice(1).join('/') : '';
    const canonicalPath = suffix ? `/${lang}/${suffix}` : getHomePath(lang);

    upsertMeta('property', 'og:url', `${origin}${canonicalPath}`);
    const ogImage = toAbsoluteUrl(origin, ogImagePath);
    upsertMeta('property', 'og:image', ogImage);
    upsertMeta('name', 'twitter:image', ogImage);
    upsertHeadLink('canonical', { href: `${origin}${canonicalPath}` });
    for (const code of SUPPORTED_LANGS) {
      upsertHeadLink('alternate', {
        hreflang: code,
        href: `${origin}${suffix ? `/${code}/${suffix}` : getHomePath(code)}`,
      });
    }
    upsertHeadLink('alternate', {
      hreflang: 'x-default',
      href: `${origin}${suffix ? `/${DEFAULT_LANG}/${suffix}` : getHomePath(DEFAULT_LANG)}`,
    });
  }, [canonicalOrigin, courses, dataLoaded, news, pathname, route, seoSettings, siteContentPayload]);

  if (!isPreviewMode && route.kind === 'admin') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#0A0A0A] text-[#FAFAFA] flex items-center justify-center text-sm text-[#B0B0B5]">
            Loading…
          </div>
        }
      >
        <AdminDashboard
          onBackToSite={() => {
            loadPublicData();
            navigate(getHomePath(DEFAULT_LANG));
          }}
        />
      </Suspense>
    );
  }

  // Preview mode maps /admin to home in parseRoute, so an admin route here is
  // unreachable at runtime; this guard only satisfies the type narrowing.
  if (route.kind === 'admin') {
    return null;
  }

  const lang = route.lang;
  const t = buildEffectiveDictionary(lang, siteContentPayload);

  const handleSelectCourseForForm = (slug: string) => {
    setSelectedCourseSlug(slug);
    setFormSourceId(`course_${slug}`);
    if (route.kind === 'home') {
      scrollToSection('form');
    } else {
      setEnrollmentModalOpen(true);
    }
  };

  return (
    <SiteContentProvider value={siteContentPayload}>
    <div className="min-h-screen flex flex-col bg-[#0A0A0A] text-[#FAFAFA]">
      {jsonLdPayload && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: escapeJsonLd(jsonLdPayload) }} />
      )}

      <Header
        lang={lang}
        socials={socials}
        activeSection={activeSection}
        onSwitchLang={switchLang}
        onNavigate={navigate}
        onScrollToSection={scrollToSection}
      />

      {route.kind === 'home' && (
        <main className="flex-1">
          <Hero lang={lang} contentOverrides={siteContentPayload.content} onScrollToSection={scrollToSection} />
          <AboutSection lang={lang} />
          <CoursesSection
            lang={lang}
            courses={courses}
            onNavigate={navigate}
            onSelectCourseForForm={handleSelectCourseForForm}
          />
          <TeachersSection lang={lang} courses={courses} />
          <NewsSection lang={lang} news={news} onNavigate={navigate} />
          <EnrollmentSection
            lang={lang}
            courses={courses}
            selectedCourseSlug={selectedCourseSlug}
            onSelectCourseSlug={setSelectedCourseSlug}
            sourceFormId={formSourceId}
            onNavigate={navigate}
          />
          <FaqSection lang={lang} faqs={faqs} onScrollToSection={scrollToSection} />
        </main>
      )}

      {route.kind === 'course' && (
        <div className="flex-1">
          {(() => {
            const course = courses.find((c) => c.slug === route.slug);
            if (!dataLoaded) {
              return <div className="py-24 text-center text-sm text-[#B0B0B5]">Loading…</div>;
            }
            if (!course) {
              return (
                <main className="py-24 text-center px-4">
                  <h1 className="text-2xl font-bold mb-2 text-[#FAFAFA]">{t.notFound.title}</h1>
                  <p className="text-[#B0B0B5] mb-6">{t.notFound.body}</p>
                  <button
                    type="button"
                    onClick={() => navigate(getHomePath(lang))}
                    className="px-5 py-2.5 bg-[#E43232] hover:bg-[#F04444] text-[#0A0A0A] rounded-lg text-sm font-semibold"
                  >
                    {t.notFound.backHome}
                  </button>
                </main>
              );
            }
            return (
              <CourseDetailPage
                lang={lang}
                course={course}
                onNavigate={navigate}
                onSignup={handleSelectCourseForForm}
              />
            );
          })()}
        </div>
      )}

      {route.kind === 'news_list' && (
        <div className="flex-1">
          {!dataLoaded ? (
            <div className="py-24 text-center text-sm text-[#B0B0B5]">Loading…</div>
          ) : (
            <NewsListPage lang={lang} news={news} onNavigate={navigate} />
          )}
        </div>
      )}

      {route.kind === 'news' && (
        <div className="flex-1">
          {(() => {
            const article = news.find((n) => n.slug === route.slug);
            if (!dataLoaded) {
              return <div className="py-24 text-center text-sm text-[#B0B0B5]">Loading…</div>;
            }
            if (!article) {
              return (
                <main className="py-24 text-center px-4">
                  <h1 className="text-2xl font-bold mb-2 text-[#FAFAFA]">{t.notFound.title}</h1>
                  <p className="text-[#B0B0B5] mb-6">{t.notFound.body}</p>
                  <button
                    type="button"
                    onClick={() => navigate(getHomePath(lang))}
                    className="px-5 py-2.5 bg-[#E43232] hover:bg-[#F04444] text-[#0A0A0A] rounded-lg text-sm font-semibold"
                  >
                    {t.notFound.backHome}
                  </button>
                </main>
              );
            }
            return <NewsDetailPage lang={lang} article={article} onNavigate={navigate} />;
          })()}
        </div>
      )}

      {route.kind === 'legal' && (
        <div className="flex-1">
          <LegalPage lang={lang} docSlug={route.slug} onNavigate={navigate} />
        </div>
      )}

      {route.kind === 'not_found' && (
        <main className="flex-1 py-24 text-center px-4">
          <h1 className="text-3xl font-bold mb-2 text-[#FAFAFA]">{t.notFound.title}</h1>
          <p className="text-[#B0B0B5] mb-6">{t.notFound.body}</p>
          <button
            type="button"
            onClick={() => navigate(getHomePath(lang))}
            className="px-5 py-2.5 bg-[#E43232] hover:bg-[#F04444] text-[#0A0A0A] rounded-lg text-sm font-semibold"
          >
            {t.notFound.backHome}
          </button>
        </main>
      )}

      {route.kind === 'home' && (
        <MobileCtaBar
          lang={lang}
          onScrollToSection={scrollToSection}
        />
      )}

      {route.kind !== 'home' && (
        <EnrollmentModal
          isOpen={enrollmentModalOpen}
          onClose={() => setEnrollmentModalOpen(false)}
          lang={lang}
          courses={courses}
          selectedCourseSlug={selectedCourseSlug}
          onSelectCourseSlug={setSelectedCourseSlug}
          sourceFormId={formSourceId}
          onNavigate={navigate}
        />
      )}

      <Footer
        lang={lang}
        socials={socials}
        onNavigate={navigate}
        onScrollToSection={scrollToSection}
        onOpenCookieSettings={() => setShowCookieBanner(true)}
        hasMobileCtaBar={route.kind === 'home'}
      />

      <CookieConsentBanner
        lang={lang}
        isOpen={showCookieBanner}
        onClose={() => setShowCookieBanner(false)}
        onNavigate={navigate}
      />
    </div>
    </SiteContentProvider>
  );
}

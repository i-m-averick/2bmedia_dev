import React, { useCallback, useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { adminFetchJson } from '../../lib/adminApi';
import { type UiDictionary } from '../../lib/i18n';
import { ALL_LEGAL_SLUGS, type LegalDocumentContent } from '../../lib/legalDocs';
import { buildEffectiveDictionary, buildEffectiveLegalDoc } from '../../lib/siteContentContext';
import type { AdminUser, FormSettings, Lang, LegalDocSlug, SiteContacts, SiteContentPayload } from '../../types';

type ContentSection =
  | 'header_contacts'
  | 'hero'
  | 'about'
  | 'courses_teachers'
  | 'news_faq'
  | 'enrollment'
  | 'footer_cookie'
  | 'legal';

const SECTIONS: Array<{ id: ContentSection; label: string }> = [
  { id: 'header_contacts', label: 'Шапка и контакты' },
  { id: 'hero', label: 'Главный экран' },
  { id: 'about', label: 'О школе' },
  { id: 'courses_teachers', label: 'Курсы и менторы' },
  { id: 'news_faq', label: 'Новости и FAQ' },
  { id: 'enrollment', label: 'Форма записи' },
  { id: 'footer_cookie', label: 'Подвал, Cookie и 404' },
  { id: 'legal', label: 'Правовые страницы' },
];

const LEGAL_SLUG_LABELS: Record<LegalDocSlug, string> = {
  'privacy-policy': 'Политика конфиденциальности',
  'cookie-policy': 'Политика cookie',
  terms: 'Пользовательское соглашение',
  'consent-processing': 'Согласие на обработку данных',
  'enrollment-rules': 'Правила зачисления',
  'minors-policy': 'Политика по несовершеннолетним',
};

function createInitialDictionaries(payload?: SiteContentPayload): Record<Lang, UiDictionary> {
  const safePayload: SiteContentPayload = payload || {
    content: {},
    dictionary: {},
    legal: {},
    contacts: { phone: '', email: '', brandSubline: '' },
  };
  return {
    ru: buildEffectiveDictionary('ru', safePayload),
    ro: buildEffectiveDictionary('ro', safePayload),
    en: buildEffectiveDictionary('en', safePayload),
  };
}

function createInitialLegal(payload?: SiteContentPayload): Record<Lang, Record<LegalDocSlug, LegalDocumentContent>> {
  const safePayload: SiteContentPayload = payload || {
    content: {},
    dictionary: {},
    legal: {},
    contacts: { phone: '', email: '', brandSubline: '' },
  };
  const out = { ro: {}, en: {}, ru: {} } as Record<Lang, Record<LegalDocSlug, LegalDocumentContent>>;
  for (const l of ['ru', 'ro', 'en'] as const) {
    for (const slug of ALL_LEGAL_SLUGS) {
      out[l][slug] = buildEffectiveLegalDoc(slug, l, safePayload);
    }
  }
  return out;
}

export function AdminContentTab({ token, currentUser }: { token: string; currentUser: AdminUser }) {
  const [langTab, setLangTab] = useState<Lang>('ru');
  const [section, setSection] = useState<ContentSection>('header_contacts');
  const [legalSlug, setLegalSlug] = useState<LegalDocSlug>('privacy-policy');

  const [contacts, setContacts] = useState<SiteContacts>({
    phone: '',
    email: '',
    brandSubline: '',
  });
  const [formSettings, setFormSettings] = useState<FormSettings>({
    showMessage: false,
    showContactTime: false,
    showMarketing: false,
  });
  const [dicts, setDicts] = useState<Record<Lang, UiDictionary>>(() => createInitialDictionaries());
  const [legalDocs, setLegalDocs] = useState<Record<Lang, Record<LegalDocSlug, LegalDocumentContent>>>(() =>
    createInitialLegal()
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const canEdit = currentUser.role === 'admin' || currentUser.role === 'editor';

  const hydrateFromPayload = useCallback((payload: SiteContentPayload) => {
    setContacts({
      phone: payload.contacts?.phone || '',
      email: payload.contacts?.email || '',
      brandSubline: payload.contacts?.brandSubline || '',
    });
    setFormSettings({
      showMessage: payload.formSettings?.showMessage === true,
      showContactTime: payload.formSettings?.showContactTime === true,
      showMarketing: payload.formSettings?.showMarketing === true,
    });
    setDicts(createInitialDictionaries(payload));
    setLegalDocs(createInitialLegal(payload));
  }, []);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetchJson<SiteContentPayload>('/api/admin/settings/content', token);
      if (res.ok && res.data) {
        hydrateFromPayload(res.data);
      } else {
        setStatusMessage({ type: 'err', text: res.errorMessage || 'Не удалось загрузить тексты сайта.' });
      }
    } catch {
      setStatusMessage({ type: 'err', text: 'Ошибка сети при загрузке настроек.' });
    } finally {
      setLoading(false);
    }
  }, [hydrateFromPayload, token]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setStatusMessage(null);
    setSaving(true);
    try {
      const res = await adminFetchJson<SiteContentPayload>('/api/admin/settings/content', token, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contacts,
          formSettings,
          dictionary: dicts,
          legal: legalDocs,
        }),
      });
      if (!res.ok) {
        setStatusMessage({ type: 'err', text: res.errorMessage || 'Не удалось сохранить настройки.' });
        return;
      }
      if (res.data) {
        hydrateFromPayload(res.data);
      }
      setStatusMessage({ type: 'ok', text: 'Все тексты, контакты и правовые документы сохранены.' });
    } catch {
      setStatusMessage({ type: 'err', text: 'Ошибка сети при сохранении настроек.' });
    } finally {
      setSaving(false);
    }
  };

  if (!canEdit) {
    return (
      <div className="bg-white border border-[#E2E2DC] rounded-xl p-6">
        <p className="text-sm text-[#6C7280]">Доступно только администраторам и редакторам</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-white border border-[#E2E2DC] rounded-xl p-6">
        <p className="text-sm text-[#6C7280]">Загрузка текстов сайта…</p>
      </div>
    );
  }

  const d = dicts[langTab];

  const updateDict = <K extends keyof UiDictionary>(key: K, val: UiDictionary[K]) => {
    setDicts((prev) => ({
      ...prev,
      [langTab]: {
        ...prev[langTab],
        [key]: val,
      },
    }));
  };

  const renderField = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    multiline = false
  ) => (
    <div className="min-w-0">
      <label className="block text-xs font-semibold text-[#14161F] mb-1 break-words">{label}</label>
      {multiline ? (
        <textarea
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg bg-white"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg bg-white"
        />
      )}
    </div>
  );

  const activeLegalDoc = legalDocs[langTab][legalSlug];

  return (
    <div className="space-y-6 w-full min-w-0 max-w-5xl">
      <div className="bg-white border border-[#E2E2DC] rounded-xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E2DC]">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#14161F]">Тексты сайта, контакты и документы</h2>
            <p className="text-xs sm:text-sm text-[#4B505E] mt-0.5">
              Полное управление всеми текстовыми блоками интерфейса на RU, RO и EN.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {(['ru', 'ro', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLangTab(code)}
                className={`px-3 py-1.5 text-xs font-semibold uppercase rounded-lg ${
                  langTab === code ? 'bg-[#14161F] text-white' : 'bg-[#F8F8F6] text-[#4B505E] hover:bg-[#F1F1EE]'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-1.5 pb-3 border-b border-[#E2E2DC]">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                section === s.id
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-[#F8F8F6] text-[#4B505E] hover:bg-[#F1F1EE]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <form onSubmit={saveSettings} className="space-y-5">
          {section === 'header_contacts' && (
            <div className="space-y-5">
              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#14161F]">
                  Общие контакты и логотип (для всех языков)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {renderField('Подпись логотипа', contacts.brandSubline, (v) =>
                    setContacts({ ...contacts, brandSubline: v })
                  )}
                  {renderField('Телефон', contacts.phone, (v) => setContacts({ ...contacts, phone: v }))}
                  {renderField('Email', contacts.email, (v) => setContacts({ ...contacts, email: v }))}
                </div>
              </div>

              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#1D4ED8]">
                  Бренд и навигация ({langTab.toUpperCase()})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {renderField('Название бренда', d.brandName, (v) => updateDict('brandName', v))}
                  {renderField('Пункт меню: О школе', d.nav.about, (v) =>
                    updateDict('nav', { ...d.nav, about: v })
                  )}
                  {renderField('Пункт меню: Курсы', d.nav.courses, (v) =>
                    updateDict('nav', { ...d.nav, courses: v })
                  )}
                  {renderField('Пункт меню: Преподаватели', d.nav.teachers, (v) =>
                    updateDict('nav', { ...d.nav, teachers: v })
                  )}
                  {renderField('Пункт меню: Новости', d.nav.news, (v) =>
                    updateDict('nav', { ...d.nav, news: v })
                  )}
                  {renderField('Пункт меню: FAQ', d.nav.faq, (v) => updateDict('nav', { ...d.nav, faq: v }))}
                  {renderField('Пункт меню: Контакты', d.nav.contacts, (v) =>
                    updateDict('nav', { ...d.nav, contacts: v })
                  )}
                  {renderField('Кнопка CTA в шапке / мобильной панели', d.nav.cta, (v) =>
                    updateDict('nav', { ...d.nav, cta: v })
                  )}
                  {renderField('Aria: Открыть меню', d.nav.openMenu, (v) =>
                    updateDict('nav', { ...d.nav, openMenu: v })
                  )}
                  {renderField('Aria: Закрыть меню', d.nav.closeMenu, (v) =>
                    updateDict('nav', { ...d.nav, closeMenu: v })
                  )}
                </div>
              </div>
            </div>
          )}

          {section === 'hero' && (
            <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
              <div className="text-xs font-bold uppercase text-[#1D4ED8]">
                Главный экран Hero ({langTab.toUpperCase()})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {renderField('Бейдж', d.hero.badge, (v) => updateDict('hero', { ...d.hero, badge: v }))}
                {renderField('Кикер (надзаголовок)', d.hero.kicker, (v) =>
                  updateDict('hero', { ...d.hero, kicker: v })
                )}
              </div>
              {renderField('Главный заголовок H1', d.hero.title, (v) =>
                updateDict('hero', { ...d.hero, title: v })
              )}
              {renderField(
                'Подзаголовок',
                d.hero.subtitle,
                (v) => updateDict('hero', { ...d.hero, subtitle: v }),
                true
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {renderField('Основная кнопка CTA', d.hero.cta, (v) =>
                  updateDict('hero', { ...d.hero, cta: v })
                )}
                {renderField('Вторичная кнопка CTA', d.hero.secondaryCta, (v) =>
                  updateDict('hero', { ...d.hero, secondaryCta: v })
                )}
                {renderField('Подпись студии', d.hero.studioCaption, (v) =>
                  updateDict('hero', { ...d.hero, studioCaption: v })
                )}
              </div>
            </div>
          )}

          {section === 'about' && (
            <div className="space-y-4">
              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#1D4ED8]">
                  Блок «О школе» ({langTab.toUpperCase()})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {renderField('Кикер', d.about.kicker, (v) => updateDict('about', { ...d.about, kicker: v }))}
                  {renderField('Заголовок', d.about.title, (v) => updateDict('about', { ...d.about, title: v }))}
                </div>
                {renderField('Вводный абзац', d.about.lead, (v) => updateDict('about', { ...d.about, lead: v }), true)}
              </div>

              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#14161F]">Карточки методологии (3)</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {d.about.pillars.map((pillar, idx) => (
                    <div key={idx} className="p-3 bg-white border border-[#E2E2DC] rounded-lg space-y-2">
                      {renderField('Номер', pillar.num, (v) => {
                        const next = d.about.pillars.map((p, i) => (i === idx ? { ...p, num: v } : p));
                        updateDict('about', { ...d.about, pillars: next });
                      })}
                      {renderField('Заголовок', pillar.title, (v) => {
                        const next = d.about.pillars.map((p, i) => (i === idx ? { ...p, title: v } : p));
                        updateDict('about', { ...d.about, pillars: next });
                      })}
                      {renderField(
                        'Описание',
                        pillar.desc,
                        (v) => {
                          const next = d.about.pillars.map((p, i) => (i === idx ? { ...p, desc: v } : p));
                          updateDict('about', { ...d.about, pillars: next });
                        },
                        true
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#14161F]">Метрики (4)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {d.about.metrics.map((m, idx) => (
                    <div key={idx} className="p-3 bg-white border border-[#E2E2DC] rounded-lg space-y-2">
                      {renderField('Значение', m.value, (v) => {
                        const next = d.about.metrics.map((item, i) => (i === idx ? { ...item, value: v } : item));
                        updateDict('about', { ...d.about, metrics: next });
                      })}
                      {renderField('Подпись', m.label, (v) => {
                        const next = d.about.metrics.map((item, i) => (i === idx ? { ...item, label: v } : item));
                        updateDict('about', { ...d.about, metrics: next });
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'courses_teachers' && (
            <div className="space-y-4">
              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#1D4ED8]">
                  Раздел «Курсы» ({langTab.toUpperCase()})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {renderField('Кикер', d.courses.kicker, (v) =>
                    updateDict('courses', { ...d.courses, kicker: v })
                  )}
                  {renderField('Заголовок', d.courses.title, (v) =>
                    updateDict('courses', { ...d.courses, title: v })
                  )}
                </div>
                {renderField(
                  'Подзаголовок',
                  d.courses.subtitle,
                  (v) => updateDict('courses', { ...d.courses, subtitle: v }),
                  true
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {renderField('Кнопка записи', d.courses.btnSignup, (v) =>
                    updateDict('courses', { ...d.courses, btnSignup: v })
                  )}
                  {renderField('Кнопка «Подробнее»', d.courses.btnDetails, (v) =>
                    updateDict('courses', { ...d.courses, btnDetails: v })
                  )}
                  {renderField('Метка «Формат»', d.courses.formatLabel, (v) =>
                    updateDict('courses', { ...d.courses, formatLabel: v })
                  )}
                  {renderField('Метка «Длительность»', d.courses.durationLabel, (v) =>
                    updateDict('courses', { ...d.courses, durationLabel: v })
                  )}
                  {renderField('Метка «Для кого»', d.courses.audienceLabel, (v) =>
                    updateDict('courses', { ...d.courses, audienceLabel: v })
                  )}
                  {renderField('Заголовок программы курса', d.courses.programTitle, (v) =>
                    updateDict('courses', { ...d.courses, programTitle: v })
                  )}
                  {renderField('Ссылка «Все курсы»', d.courses.backToCourses, (v) =>
                    updateDict('courses', { ...d.courses, backToCourses: v })
                  )}
                </div>
                {renderField(
                  'Примечание об условиях участия',
                  d.courses.noPricesNote,
                  (v) => updateDict('courses', { ...d.courses, noPricesNote: v }),
                  true
                )}
              </div>

              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#1D4ED8]">
                  Раздел «Преподаватели» ({langTab.toUpperCase()})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {renderField('Кикер', d.teachers.kicker, (v) =>
                    updateDict('teachers', { ...d.teachers, kicker: v })
                  )}
                  {renderField('Заголовок', d.teachers.title, (v) =>
                    updateDict('teachers', { ...d.teachers, title: v })
                  )}
                </div>
                {renderField(
                  'Подзаголовок',
                  d.teachers.subtitle,
                  (v) => updateDict('teachers', { ...d.teachers, subtitle: v }),
                  true
                )}
              </div>
            </div>
          )}

          {section === 'news_faq' && (
            <div className="space-y-4">
              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#1D4ED8]">
                  Раздел «Новости» ({langTab.toUpperCase()})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {renderField('Кикер', d.news.kicker, (v) => updateDict('news', { ...d.news, kicker: v }))}
                  {renderField('Заголовок', d.news.title, (v) => updateDict('news', { ...d.news, title: v }))}
                </div>
                {renderField(
                  'Подзаголовок',
                  d.news.subtitle,
                  (v) => updateDict('news', { ...d.news, subtitle: v }),
                  true
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {renderField('Кнопка «Читать статью»', d.news.readMore, (v) =>
                    updateDict('news', { ...d.news, readMore: v })
                  )}
                  {renderField('Ссылка «Назад к новостям»', d.news.backToNews, (v) =>
                    updateDict('news', { ...d.news, backToNews: v })
                  )}
                  {renderField('Кнопка «Все новости»', d.news.viewAll, (v) =>
                    updateDict('news', { ...d.news, viewAll: v })
                  )}
                  {renderField('Заголовок страницы всех новостей', d.news.allTitle, (v) =>
                    updateDict('news', { ...d.news, allTitle: v })
                  )}
                </div>
                {renderField(
                  'Подзаголовок страницы всех новостей',
                  d.news.allSubtitle,
                  (v) => updateDict('news', { ...d.news, allSubtitle: v }),
                  true
                )}
                {renderField('Пустое состояние новостей', d.news.empty, (v) =>
                  updateDict('news', { ...d.news, empty: v })
                )}
              </div>

              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#1D4ED8]">
                  Раздел «FAQ» ({langTab.toUpperCase()})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {renderField('Кикер', d.faq.kicker, (v) => updateDict('faq', { ...d.faq, kicker: v }))}
                  {renderField('Заголовок', d.faq.title, (v) => updateDict('faq', { ...d.faq, title: v }))}
                </div>
                {renderField(
                  'Подзаголовок',
                  d.faq.subtitle,
                  (v) => updateDict('faq', { ...d.faq, subtitle: v }),
                  true
                )}
                {renderField('Кнопка CTA под FAQ', d.faq.cta, (v) => updateDict('faq', { ...d.faq, cta: v }))}
              </div>
            </div>
          )}

          {section === 'enrollment' && (
            <div className="space-y-4">
              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#1D4ED8]">
                  Блок записи и превью ({langTab.toUpperCase()})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {renderField('Кикер', d.enrollment.kicker, (v) =>
                    updateDict('enrollment', { ...d.enrollment, kicker: v })
                  )}
                  {renderField('Заголовок секции', d.enrollment.title, (v) =>
                    updateDict('enrollment', { ...d.enrollment, title: v })
                  )}
                </div>
                {renderField(
                  'Подзаголовок секции',
                  d.enrollment.subtitle,
                  (v) => updateDict('enrollment', { ...d.enrollment, subtitle: v }),
                  true
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {renderField('Бейдж превью-видео', d.enrollment.videoBadge, (v) =>
                    updateDict('enrollment', { ...d.enrollment, videoBadge: v })
                  )}
                  {renderField('Заголовок превью-видео', d.enrollment.videoTitle, (v) =>
                    updateDict('enrollment', { ...d.enrollment, videoTitle: v })
                  )}
                  {renderField('Статус воспроизведения', d.enrollment.videoPlaying, (v) =>
                    updateDict('enrollment', { ...d.enrollment, videoPlaying: v })
                  )}
                  {renderField('Счётчик / акцент', d.enrollment.studentsCount, (v) =>
                    updateDict('enrollment', { ...d.enrollment, studentsCount: v })
                  )}
                  {renderField('Подпись счётчика', d.enrollment.studentsLabel, (v) =>
                    updateDict('enrollment', { ...d.enrollment, studentsLabel: v })
                  )}
                  {renderField('Дисклеймер AI-аватаров', d.enrollment.aiAvatarDisclaimer, (v) =>
                    updateDict('enrollment', { ...d.enrollment, aiAvatarDisclaimer: v })
                  )}
                </div>
              </div>

              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#14161F]">Поля и кнопки формы</div>
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-6">
                    {(
                      [
                        ['showMessage', 'Поле «Сообщение»'],
                        ['showContactTime', 'Поле «Время связи»'],
                        ['showMarketing', 'Чекбокс маркетинга'],
                      ] as Array<[keyof FormSettings, string]>
                    ).map(([key, label]) => (
                      <label key={key} className="inline-flex items-center gap-2 text-sm text-[#14161F] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formSettings[key]}
                          onChange={(e) =>
                            setFormSettings((prev) => ({ ...prev, [key]: e.target.checked }))
                          }
                          className="w-4 h-4 accent-[#1D4ED8]"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-[#6C7280]">
                    Выключенные необязательные поля не показываются на сайте. По умолчанию все выключены — короткая форма даёт максимум лидов.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {renderField('Заголовок формы', d.enrollment.formTitle, (v) =>
                    updateDict('enrollment', { ...d.enrollment, formTitle: v })
                  )}
                  {renderField('Метка «Имя»', d.enrollment.nameLabel, (v) =>
                    updateDict('enrollment', { ...d.enrollment, nameLabel: v })
                  )}
                  {renderField('Placeholder «Имя»', d.enrollment.namePlaceholder, (v) =>
                    updateDict('enrollment', { ...d.enrollment, namePlaceholder: v })
                  )}
                  {renderField('Метка «Курс»', d.enrollment.courseLabel, (v) =>
                    updateDict('enrollment', { ...d.enrollment, courseLabel: v })
                  )}
                  {renderField('Placeholder «Курс»', d.enrollment.coursePlaceholder, (v) =>
                    updateDict('enrollment', { ...d.enrollment, coursePlaceholder: v })
                  )}
                  {renderField('Метка «Телефон»', d.enrollment.phoneLabel, (v) =>
                    updateDict('enrollment', { ...d.enrollment, phoneLabel: v })
                  )}
                  {renderField('Placeholder «Телефон»', d.enrollment.phonePlaceholder, (v) =>
                    updateDict('enrollment', { ...d.enrollment, phonePlaceholder: v })
                  )}
                  {renderField('Метка «Email»', d.enrollment.emailLabel, (v) =>
                    updateDict('enrollment', { ...d.enrollment, emailLabel: v })
                  )}
                  {renderField('Placeholder «Email»', d.enrollment.emailPlaceholder, (v) =>
                    updateDict('enrollment', { ...d.enrollment, emailPlaceholder: v })
                  )}
                  {renderField('Метка «Сообщение» (если поле включено)', d.enrollment.messageLabel, (v) =>
                    updateDict('enrollment', { ...d.enrollment, messageLabel: v })
                  )}
                  {renderField('Placeholder «Сообщение»', d.enrollment.messagePlaceholder, (v) =>
                    updateDict('enrollment', { ...d.enrollment, messagePlaceholder: v })
                  )}
                  {renderField('Метка «Время связи» (если поле включено)', d.enrollment.contactTimeLabel, (v) =>
                    updateDict('enrollment', { ...d.enrollment, contactTimeLabel: v })
                  )}
                  {renderField('Placeholder «Время связи»', d.enrollment.contactTimePlaceholder, (v) =>
                    updateDict('enrollment', { ...d.enrollment, contactTimePlaceholder: v })
                  )}
                  {renderField('Текст кнопки отправки', d.enrollment.submitBtn, (v) =>
                    updateDict('enrollment', { ...d.enrollment, submitBtn: v })
                  )}
                  {renderField('Текст при отправке', d.enrollment.submittingBtn, (v) =>
                    updateDict('enrollment', { ...d.enrollment, submittingBtn: v })
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                  {d.enrollment.contactTimeOptions.map((opt, idx) => (
                    <div key={idx}>
                      {renderField(`Интервал связи #${idx + 1}`, opt, (v) => {
                        const next = d.enrollment.contactTimeOptions.map((o, i) => (i === idx ? v : o));
                        updateDict('enrollment', { ...d.enrollment, contactTimeOptions: next });
                      })}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {renderField('Префикс согласия GDPR', d.enrollment.consentPrefix, (v) =>
                    updateDict('enrollment', { ...d.enrollment, consentPrefix: v })
                  )}
                  {renderField('Текст ссылки политики', d.enrollment.consentLinkText, (v) =>
                    updateDict('enrollment', { ...d.enrollment, consentLinkText: v })
                  )}
                  {renderField('Подпись чекбокса маркетинга (если поле включено)', d.enrollment.marketingLabel, (v) =>
                    updateDict('enrollment', { ...d.enrollment, marketingLabel: v })
                  )}
                  {renderField('Подпись доверия под кнопкой', d.enrollment.trustNote, (v) =>
                    updateDict('enrollment', { ...d.enrollment, trustNote: v })
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {renderField('Заголовок успеха', d.enrollment.successTitle, (v) =>
                    updateDict('enrollment', { ...d.enrollment, successTitle: v })
                  )}
                  {renderField('Текст успеха', d.enrollment.successBody, (v) =>
                    updateDict('enrollment', { ...d.enrollment, successBody: v })
                  )}
                  {renderField('Кнопка повторной заявки', d.enrollment.resetBtn, (v) =>
                    updateDict('enrollment', { ...d.enrollment, resetBtn: v })
                  )}
                </div>
              </div>

              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#14161F]">Сообщения валидации и ошибок</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {renderField('Ошибка имени', d.enrollment.errors.name, (v) =>
                    updateDict('enrollment', { ...d.enrollment, errors: { ...d.enrollment.errors, name: v } })
                  )}
                  {renderField('Ошибка курса', d.enrollment.errors.course, (v) =>
                    updateDict('enrollment', { ...d.enrollment, errors: { ...d.enrollment.errors, course: v } })
                  )}
                  {renderField('Ошибка телефона', d.enrollment.errors.phone, (v) =>
                    updateDict('enrollment', { ...d.enrollment, errors: { ...d.enrollment.errors, phone: v } })
                  )}
                  {renderField('Ошибка email', d.enrollment.errors.email, (v) =>
                    updateDict('enrollment', { ...d.enrollment, errors: { ...d.enrollment.errors, email: v } })
                  )}
                  {renderField('Ошибка согласия GDPR', d.enrollment.errors.consent, (v) =>
                    updateDict('enrollment', {
                      ...d.enrollment,
                      errors: { ...d.enrollment.errors, consent: v },
                    })
                  )}
                  {renderField('Общая ошибка', d.enrollment.errors.generic, (v) =>
                    updateDict('enrollment', {
                      ...d.enrollment,
                      errors: { ...d.enrollment.errors, generic: v },
                    })
                  )}
                  {renderField('Ошибка лимита запросов', d.enrollment.errors.rateLimit, (v) =>
                    updateDict('enrollment', {
                      ...d.enrollment,
                      errors: { ...d.enrollment.errors, rateLimit: v },
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {section === 'footer_cookie' && (
            <div className="space-y-4">
              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#1D4ED8]">
                  Подвал (Footer) ({langTab.toUpperCase()})
                </div>
                {renderField(
                  'Слоган школы в подвале',
                  d.footer.tagline,
                  (v) => updateDict('footer', { ...d.footer, tagline: v }),
                  true
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {renderField('Заголовок «Навигация»', d.footer.navTitle, (v) =>
                    updateDict('footer', { ...d.footer, navTitle: v })
                  )}
                  {renderField('Заголовок «Документы»', d.footer.legalTitle, (v) =>
                    updateDict('footer', { ...d.footer, legalTitle: v })
                  )}
                  {renderField('Заголовок «Контакты»', d.footer.contactsTitle, (v) =>
                    updateDict('footer', { ...d.footer, contactsTitle: v })
                  )}
                  {renderField('Адрес', d.footer.address, (v) =>
                    updateDict('footer', { ...d.footer, address: v })
                  )}
                  {renderField('Юр. / бренд строка', d.footer.entityLine, (v) =>
                    updateDict('footer', { ...d.footer, entityLine: v })
                  )}
                  {renderField('Кнопка «Настройки cookie»', d.footer.cookieSettings, (v) =>
                    updateDict('footer', { ...d.footer, cookieSettings: v })
                  )}
                </div>
                {renderField('Копирайт', d.footer.copyright, (v) =>
                  updateDict('footer', { ...d.footer, copyright: v })
                )}
                {renderField(
                  'Уведомление GDPR',
                  d.footer.gdprNotice,
                  (v) => updateDict('footer', { ...d.footer, gdprNotice: v }),
                  true
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                  {renderField('Ссылка: Privacy', d.footer.legalLinks.privacy, (v) =>
                    updateDict('footer', {
                      ...d.footer,
                      legalLinks: { ...d.footer.legalLinks, privacy: v },
                    })
                  )}
                  {renderField('Ссылка: Cookie', d.footer.legalLinks.cookie, (v) =>
                    updateDict('footer', {
                      ...d.footer,
                      legalLinks: { ...d.footer.legalLinks, cookie: v },
                    })
                  )}
                  {renderField('Ссылка: Terms', d.footer.legalLinks.terms, (v) =>
                    updateDict('footer', {
                      ...d.footer,
                      legalLinks: { ...d.footer.legalLinks, terms: v },
                    })
                  )}
                  {renderField('Ссылка: Consent', d.footer.legalLinks.consent, (v) =>
                    updateDict('footer', {
                      ...d.footer,
                      legalLinks: { ...d.footer.legalLinks, consent: v },
                    })
                  )}
                  {renderField('Ссылка: Enrollment', d.footer.legalLinks.enrollment, (v) =>
                    updateDict('footer', {
                      ...d.footer,
                      legalLinks: { ...d.footer.legalLinks, enrollment: v },
                    })
                  )}
                  {renderField('Ссылка: Minors', d.footer.legalLinks.minors, (v) =>
                    updateDict('footer', {
                      ...d.footer,
                      legalLinks: { ...d.footer.legalLinks, minors: v },
                    })
                  )}
                </div>
              </div>

              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#14161F]">Баннер Cookie ({langTab.toUpperCase()})</div>
                {renderField('Заголовок', d.cookie.title, (v) => updateDict('cookie', { ...d.cookie, title: v }))}
                {renderField(
                  'Описание',
                  d.cookie.description,
                  (v) => updateDict('cookie', { ...d.cookie, description: v }),
                  true
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {renderField('Обязательные: заголовок', d.cookie.necessaryLabel, (v) =>
                    updateDict('cookie', { ...d.cookie, necessaryLabel: v })
                  )}
                  {renderField('Обязательные: описание', d.cookie.necessaryDesc, (v) =>
                    updateDict('cookie', { ...d.cookie, necessaryDesc: v })
                  )}
                  {renderField('Аналитика: заголовок', d.cookie.analyticsLabel, (v) =>
                    updateDict('cookie', { ...d.cookie, analyticsLabel: v })
                  )}
                  {renderField('Аналитика: описание', d.cookie.analyticsDesc, (v) =>
                    updateDict('cookie', { ...d.cookie, analyticsDesc: v })
                  )}
                  {renderField('Маркетинг: заголовок', d.cookie.marketingLabel, (v) =>
                    updateDict('cookie', { ...d.cookie, marketingLabel: v })
                  )}
                  {renderField('Маркетинг: описание', d.cookie.marketingDesc, (v) =>
                    updateDict('cookie', { ...d.cookie, marketingDesc: v })
                  )}
                  {renderField('Кнопка «Принять все»', d.cookie.acceptAll, (v) =>
                    updateDict('cookie', { ...d.cookie, acceptAll: v })
                  )}
                  {renderField('Кнопка «Только необходимые»', d.cookie.rejectOptional, (v) =>
                    updateDict('cookie', { ...d.cookie, rejectOptional: v })
                  )}
                  {renderField('Кнопка «Настроить»', d.cookie.customize, (v) =>
                    updateDict('cookie', { ...d.cookie, customize: v })
                  )}
                  {renderField('Кнопка «Сохранить выбор»', d.cookie.savePrefs, (v) =>
                    updateDict('cookie', { ...d.cookie, savePrefs: v })
                  )}
                  {renderField('Ссылка на политику cookie', d.cookie.policyLink, (v) =>
                    updateDict('cookie', { ...d.cookie, policyLink: v })
                  )}
                </div>
              </div>

              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
                <div className="text-xs font-bold uppercase text-[#14161F]">Страница 404 ({langTab.toUpperCase()})</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {renderField('Заголовок 404', d.notFound.title, (v) =>
                    updateDict('notFound', { ...d.notFound, title: v })
                  )}
                  {renderField('Текст 404', d.notFound.body, (v) =>
                    updateDict('notFound', { ...d.notFound, body: v })
                  )}
                  {renderField('Кнопка на главную', d.notFound.backHome, (v) =>
                    updateDict('notFound', { ...d.notFound, backHome: v })
                  )}
                </div>
              </div>
            </div>
          )}

          {section === 'legal' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {ALL_LEGAL_SLUGS.map((slug) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => setLegalSlug(slug)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                      legalSlug === slug
                        ? 'bg-[#14161F] text-white border-[#14161F]'
                        : 'bg-[#F8F8F6] text-[#4B505E] border-[#E2E2DC] hover:bg-[#F1F1EE]'
                    }`}
                  >
                    {LEGAL_SLUG_LABELS[slug]}
                  </button>
                ))}
              </div>

              <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-4">
                <div className="text-xs font-bold uppercase text-[#1D4ED8]">
                  {LEGAL_SLUG_LABELS[legalSlug]} ({langTab.toUpperCase()})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {renderField('Заголовок документа', activeLegalDoc.title, (v) => {
                    setLegalDocs((prev) => ({
                      ...prev,
                      [langTab]: {
                        ...prev[langTab],
                        [legalSlug]: { ...activeLegalDoc, title: v },
                      },
                    }));
                  })}
                  {renderField('Дата обновления', activeLegalDoc.updatedAt, (v) => {
                    setLegalDocs((prev) => ({
                      ...prev,
                      [langTab]: {
                        ...prev[langTab],
                        [legalSlug]: { ...activeLegalDoc, updatedAt: v },
                      },
                    }));
                  })}
                </div>

                {activeLegalDoc.sections.map((sec, sIdx) => (
                  <div key={sIdx} className="p-3 bg-white border border-[#E2E2DC] rounded-lg space-y-2">
                    {renderField(`Раздел #${sIdx + 1}: Заголовок`, sec.heading, (v) => {
                      const nextSections = activeLegalDoc.sections.map((item, i) =>
                        i === sIdx ? { ...item, heading: v } : item
                      );
                      setLegalDocs((prev) => ({
                        ...prev,
                        [langTab]: {
                          ...prev[langTab],
                          [legalSlug]: { ...activeLegalDoc, sections: nextSections },
                        },
                      }));
                    })}
                    {sec.paragraphs.map((p, pIdx) => (
                      <div key={pIdx}>
                        {renderField(
                          `Абзац #${pIdx + 1}`,
                          p,
                          (v) => {
                            const nextSections = activeLegalDoc.sections.map((item, i) =>
                              i === sIdx
                                ? {
                                    ...item,
                                    paragraphs: item.paragraphs.map((par, pi) => (pi === pIdx ? v : par)),
                                  }
                                : item
                            );
                            setLegalDocs((prev) => ({
                              ...prev,
                              [langTab]: {
                                ...prev[langTab],
                                [legalSlug]: { ...activeLegalDoc, sections: nextSections },
                              },
                            }));
                          },
                          true
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className={`p-3.5 text-xs sm:text-sm rounded-lg border ${
                statusMessage.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-[#B91C1C]'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E2DC]">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Сохранение…' : 'Сохранить все изменения'}</span>
            </button>

          </div>
        </form>
      </div>
    </div>
  );
}

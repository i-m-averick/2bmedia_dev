import React, { useCallback, useEffect, useState } from 'react';
import { Globe, Save, Search, Upload } from 'lucide-react';
import { adminFetchJson, parseJsonSafe } from '../../lib/adminApi';
import type { AdminUser, SeoSettings } from '../../types';

const EMPTY_SEO: SeoSettings = {
  seo_site_name: '2B Media School',
  seo_canonical_base: '',
  seo_allow_indexing: 'true',
  seo_default_og_image: '/og-image.png',
  seo_google_verification: '',
  seo_home_title_ro: '',
  seo_home_title_en: '',
  seo_home_title_ru: '',
  seo_home_desc_ro: '',
  seo_home_desc_en: '',
  seo_home_desc_ru: '',
  seo_og_title_ro: '',
  seo_og_title_en: '',
  seo_og_title_ru: '',
  seo_og_desc_ro: '',
  seo_og_desc_en: '',
  seo_og_desc_ru: '',
};

export function AdminSeoTab({ token, currentUser }: { token: string; currentUser: AdminUser }) {
  const [settings, setSettings] = useState<SeoSettings>(EMPTY_SEO);
  const [langTab, setLangTab] = useState<'ro' | 'en' | 'ru'>('ru');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingOg, setUploadingOg] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const canEdit = currentUser.role === 'admin' || currentUser.role === 'editor';

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetchJson<{ seo: SeoSettings }>('/api/admin/settings/seo', token);
      if (res.ok && res.data?.seo) {
        setSettings(res.data.seo);
      } else {
        setStatusMessage({ type: 'err', text: res.errorMessage || 'Не удалось загрузить SEO-настройки.' });
      }
    } catch {
      setStatusMessage({ type: 'err', text: 'Ошибка сети при загрузке SEO-настроек.' });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleUploadOg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !canEdit) return;
    setStatusMessage(null);
    setUploadingOg(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const resp = await fetch('/api/admin/media/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const { data } = await parseJsonSafe<{ media?: { url: string }; error?: string }>(resp);
      if (resp.ok && data?.media?.url) {
        setSettings((prev) => ({ ...prev, seo_default_og_image: data.media!.url }));
      } else {
        setStatusMessage({ type: 'err', text: data?.error || 'Не удалось загрузить OG-изображение.' });
      }
    } catch {
      setStatusMessage({ type: 'err', text: 'Ошибка сети при загрузке изображения.' });
    } finally {
      setUploadingOg(false);
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setStatusMessage(null);
    setSaving(true);
    try {
      const res = await adminFetchJson<{ seo?: SeoSettings }>('/api/admin/settings/seo', token, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (!res.ok) {
        setStatusMessage({ type: 'err', text: res.errorMessage || 'Не удалось сохранить SEO-настройки.' });
        return;
      }
      if (res.data?.seo) {
        setSettings(res.data.seo);
      }
      setStatusMessage({ type: 'ok', text: 'SEO-настройки сохранены и применены.' });
    } catch {
      setStatusMessage({ type: 'err', text: 'Ошибка сети при сохранении SEO-настроек.' });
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
        <p className="text-sm text-[#6C7280]">Загрузка SEO-настроек…</p>
      </div>
    );
  }

  const homeTitleVal = settings[`seo_home_title_${langTab}`] || '';
  const homeDescVal = settings[`seo_home_desc_${langTab}`] || '';
  const ogTitleVal = settings[`seo_og_title_${langTab}`] || '';
  const ogDescVal = settings[`seo_og_desc_${langTab}`] || '';

  return (
    <div className="space-y-6 w-full min-w-0 max-w-4xl">
      <div className="bg-white border border-[#E2E2DC] rounded-xl p-4 sm:p-6 space-y-6">
        <div className="flex items-start gap-3 pb-5 border-b border-[#E2E2DC]">
          <div className="w-10 h-10 rounded-lg bg-[#0A0A0A] text-[#FAFAFA] flex items-center justify-center shrink-0">
            <Search className="w-5 h-5 text-[#E43232]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#14161F]">SEO-оптимизация и индексация</h2>
            <p className="text-xs sm:text-sm text-[#4B505E] mt-0.5">
              Глобальные параметры meta title, description, Open Graph, canonical домена и индексации (robots.txt и sitemap.xml).
            </p>
          </div>
        </div>

        <form onSubmit={saveSettings} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="seo-site-name" className="block text-xs font-semibold text-[#14161F] mb-1">
                Название бренда (og:site_name)
              </label>
              <input
                id="seo-site-name"
                type="text"
                maxLength={120}
                value={settings.seo_site_name}
                onChange={(e) => setSettings({ ...settings, seo_site_name: e.target.value })}
                placeholder="2B Media School"
                className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="seo-canonical-base" className="block text-xs font-semibold text-[#14161F] mb-1">
                Канонический URL домена (опционально)
              </label>
              <div className="relative">
                <Globe className="w-4 h-4 text-[#6C7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="seo-canonical-base"
                  type="url"
                  value={settings.seo_canonical_base}
                  onChange={(e) => setSettings({ ...settings, seo_canonical_base: e.target.value })}
                  placeholder="https://2bmediaschool.md"
                  className="w-full pl-9 pr-3 py-2 text-sm font-mono border border-[#D4D4CE] rounded-lg"
                />
              </div>
              <p className="mt-1 text-[11px] text-[#6C7280]">
                Переопределяет хост в canonical, hreflang, sitemap.xml и robots.txt.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div>
              <label htmlFor="seo-default-og" className="block text-xs font-semibold text-[#14161F] mb-1">
                Изображение Open Graph по умолчанию (1200×630)
              </label>
              <div className="flex gap-2">
                <input
                  id="seo-default-og"
                  type="text"
                  maxLength={300}
                  value={settings.seo_default_og_image}
                  onChange={(e) => setSettings({ ...settings, seo_default_og_image: e.target.value })}
                  placeholder="/og-image.png"
                  className="flex-1 min-w-0 px-3 py-2 text-sm font-mono border border-[#D4D4CE] rounded-lg"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#D4D4CE] rounded-lg cursor-pointer hover:bg-[#F8F8F6] shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingOg ? '…' : 'Загрузить'}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUploadOg} className="hidden" />
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="seo-google-verif" className="block text-xs font-semibold text-[#14161F] mb-1">
                Код подтверждения Google Search Console
              </label>
              <input
                id="seo-google-verif"
                type="text"
                maxLength={200}
                value={settings.seo_google_verification}
                onChange={(e) => setSettings({ ...settings, seo_google_verification: e.target.value })}
                placeholder="Токен из meta name='google-site-verification'"
                className="w-full px-3 py-2 text-sm font-mono border border-[#D4D4CE] rounded-lg"
              />
            </div>
          </div>

          <label className="flex items-center justify-between p-4 rounded-lg border border-[#E2E2DC] bg-[#F8F8F6] cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-[#14161F]">Разрешить индексацию сайта поисковыми системами</div>
              <div className="text-xs text-[#4B505E]">
                Если отключено, сайт отдаёт Disallow: / в robots.txt и meta robots noindex. Страницы /admin и 404 всегда закрыты от индексации.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.seo_allow_indexing !== 'false'}
              onChange={(e) => setSettings({ ...settings, seo_allow_indexing: e.target.checked ? 'true' : 'false' })}
              className="w-5 h-5 rounded accent-[#E43232] shrink-0"
            />
          </label>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E2DC] pb-2">
              <div className="text-sm font-bold text-[#14161F]">Главная страница (по языкам)</div>
              <div className="flex items-center gap-2">
                {(['ru', 'ro', 'en'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLangTab(code)}
                    className={`px-3 py-1 text-xs font-semibold uppercase rounded ${
                      langTab === code ? 'bg-[#14161F] text-white' : 'text-[#4B505E] hover:bg-[#F1F1EE]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="seo-home-title" className="font-semibold">
                    Meta Title главной ({langTab.toUpperCase()}) · рекомендуется 30–60 символов
                  </label>
                  <span className="font-mono text-[#6C7280] tabular-nums">{homeTitleVal.length} симв.</span>
                </div>
                <input
                  id="seo-home-title"
                  type="text"
                  maxLength={140}
                  value={homeTitleVal}
                  onChange={(e) => setSettings({ ...settings, [`seo_home_title_${langTab}`]: e.target.value })}
                  placeholder="Оставьте пустым для стандартного заголовка"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="seo-home-desc" className="font-semibold">
                    Meta Description главной ({langTab.toUpperCase()}) · рекомендуется 120–160 символов
                  </label>
                  <span className="font-mono text-[#6C7280] tabular-nums">{homeDescVal.length} симв.</span>
                </div>
                <textarea
                  id="seo-home-desc"
                  rows={2}
                  maxLength={320}
                  value={homeDescVal}
                  onChange={(e) => setSettings({ ...settings, [`seo_home_desc_${langTab}`]: e.target.value })}
                  placeholder="Оставьте пустым для стандартного описания"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E2E2DC]">
                <div>
                  <label htmlFor="seo-og-title" className="block text-xs font-semibold mb-1">
                    OG / Twitter Title ({langTab.toUpperCase()}, опционально)
                  </label>
                  <input
                    id="seo-og-title"
                    type="text"
                    maxLength={140}
                    value={ogTitleVal}
                    onChange={(e) => setSettings({ ...settings, [`seo_og_title_${langTab}`]: e.target.value })}
                    placeholder="По умолчанию = Meta Title"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="seo-og-desc" className="block text-xs font-semibold mb-1">
                    OG / Twitter Description ({langTab.toUpperCase()}, опционально)
                  </label>
                  <input
                    id="seo-og-desc"
                    type="text"
                    maxLength={240}
                    value={ogDescVal}
                    onChange={(e) => setSettings({ ...settings, [`seo_og_desc_${langTab}`]: e.target.value })}
                    placeholder="По умолчанию = Meta Description"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg"
                  />
                </div>
              </div>
            </div>
          </div>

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

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Сохранение…' : 'Сохранить SEO-настройки'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

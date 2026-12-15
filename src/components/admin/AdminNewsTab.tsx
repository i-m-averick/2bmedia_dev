import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2, Upload } from 'lucide-react';
import { adminFetchJson, parseJsonSafe } from '../../lib/adminApi';
import type { NewsArticle } from '../../types';
import { MultilangTitleCell } from './MultilangTitleCell';
import { TiptapEditor } from './TiptapEditor';
import { useDragReorder } from './useDragReorder';

export function AdminNewsTab({ token }: { token: string }) {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [editing, setEditing] = useState<Partial<NewsArticle> | null>(null);
  const [langTab, setLangTab] = useState<'ru' | 'ro' | 'en'>('ru');
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const loadNews = useCallback(async () => {
    try {
      const res = await adminFetchJson<{ news: NewsArticle[] }>('/api/admin/news', token);
      if (res.ok && res.data) {
        setArticles(res.data.news || []);
      } else if (!res.ok) {
        setErrorMessage(res.errorMessage || 'Не удалось загрузить новости.');
      }
    } catch {
      setErrorMessage('Ошибка сети при загрузке новостей.');
    }
  }, [token]);

  useEffect(() => {
    void loadNews();
  }, [loadNews]);

  const { draggingId, dragOverId, savingOrder, moveStep, getDragProps } = useDragReorder({
    items: articles,
    setItems: setArticles,
    endpoint: '/api/admin/news/reorder',
    responseKey: 'news',
    token,
    onError: setErrorMessage,
  });

  const startNew = () => {
    setLangTab('ru');
    setEditing({
      slug: '',
      order_index: articles.length + 1,
      status: 'draft',
      cover_url: '/src/assets/images/news_showcase_screening_1796423038717.jpg',
      published_at: new Date().toISOString().slice(0, 16),
      title_ro: '',
      title_en: '',
      title_ru: '',
      brief_ro: '',
      brief_en: '',
      brief_ru: '',
      body_ro: '<p></p>',
      body_en: '<p></p>',
      body_ru: '<p></p>',
      seo_title_ro: '',
      seo_title_en: '',
      seo_title_ru: '',
      seo_desc_ro: '',
      seo_desc_en: '',
      seo_desc_ru: '',
    });
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setErrorMessage(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const resp = await fetch('/api/admin/media/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const { data } = await parseJsonSafe<{ media?: { url: string }; error?: string }>(resp);
      if (resp.ok && data?.media) {
        setEditing({ ...editing, cover_url: data.media.url });
      } else {
        setErrorMessage(data?.error || 'Не удалось загрузить обложку.');
      }
    } catch {
      setErrorMessage('Ошибка сети при загрузке обложки.');
    } finally {
      setUploading(false);
    }
  };

  const saveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setErrorMessage(null);
    const isUpdate = Boolean(editing.id);
    try {
      const res = await adminFetchJson(isUpdate ? `/api/admin/news/${editing.id}` : '/api/admin/news', token, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing),
      });
      if (!res.ok) {
        setErrorMessage(res.errorMessage || 'Не удалось сохранить статью.');
        return;
      }
      setEditing(null);
      await loadNews();
    } catch {
      setErrorMessage('Ошибка сети при сохранении статьи.');
    }
  };

  const deleteArticle = async (id: number) => {
    setErrorMessage(null);
    try {
      const res = await adminFetchJson(`/api/admin/news/${id}`, token, { method: 'DELETE' });
      if (!res.ok) {
        setErrorMessage(res.errorMessage || 'Не удалось удалить статью.');
        return;
      }
      setConfirmDeleteId(null);
      await loadNews();
    } catch {
      setErrorMessage('Ошибка сети при удалении статьи.');
    }
  };

  const currentSeoTitle = (editing?.[`seo_title_${langTab}`] as string) || '';
  const currentSeoDesc = (editing?.[`seo_desc_${langTab}`] as string) || '';

  const renderActions = (a: NewsArticle) => (
    <div className="flex flex-nowrap items-center justify-end gap-1.5">
      <button
        type="button"
        onClick={() => {
          setErrorMessage(null);
          setLangTab('ru');
          setEditing(a);
        }}
        className="px-2.5 py-1.5 text-xs font-medium border border-[#D4D4CE] rounded-md hover:bg-[#F8F8F6]"
      >
        Редактировать
      </button>
      {confirmDeleteId === a.id ? (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void deleteArticle(a.id)}
            className="px-2 py-1 text-[11px] font-semibold text-white bg-[#DC2626] rounded"
          >
            Удалить
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteId(null)}
            className="px-2 py-1 text-[11px] border border-[#D4D4CE] rounded"
          >
            Отмена
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmDeleteId(a.id)}
          aria-label="Удалить статью"
          className="p-1.5 text-[#B91C1C] border border-red-200 rounded-md hover:bg-red-50"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#14161F]">CMS Новостей и статей (Tiptap)</h2>
          <p className="text-xs text-[#6C7280] mt-0.5">
            Перетаскивайте строки за маркер или используйте стрелки для изменения порядка на сайте.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setErrorMessage(null);
            startNew();
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#14161F] rounded-lg"
        >
          <Plus className="w-4 h-4" />
          <span>Новая статья</span>
        </button>
      </div>

      {errorMessage && (
        <div role="alert" className="p-3 text-xs rounded-lg border bg-red-50 border-red-200 text-[#B91C1C]">
          {errorMessage}
        </div>
      )}

      {editing ? (
        <form onSubmit={saveArticle} className="bg-white border border-[#E2E2DC] rounded-xl p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Slug (kebab-case)</label>
              <input
                type="text"
                required
                value={editing.slug || ''}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Порядок</label>
              <input
                type="number"
                value={editing.order_index ?? 0}
                onChange={(e) => setEditing({ ...editing, order_index: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Статус</label>
              <select
                value={editing.status || 'draft'}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as 'draft' | 'published' })}
                className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg bg-white"
              >
                <option value="published">Опубликовано</option>
                <option value="draft">Черновик</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Обложка</label>
              <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium border border-[#D4D4CE] rounded-lg cursor-pointer hover:bg-[#F8F8F6] w-full">
                <Upload className="w-4 h-4 shrink-0" />
                <span className="truncate">{uploading ? 'Загрузка…' : 'Загрузить JPG/PNG/WebP'}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUploadCover} className="hidden" />
              </label>
            </div>
          </div>

          <div className="flex items-center gap-2 border-b border-[#E2E2DC] pb-2">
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

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Заголовок ({langTab.toUpperCase()})</label>
              <input
                type="text"
                required
                value={(editing[`title_${langTab}`] as string) || ''}
                onChange={(e) => setEditing({ ...editing, [`title_${langTab}`]: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Краткое описание ({langTab.toUpperCase()})</label>
              <textarea
                rows={2}
                value={(editing[`brief_${langTab}`] as string) || ''}
                onChange={(e) => setEditing({ ...editing, [`brief_${langTab}`]: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
              />
            </div>
            <TiptapEditor
              label={`Текст статьи (${langTab.toUpperCase()})`}
              value={(editing[`body_${langTab}`] as string) || '<p></p>'}
              onChange={(html) => setEditing({ ...editing, [`body_${langTab}`]: html })}
            />

            <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
              <div className="text-xs font-bold uppercase text-[#14161F]">
                SEO-метаданные статьи ({langTab.toUpperCase()})
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label className="font-semibold">SEO Title (опционально, 30–60 символов)</label>
                  <span className="font-mono text-[#6C7280] tabular-nums">{currentSeoTitle.length} симв.</span>
                </div>
                <input
                  type="text"
                  maxLength={140}
                  placeholder="Если пусто — используется заголовок статьи"
                  value={currentSeoTitle}
                  onChange={(e) => setEditing({ ...editing, [`seo_title_${langTab}`]: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label className="font-semibold">SEO Meta Description (опционально, 120–160 символов)</label>
                  <span className="font-mono text-[#6C7280] tabular-nums">{currentSeoDesc.length} симв.</span>
                </div>
                <textarea
                  rows={2}
                  maxLength={320}
                  placeholder="Если пусто — используется краткое описание"
                  value={currentSeoDesc}
                  onChange={(e) => setEditing({ ...editing, [`seo_desc_${langTab}`]: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-[#14161F] rounded-lg">
              Сохранить статью
            </button>
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-sm border border-[#D4D4CE] rounded-lg">
              Отмена
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* Desktop Table (md+) */}
          <div className="hidden md:block bg-white border border-[#E2E2DC] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8F8F6] border-b border-[#E2E2DC] text-xs font-semibold text-[#4B505E]">
                    <th className="py-3 px-4 w-28">Порядок</th>
                    <th className="py-3 px-4">Заголовок (RU / RO / EN)</th>
                    <th className="py-3 px-4 whitespace-nowrap">Slug / Статус / Дата</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap w-48">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E2DC] text-sm">
                  {articles.map((a, idx) => (
                    <tr
                      key={a.id}
                      data-news-id={a.id}
                      {...getDragProps(a.id)}
                      className={`transition-colors ${
                        draggingId === a.id
                          ? 'opacity-50 bg-[#F8F8F6]'
                          : dragOverId === a.id
                            ? 'bg-[#F1F1EE]/70 outline outline-2 outline-[#14161F]'
                            : 'hover:bg-[#F8F8F6]'
                      }`}
                    >
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            title="Перетащить для сортировки"
                            className="cursor-grab active:cursor-grabbing text-[#6C7280] hover:text-[#14161F] p-1"
                          >
                            <GripVertical className="w-4 h-4" />
                          </span>
                          <span className="font-mono text-xs text-[#4B505E] tabular-nums w-6">#{idx + 1}</span>
                          <div className="flex flex-col">
                            <button
                              type="button"
                              disabled={idx === 0 || savingOrder}
                              onClick={() => void moveStep(a.id, -1)}
                              aria-label="Переместить выше"
                              className="p-0.5 text-[#6C7280] hover:text-[#14161F] disabled:opacity-30"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === articles.length - 1 || savingOrder}
                              onClick={() => void moveStep(a.id, 1)}
                              aria-label="Переместить ниже"
                              className="p-0.5 text-[#6C7280] hover:text-[#14161F] disabled:opacity-30"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top min-w-[280px]">
                        <MultilangTitleCell ru={a.title_ru} ro={a.title_ro} en={a.title_en} />
                      </td>
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <div className="text-xs font-mono text-[#6C7280] max-w-[200px] truncate">/{a.slug}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`px-2 py-0.5 text-[11px] font-medium rounded border ${
                              a.status === 'published'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {a.status === 'published' ? 'Опубликовано' : 'Черновик'}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-[#6C7280]">
                            {a.published_at.slice(0, 10)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="flex justify-end">{renderActions(a)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Adaptive Cards (< md) */}
          <div className="md:hidden space-y-3">
            {articles.map((a, idx) => (
              <div
                key={a.id}
                data-news-id={a.id}
                {...getDragProps(a.id)}
                className={`bg-white border rounded-xl p-4 space-y-3 ${
                  dragOverId === a.id ? 'border-[#14161F] bg-[#F1F1EE]/60' : 'border-[#E2E2DC]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F1F1EE]">
                  <div className="flex items-center gap-2">
                    <GripVertical className="w-4 h-4 text-[#6C7280]" />
                    <span className="font-mono text-xs text-[#4B505E] tabular-nums">#{idx + 1}</span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-medium rounded border ${
                        a.status === 'published'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {a.status === 'published' ? 'Опубликовано' : 'Черновик'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0 || savingOrder}
                      onClick={() => void moveStep(a.id, -1)}
                      aria-label="Переместить выше"
                      className="p-1 border border-[#D4D4CE] rounded disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === articles.length - 1 || savingOrder}
                      onClick={() => void moveStep(a.id, 1)}
                      aria-label="Переместить ниже"
                      className="p-1 border border-[#D4D4CE] rounded disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <MultilangTitleCell ru={a.title_ru} ro={a.title_ro} en={a.title_en} />

                <div className="text-xs font-mono text-[#6C7280] break-all">
                  /{a.slug} · {a.published_at.slice(0, 10)}
                </div>

                <div className="pt-2 border-t border-[#F1F1EE]">{renderActions(a)}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, GripVertical, Plus, Trash2, Upload } from 'lucide-react';
import { adminFetchJson, parseJsonSafe } from '../../lib/adminApi';
import type { Course } from '../../types';
import { MultilangTitleCell } from './MultilangTitleCell';
import { TiptapEditor } from './TiptapEditor';
import { useDragReorder } from './useDragReorder';

export function AdminCoursesTab({ token }: { token: string }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [editing, setEditing] = useState<Partial<Course> | null>(null);
  const [langTab, setLangTab] = useState<'ru' | 'ro' | 'en'>('ru');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const loadCourses = useCallback(async () => {
    try {
      const res = await adminFetchJson<{ courses: Course[] }>('/api/admin/courses', token);
      if (res.ok && res.data) {
        setCourses(res.data.courses || []);
      } else if (!res.ok) {
        setErrorMessage(res.errorMessage || 'Не удалось загрузить курсы.');
      }
    } catch {
      setErrorMessage('Ошибка сети при загрузке курсов.');
    }
  }, [token]);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  const { draggingId, dragOverId, savingOrder, moveStep, getDragProps } = useDragReorder({
    items: courses,
    setItems: setCourses,
    endpoint: '/api/admin/courses/reorder',
    responseKey: 'courses',
    token,
    onError: setErrorMessage,
  });

  const handleUploadTeacherPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setErrorMessage(null);
    setUploadingAvatar(true);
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
        setEditing({ ...editing, teacher_photo_url: data.media.url });
      } else {
        setErrorMessage(data?.error || 'Не удалось загрузить фото преподавателя.');
      }
    } catch {
      setErrorMessage('Ошибка сети при загрузке фото.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const saveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setErrorMessage(null);
    const isUpdate = Boolean(editing.id);
    try {
      const res = await adminFetchJson(isUpdate ? `/api/admin/courses/${editing.id}` : '/api/admin/courses', token, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing),
      });
      if (!res.ok) {
        setErrorMessage(res.errorMessage || 'Не удалось сохранить курс.');
        return;
      }
      setEditing(null);
      await loadCourses();
    } catch {
      setErrorMessage('Ошибка сети при сохранении курса.');
    }
  };

  const duplicateCourse = async (id: number) => {
    setErrorMessage(null);
    try {
      const res = await adminFetchJson(`/api/admin/courses/${id}/duplicate`, token, { method: 'POST' });
      if (!res.ok) {
        setErrorMessage(res.errorMessage || 'Не удалось дублировать курс.');
        return;
      }
      await loadCourses();
    } catch {
      setErrorMessage('Ошибка сети при дублировании курса.');
    }
  };

  const deleteCourse = async (id: number) => {
    setErrorMessage(null);
    try {
      const res = await adminFetchJson(`/api/admin/courses/${id}`, token, { method: 'DELETE' });
      if (!res.ok) {
        setErrorMessage(res.errorMessage || 'Не удалось удалить курс.');
        return;
      }
      setConfirmDeleteId(null);
      await loadCourses();
    } catch {
      setErrorMessage('Ошибка сети при удалении курса.');
    }
  };

  const currentSeoTitle = (editing?.[`seo_title_${langTab}`] as string) || '';
  const currentSeoDesc = (editing?.[`seo_desc_${langTab}`] as string) || '';
  const hasAnyTeacher = courses.some((c) => c.teacher_name?.trim());

  const renderActions = (c: Course) => (
    <div className="flex flex-nowrap items-center justify-end gap-1.5">
      <button
        type="button"
        onClick={() => {
          setErrorMessage(null);
          setLangTab('ru');
          setEditing(c);
        }}
        className="px-2.5 py-1.5 text-xs font-medium border border-[#D4D4CE] rounded-md hover:bg-[#F8F8F6]"
      >
        Редактировать
      </button>
      <button
        type="button"
        onClick={() => void duplicateCourse(c.id)}
        title="Дублировать"
        className="p-1.5 text-[#4B505E] border border-[#D4D4CE] rounded-md hover:bg-[#F8F8F6]"
      >
        <Copy className="w-4 h-4" />
      </button>
      {confirmDeleteId === c.id ? (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void deleteCourse(c.id)}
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
          onClick={() => setConfirmDeleteId(c.id)}
          title="Удалить"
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
          <h2 className="text-lg font-bold text-[#14161F]">CMS Курсов (Без цен)</h2>
          <p className="text-xs text-[#6C7280] mt-0.5">
            Перетаскивайте строки за маркер или используйте стрелки для изменения порядка на сайте.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setErrorMessage(null);
            setLangTab('ru');
            setEditing({
              slug: '',
              order_index: courses.length + 1,
              active: 1,
              image_url: '/src/assets/images/course_video_production_1796423037242.jpg',
              name_ro: '',
              name_en: '',
              name_ru: '',
              brief_ro: '',
              brief_en: '',
              brief_ru: '',
              full_ro: '<p></p>',
              full_en: '<p></p>',
              full_ru: '<p></p>',
              program_ro: '<ul><li></li></ul>',
              program_en: '<ul><li></li></ul>',
              program_ru: '<ul><li></li></ul>',
              audience_ro: '',
              audience_en: '',
              audience_ru: '',
              format_ro: '',
              format_en: '',
              format_ru: '',
              duration_ro: '',
              duration_en: '',
              duration_ru: '',
              seo_title_ro: '',
              seo_title_en: '',
              seo_title_ru: '',
              seo_desc_ro: '',
              seo_desc_en: '',
              seo_desc_ru: '',
              teacher_name: '',
              teacher_role_ro: '',
              teacher_role_en: '',
              teacher_role_ru: '',
              teacher_photo_url: '',
            });
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#14161F] rounded-lg"
        >
          <Plus className="w-4 h-4" />
          <span>Новый курс</span>
        </button>
      </div>

      {errorMessage && (
        <div role="alert" className="p-3 text-xs rounded-lg border bg-red-50 border-red-200 text-[#B91C1C]">
          {errorMessage}
        </div>
      )}

      {editing ? (
        <form onSubmit={saveCourse} className="bg-white border border-[#E2E2DC] rounded-xl p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Slug</label>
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
            <label className="flex items-center gap-2 pt-2 sm:pt-5 text-sm">
              <input
                type="checkbox"
                checked={Boolean(editing.active)}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked ? 1 : 0 })}
              />
              <span>Активен на сайте</span>
            </label>
          </div>

          <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
            <div className="text-xs font-bold uppercase text-[#14161F]">Преподаватель курса</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-xs font-semibold mb-1">ФИО преподавателя</label>
                <input
                  type="text"
                  placeholder="Имя преподавателя"
                  value={editing.teacher_name || ''}
                  onChange={(e) => setEditing({ ...editing, teacher_name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg"
                />
              </div>
              <div className="flex items-center gap-3">
                {editing.teacher_photo_url && (
                  <img
                    src={editing.teacher_photo_url}
                    alt={editing.teacher_name || 'Instructor'}
                    className="w-11 h-11 rounded-full object-cover border border-[#D4D4CE] bg-[#18181D] shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <label className="block text-xs font-semibold mb-1">Круглое фото</label>
                  <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium bg-white border border-[#D4D4CE] rounded-lg cursor-pointer hover:bg-[#F1F1EE] w-full">
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{uploadingAvatar ? 'Загрузка…' : 'Загрузить фото'}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUploadTeacherPhoto} className="hidden" />
                  </label>
                </div>
              </div>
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
            <input
              type="text"
              required
              placeholder={`Название (${langTab.toUpperCase()})`}
              value={(editing[`name_${langTab}`] as string) || ''}
              onChange={(e) => setEditing({ ...editing, [`name_${langTab}`]: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
            />
            <input
              type="text"
              placeholder={`Роль преподавателя (${langTab.toUpperCase()})`}
              value={(editing[`teacher_role_${langTab}`] as string) || ''}
              onChange={(e) => setEditing({ ...editing, [`teacher_role_${langTab}`]: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
            />
            <textarea
              rows={2}
              placeholder={`Краткое описание (${langTab.toUpperCase()})`}
              value={(editing[`brief_${langTab}`] as string) || ''}
              onChange={(e) => setEditing({ ...editing, [`brief_${langTab}`]: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder={`Длительность (${langTab})`}
                value={(editing[`duration_${langTab}`] as string) || ''}
                onChange={(e) => setEditing({ ...editing, [`duration_${langTab}`]: e.target.value })}
                className="px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
              />
              <input
                type="text"
                placeholder={`Формат (${langTab})`}
                value={(editing[`format_${langTab}`] as string) || ''}
                onChange={(e) => setEditing({ ...editing, [`format_${langTab}`]: e.target.value })}
                className="px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
              />
              <input
                type="text"
                placeholder={`Аудитория (${langTab})`}
                value={(editing[`audience_${langTab}`] as string) || ''}
                onChange={(e) => setEditing({ ...editing, [`audience_${langTab}`]: e.target.value })}
                className="px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
              />
            </div>
            <TiptapEditor
              label={`Полное описание (${langTab.toUpperCase()})`}
              value={(editing[`full_${langTab}`] as string) || '<p></p>'}
              onChange={(html) => setEditing({ ...editing, [`full_${langTab}`]: html })}
            />
            <TiptapEditor
              label={`Программа / Силлабус (${langTab.toUpperCase()})`}
              value={(editing[`program_${langTab}`] as string) || '<p></p>'}
              onChange={(html) => setEditing({ ...editing, [`program_${langTab}`]: html })}
            />

            <div className="p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg space-y-3">
              <div className="text-xs font-bold uppercase text-[#14161F]">
                SEO-метаданные курса ({langTab.toUpperCase()})
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label className="font-semibold">SEO Title (опционально, 30–60 символов)</label>
                  <span className="font-mono text-[#6C7280] tabular-nums">{currentSeoTitle.length} симв.</span>
                </div>
                <input
                  type="text"
                  maxLength={140}
                  placeholder="Если пусто — используется название курса"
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
                  placeholder="Если пусто — используется краткое описание курса"
                  value={currentSeoDesc}
                  onChange={(e) => setEditing({ ...editing, [`seo_desc_${langTab}`]: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-[#14161F] rounded-lg">
              Сохранить курс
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
                    {hasAnyTeacher && <th className="py-3 px-4">Преподаватель</th>}
                    <th className="py-3 px-4">Название (RU / RO / EN)</th>
                    <th className="py-3 px-4 whitespace-nowrap">Slug / Статус</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap w-48">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E2DC] text-sm">
                  {courses.map((c, idx) => (
                    <tr
                      key={c.id}
                      data-course-id={c.id}
                      {...getDragProps(c.id)}
                      className={`transition-colors ${
                        draggingId === c.id
                          ? 'opacity-50 bg-[#F8F8F6]'
                          : dragOverId === c.id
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
                              onClick={() => void moveStep(c.id, -1)}
                              aria-label="Переместить выше"
                              className="p-0.5 text-[#6C7280] hover:text-[#14161F] disabled:opacity-30"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === courses.length - 1 || savingOrder}
                              onClick={() => void moveStep(c.id, 1)}
                              aria-label="Переместить ниже"
                              className="p-0.5 text-[#6C7280] hover:text-[#14161F] disabled:opacity-30"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </td>
                      {hasAnyTeacher && (
                        <td className="py-3 px-4 align-top">
                          <div className="flex items-center gap-2.5 min-w-[140px]">
                            {c.teacher_photo_url && (
                              <img
                                src={c.teacher_photo_url}
                                alt={c.teacher_name}
                                className="w-9 h-9 rounded-full object-cover border border-[#D4D4CE] bg-[#18181D] shrink-0"
                              />
                            )}
                            <span className="text-xs font-medium text-[#14161F] break-words">
                              {c.teacher_name || '—'}
                            </span>
                          </div>
                        </td>
                      )}
                      <td className="py-3 px-4 align-top min-w-[260px]">
                        <MultilangTitleCell ru={c.name_ru} ro={c.name_ro} en={c.name_en} />
                      </td>
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <div className="text-xs font-mono text-[#6C7280]">/{c.slug}</div>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 text-[11px] font-medium rounded border ${
                            c.active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-[#4B505E] border-slate-200'
                          }`}
                        >
                          {c.active ? 'Активен' : 'Скрыт'}
                        </span>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="flex justify-end">{renderActions(c)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Adaptive Cards (< md) */}
          <div className="md:hidden space-y-3">
            {courses.map((c, idx) => (
              <div
                key={c.id}
                data-course-id={c.id}
                {...getDragProps(c.id)}
                className={`bg-white border rounded-xl p-4 space-y-3 ${
                  dragOverId === c.id ? 'border-[#14161F] bg-[#F1F1EE]/60' : 'border-[#E2E2DC]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F1F1EE]">
                  <div className="flex items-center gap-2">
                    <GripVertical className="w-4 h-4 text-[#6C7280]" />
                    <span className="font-mono text-xs text-[#4B505E] tabular-nums">#{idx + 1}</span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-medium rounded border ${
                        c.active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-[#4B505E] border-slate-200'
                      }`}
                    >
                      {c.active ? 'Активен' : 'Скрыт'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0 || savingOrder}
                      onClick={() => void moveStep(c.id, -1)}
                      aria-label="Переместить выше"
                      className="p-1 border border-[#D4D4CE] rounded disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === courses.length - 1 || savingOrder}
                      onClick={() => void moveStep(c.id, 1)}
                      aria-label="Переместить ниже"
                      className="p-1 border border-[#D4D4CE] rounded disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <MultilangTitleCell ru={c.name_ru} ro={c.name_ro} en={c.name_en} />

                <div className="flex items-center gap-2 text-xs text-[#6C7280] font-mono break-all">
                  <span>/{c.slug}</span>
                  {c.teacher_name && <span>· {c.teacher_name}</span>}
                </div>

                <div className="pt-2 border-t border-[#F1F1EE]">{renderActions(c)}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

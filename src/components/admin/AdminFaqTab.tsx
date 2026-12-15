import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react';
import { adminFetchJson } from '../../lib/adminApi';
import type { FaqItem } from '../../types';
import { MultilangTitleCell } from './MultilangTitleCell';
import { useDragReorder } from './useDragReorder';

export function AdminFaqTab({ token }: { token: string }) {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [editing, setEditing] = useState<Partial<FaqItem> | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const loadFaqs = useCallback(async () => {
    try {
      const res = await adminFetchJson<{ faqs: FaqItem[] }>('/api/admin/faqs', token);
      if (res.ok && res.data) {
        setFaqs(res.data.faqs || []);
      } else if (!res.ok) {
        setErrorMessage(res.errorMessage || 'Не удалось загрузить FAQ.');
      }
    } catch {
      setErrorMessage('Ошибка сети при загрузке FAQ.');
    }
  }, [token]);

  useEffect(() => {
    void loadFaqs();
  }, [loadFaqs]);

  const { draggingId, dragOverId, savingOrder, moveStep, getDragProps } = useDragReorder({
    items: faqs,
    setItems: setFaqs,
    endpoint: '/api/admin/faqs/reorder',
    responseKey: 'faqs',
    token,
    onError: setErrorMessage,
  });

  const saveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setErrorMessage(null);
    const isUpdate = Boolean(editing.id);
    try {
      const res = await adminFetchJson(isUpdate ? `/api/admin/faqs/${editing.id}` : '/api/admin/faqs', token, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing),
      });
      if (!res.ok) {
        setErrorMessage(res.errorMessage || 'Не удалось сохранить вопрос FAQ.');
        return;
      }
      setEditing(null);
      await loadFaqs();
    } catch {
      setErrorMessage('Ошибка сети при сохранении FAQ.');
    }
  };

  const deleteFaq = async (id: number) => {
    setErrorMessage(null);
    try {
      const res = await adminFetchJson(`/api/admin/faqs/${id}`, token, { method: 'DELETE' });
      if (!res.ok) {
        setErrorMessage(res.errorMessage || 'Не удалось удалить вопрос FAQ.');
        return;
      }
      setConfirmDeleteId(null);
      await loadFaqs();
    } catch {
      setErrorMessage('Ошибка сети при удалении FAQ.');
    }
  };

  const renderActions = (f: FaqItem) => (
    <div className="flex flex-nowrap items-center justify-end gap-1.5">
      <button
        type="button"
        onClick={() => {
          setErrorMessage(null);
          setEditing(f);
        }}
        className="px-2.5 py-1.5 text-xs font-medium border border-[#D4D4CE] rounded-md hover:bg-[#F8F8F6]"
      >
        Редактировать
      </button>
      {confirmDeleteId === f.id ? (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void deleteFaq(f.id)}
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
          onClick={() => setConfirmDeleteId(f.id)}
          aria-label="Удалить FAQ"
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
          <h2 className="text-lg font-bold text-[#14161F]">CMS FAQ (RU / RO / EN)</h2>
          <p className="text-xs text-[#6C7280] mt-0.5">
            Перетаскивайте строки за маркер или используйте стрелки для изменения порядка на сайте.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setErrorMessage(null);
            setEditing({
              order_index: faqs.length + 1,
              active: 1,
              question_ro: '',
              question_en: '',
              question_ru: '',
              answer_ro: '',
              answer_en: '',
              answer_ru: '',
            });
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#14161F] rounded-lg"
        >
          <Plus className="w-4 h-4" />
          <span>Новый вопрос FAQ</span>
        </button>
      </div>

      {errorMessage && (
        <div role="alert" className="p-3 text-xs rounded-lg border bg-red-50 border-red-200 text-[#B91C1C]">
          {errorMessage}
        </div>
      )}

      {editing ? (
        <form onSubmit={saveFaq} className="bg-white border border-[#E2E2DC] rounded-xl p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="number"
              value={editing.order_index ?? 1}
              onChange={(e) => setEditing({ ...editing, order_index: Number(e.target.value) })}
              className="px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg tabular-nums"
              placeholder="Порядок"
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={Boolean(editing.active)}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked ? 1 : 0 })}
              />
              <span>Активен</span>
            </label>
          </div>
          {(['ru', 'ro', 'en'] as const).map((code) => (
            <div key={code} className="p-3 bg-[#F8F8F6] rounded-lg space-y-2">
              <div className="text-xs font-bold uppercase text-[#14161F]">{code}</div>
              <input
                type="text"
                required
                placeholder={`Вопрос (${code.toUpperCase()})`}
                value={(editing[`question_${code}`] as string) || ''}
                onChange={(e) => setEditing({ ...editing, [`question_${code}`]: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg bg-white"
              />
              <textarea
                rows={2}
                required
                placeholder={`Ответ (${code.toUpperCase()})`}
                value={(editing[`answer_${code}`] as string) || ''}
                onChange={(e) => setEditing({ ...editing, [`answer_${code}`]: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg bg-white"
              />
            </div>
          ))}
          <div className="flex items-center gap-3">
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-[#14161F] rounded-lg">
              Сохранить FAQ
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
                    <th className="py-3 px-4">Вопрос (RU / RO / EN)</th>
                    <th className="py-3 px-4 whitespace-nowrap">Статус</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap w-48">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E2DC] text-sm">
                  {faqs.map((f, idx) => (
                    <tr
                      key={f.id}
                      data-faq-id={f.id}
                      {...getDragProps(f.id)}
                      className={`transition-colors ${
                        draggingId === f.id
                          ? 'opacity-50 bg-[#F8F8F6]'
                          : dragOverId === f.id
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
                              onClick={() => void moveStep(f.id, -1)}
                              aria-label="Переместить выше"
                              className="p-0.5 text-[#6C7280] hover:text-[#14161F] disabled:opacity-30"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === faqs.length - 1 || savingOrder}
                              onClick={() => void moveStep(f.id, 1)}
                              aria-label="Переместить ниже"
                              className="p-0.5 text-[#6C7280] hover:text-[#14161F] disabled:opacity-30"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top min-w-[280px]">
                        <MultilangTitleCell ru={f.question_ru} ro={f.question_ro} en={f.question_en} />
                      </td>
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded border ${
                            f.active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-[#4B505E] border-slate-200'
                          }`}
                        >
                          {f.active ? 'Активен' : 'Скрыт'}
                        </span>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="flex justify-end">{renderActions(f)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Adaptive Cards (< md) */}
          <div className="md:hidden space-y-3">
            {faqs.map((f, idx) => (
              <div
                key={f.id}
                data-faq-id={f.id}
                {...getDragProps(f.id)}
                className={`bg-white border rounded-xl p-4 space-y-3 ${
                  dragOverId === f.id ? 'border-[#14161F] bg-[#F1F1EE]/60' : 'border-[#E2E2DC]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F1F1EE]">
                  <div className="flex items-center gap-2">
                    <GripVertical className="w-4 h-4 text-[#6C7280]" />
                    <span className="font-mono text-xs text-[#4B505E] tabular-nums">#{idx + 1}</span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-medium rounded border ${
                        f.active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-[#4B505E] border-slate-200'
                      }`}
                    >
                      {f.active ? 'Активен' : 'Скрыт'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0 || savingOrder}
                      onClick={() => void moveStep(f.id, -1)}
                      aria-label="Переместить выше"
                      className="p-1 border border-[#D4D4CE] rounded disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === faqs.length - 1 || savingOrder}
                      onClick={() => void moveStep(f.id, 1)}
                      aria-label="Переместить ниже"
                      className="p-1 border border-[#D4D4CE] rounded disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <MultilangTitleCell ru={f.question_ru} ro={f.question_ro} en={f.question_en} />

                <div className="pt-2 border-t border-[#F1F1EE]">{renderActions(f)}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

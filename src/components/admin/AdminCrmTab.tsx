import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, MessageSquare, Search, Trash2, X } from 'lucide-react';
import { adminFetchJson, parseJsonSafe } from '../../lib/adminApi';
import type { AdminUser, Course, Lead, LeadComment, LeadHistoryEntry, LeadStatus } from '../../types';

interface AdminCrmTabProps {
  token: string;
  currentUser: AdminUser;
  users: AdminUser[];
}

const STATUS_META: Record<LeadStatus, { label: string; cls: string }> = {
  new: { label: 'Новый', cls: 'text-[#14161F] bg-[#F8F8F6] border-[#D4D4CE]' },
  in_progress: { label: 'В работе', cls: 'text-[#B45309] bg-amber-50 border-amber-200' },
  closed_won: { label: 'Успешно', cls: 'text-[#15803D] bg-emerald-50 border-emerald-200' },
  closed_lost: { label: 'Отказ', cls: 'text-[#4B505E] bg-slate-100 border-slate-200' },
  spam: { label: 'Спам', cls: 'text-[#B91C1C] bg-red-50 border-red-200' },
};

function formatAdminDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function AdminCrmTab({ token, currentUser, users }: AdminCrmTabProps) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Record<string, number>>({});

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [langFilter, setLangFilter] = useState('all');
  const [assignedFilter, setAssignedFilter] = useState('all');
  const [utmSource, setUtmSource] = useState('');
  const [utmMedium, setUtmMedium] = useState('');
  const [utmCampaign, setUtmCampaign] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);

  // Selected lead card state
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [comments, setComments] = useState<LeadComment[]>([]);
  const [history, setHistory] = useState<LeadHistoryEntry[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyParentId, setReplyParentId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeLeadRef = useRef<HTMLButtonElement | null>(null);
  const selectedLeadId = selectedLead?.id ?? null;

  // Drawer focus management: move focus in on open, trap Tab, close on
  // Escape, restore focus to the opener row on close. Keyed on the lead id
  // only, so in-drawer edits (status/comments) do not steal focus.
  useEffect(() => {
    if (selectedLeadId === null) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeLeadRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedLead(null);
        return;
      }
      if (e.key !== 'Tab') return;
      const root = drawerRef.current;
      if (!root) return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [selectedLeadId]);

  useEffect(() => {
    fetch('/api/public/courses')
      .then((r) => parseJsonSafe<{ courses?: Course[] }>(r))
      .then(({ data }) => setCourses(data?.courses || []))
      .catch(() => {});
  }, []);

  const courseNameForSlug = (slug: string) => {
    if (!slug) return '—';
    const found = courses.find((c) => c.slug === slug);
    return found?.name_ru || found?.name_ro || found?.name_en || slug;
  };

  const buildParams = useCallback(() => {
    const p = new URLSearchParams();
    p.set('page', String(page));
    p.set('limit', '15');
    if (statusFilter !== 'all') p.set('status', statusFilter);
    if (courseFilter !== 'all') p.set('course_slug', courseFilter);
    if (langFilter !== 'all') p.set('lang', langFilter);
    if (assignedFilter !== 'all') p.set('assigned_to', assignedFilter);
    if (utmSource.trim()) p.set('utm_source', utmSource.trim());
    if (utmMedium.trim()) p.set('utm_medium', utmMedium.trim());
    if (utmCampaign.trim()) p.set('utm_campaign', utmCampaign.trim());
    if (dateFrom) p.set('date_from', dateFrom);
    if (dateTo) p.set('date_to', dateTo);
    if (searchQuery.trim()) p.set('q', searchQuery.trim());
    return p;
  }, [page, statusFilter, courseFilter, langFilter, assignedFilter, utmSource, utmMedium, utmCampaign, dateFrom, dateTo, searchQuery]);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetchJson<{
        leads: Lead[];
        total: number;
        stats: Record<string, number>;
      }>(`/api/admin/leads?${buildParams().toString()}`, token);
      if (res.ok && res.data) {
        setLeads(res.data.leads);
        setTotal(res.data.total);
        setStats(res.data.stats || {});
      }
    } finally {
      setLoading(false);
    }
  }, [buildParams, token]);

  useEffect(() => {
    void fetchLeads();
  }, [fetchLeads]);

  const openLeadCard = async (id: number) => {
    setConfirmDelete(false);
    const res = await adminFetchJson<{
      lead: Lead;
      comments: LeadComment[];
      history: LeadHistoryEntry[];
    }>(`/api/admin/leads/${id}`, token);
    if (res.ok && res.data) {
      setSelectedLead(res.data.lead);
      setComments(res.data.comments);
      setHistory(res.data.history);
    }
  };

  const updateLead = async (patch: {
    status?: LeadStatus;
    assigned_to?: number | null;
    double_optin_confirmed?: boolean;
  }) => {
    if (!selectedLead) return;
    const res = await adminFetchJson(`/api/admin/leads/${selectedLead.id}`, token, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await openLeadCard(selectedLead.id);
      await fetchLeads();
    }
  };

  const postComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !newComment.trim()) return;
    const res = await adminFetchJson(`/api/admin/leads/${selectedLead.id}/comments`, token, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: newComment.trim(), parent_id: replyParentId }),
    });
    if (res.ok) {
      setNewComment('');
      setReplyParentId(null);
      await openLeadCard(selectedLead.id);
    }
  };

  const handleGdprDelete = async () => {
    if (!selectedLead) return;
    const res = await adminFetchJson(`/api/admin/leads/${selectedLead.id}/gdpr`, token, {
      method: 'DELETE',
    });
    if (res.ok) {
      setSelectedLead(null);
      setConfirmDelete(false);
      await fetchLeads();
    }
  };

  const handleExportCsv = async () => {
    const resp = await fetch(`/api/admin/leads/export.csv?${buildParams().toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) return;
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `2b-media-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalPages = Math.max(1, Math.ceil(total / 15));

  const paginationBar = (
    <div className="px-4 py-3 bg-[#F8F8F6] border-t border-[#E2E2DC] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B505E]">
      <span className="tabular-nums">
        Показано {leads.length} из {total} заявок
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="px-2.5 py-1 bg-white border border-[#D4D4CE] rounded disabled:opacity-40"
        >
          Назад
        </button>
        <span className="tabular-nums">
          Стр. {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          className="px-2.5 py-1 bg-white border border-[#D4D4CE] rounded disabled:opacity-40"
        >
          Вперед
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-[#14161F]">Заявки</h2>
      </div>

      {/* Summary counts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Всего заявок', val: stats.total ?? 0 },
          { label: 'Новые', val: stats.status_new ?? 0 },
          { label: 'В работе', val: stats.status_in_progress ?? 0 },
          { label: 'Успешно', val: stats.status_closed_won ?? 0 },
          { label: 'Отказ', val: stats.status_closed_lost ?? 0 },
        ].map((item) => (
          <div key={item.label} className="bg-white border border-[#E2E2DC] rounded-lg p-3.5 min-w-0">
            <div className="text-xs text-[#6C7280] truncate">{item.label}</div>
            <div className="text-2xl font-bold text-[#14161F] tabular-nums mt-0.5">{item.val}</div>
          </div>
        ))}
      </div>

      {/* Filters & Search bar */}
      <div className="bg-white border border-[#E2E2DC] rounded-lg p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#6C7280] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Поиск по имени, телефону, email или UTM…"
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
            />
          </div>

          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium text-[#14161F] bg-[#F8F8F6] border border-[#D4D4CE] hover:bg-[#F1F1EE] rounded-lg whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Скачать CSV</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
          <select
            aria-label="Фильтр по статусу"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full min-w-0 px-2.5 py-2 text-sm border border-[#D4D4CE] rounded-md bg-white"
          >
            <option value="all">Все статусы</option>
            <option value="new">Новый</option>
            <option value="in_progress">В работе</option>
            <option value="closed_won">Успешно</option>
            <option value="closed_lost">Отказ</option>
            <option value="spam">Спам</option>
          </select>

          <select
            aria-label="Фильтр по курсу"
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setPage(1);
            }}
            className="w-full min-w-0 px-2.5 py-2 text-sm border border-[#D4D4CE] rounded-md bg-white"
          >
            <option value="all">Все курсы</option>
            {courses.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name_ru || c.name_ro}
              </option>
            ))}
          </select>

          <select
            aria-label="Фильтр по языку"
            value={langFilter}
            onChange={(e) => {
              setLangFilter(e.target.value);
              setPage(1);
            }}
            className="w-full min-w-0 px-2.5 py-2 text-sm border border-[#D4D4CE] rounded-md bg-white"
          >
            <option value="all">Все языки</option>
            <option value="ru">RU</option>
            <option value="ro">RO</option>
            <option value="en">EN</option>
          </select>

          <select
            aria-label="Фильтр по ответственному"
            value={assignedFilter}
            onChange={(e) => {
              setAssignedFilter(e.target.value);
              setPage(1);
            }}
            className="w-full min-w-0 px-2.5 py-2 text-sm border border-[#D4D4CE] rounded-md bg-white"
          >
            <option value="all">Все ответственные</option>
            <option value="unassigned">Не назначен</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            lang="ru"
            aria-label="Дата с"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="w-full min-w-0 px-2.5 py-2 text-sm border border-[#D4D4CE] rounded-md tabular-nums"
          />
          <input
            type="date"
            lang="ru"
            aria-label="Дата по"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="w-full min-w-0 px-2.5 py-2 text-sm border border-[#D4D4CE] rounded-md tabular-nums"
          />
        </div>

        <details>
          <summary className="cursor-pointer text-xs font-medium text-[#4B505E] hover:text-[#14161F] w-fit">
            Атрибуция (UTM)
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-2.5">
            <input
              type="text"
              value={utmSource}
              onChange={(e) => {
                setUtmSource(e.target.value);
                setPage(1);
              }}
              placeholder="utm_source"
              className="w-full min-w-0 px-2.5 py-2 text-sm border border-[#D4D4CE] rounded-md"
            />
            <input
              type="text"
              value={utmMedium}
              onChange={(e) => {
                setUtmMedium(e.target.value);
                setPage(1);
              }}
              placeholder="utm_medium"
              className="w-full min-w-0 px-2.5 py-2 text-sm border border-[#D4D4CE] rounded-md"
            />
            <input
              type="text"
              value={utmCampaign}
              onChange={(e) => {
                setUtmCampaign(e.target.value);
                setPage(1);
              }}
              placeholder="utm_campaign"
              className="w-full min-w-0 px-2.5 py-2 text-sm border border-[#D4D4CE] rounded-md"
            />
          </div>
        </details>
      </div>

      {/* Desktop Table (md+) */}
      <div className="hidden md:block bg-white border border-[#E2E2DC] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8F8F6] border-b border-[#E2E2DC] text-xs font-semibold text-[#4B505E]">
                <th className="py-3 px-4 whitespace-nowrap">Дата создания</th>
                <th className="py-3 px-4 whitespace-nowrap">Имя</th>
                <th className="py-3 px-4 whitespace-nowrap">Курс</th>
                <th className="py-3 px-4 whitespace-nowrap">Телефон</th>
                <th className="py-3 px-4 whitespace-nowrap">Email</th>
                <th className="py-3 px-4 whitespace-nowrap">Язык</th>
                <th className="py-3 px-4 whitespace-nowrap">Статус</th>
                <th className="py-3 px-4 whitespace-nowrap">UTM Источник</th>
                <th className="py-3 px-4 whitespace-nowrap">UTM Кампания</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2DC] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-[#6C7280]">
                    Загрузка заявок…
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-[#6C7280]">
                    Нет заявок, соответствующих выбранным фильтрам.
                  </td>
                </tr>
              ) : (
                leads.map((lead) => {
                  const st = STATUS_META[lead.status] || STATUS_META.new;
                  return (
                    <tr
                      key={lead.id}
                      onClick={() => void openLeadCard(lead.id)}
                      className="hover:bg-[#F8F8F6] cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-4 text-xs text-[#4B505E] font-mono tabular-nums whitespace-nowrap">
                        {formatAdminDate(lead.created_at)}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#14161F] whitespace-nowrap">
                        {lead.name}
                      </td>
                      <td title={courseNameForSlug(lead.course_slug)} className="py-2.5 px-4 text-xs text-[#14161F] font-medium max-w-[220px] truncate">
                        {courseNameForSlug(lead.course_slug)}
                      </td>
                      <td className="py-2.5 px-4 text-xs font-mono tabular-nums text-[#14161F] whitespace-nowrap">
                        {lead.phone}
                      </td>
                      <td title={lead.email} className="py-2.5 px-4 text-xs text-[#4B505E] max-w-[200px] truncate">
                        {lead.email}
                      </td>
                      <td className="py-2.5 px-4 text-xs uppercase font-semibold text-[#4B505E]">
                        {lead.language}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded border ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#4B505E] whitespace-nowrap">
                        {lead.utm_source || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#4B505E] whitespace-nowrap">
                        {lead.utm_campaign || '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {paginationBar}
      </div>

      {/* Mobile Adaptive Cards (< md) */}
      <div className="md:hidden bg-white border border-[#E2E2DC] rounded-lg overflow-hidden">
        {loading ? (
          <div className="py-8 px-4 text-center text-sm text-[#6C7280]">Загрузка заявок…</div>
        ) : leads.length === 0 ? (
          <div className="py-10 px-4 text-center text-sm text-[#6C7280]">
            Нет заявок, соответствующих выбранным фильтрам.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E2DC]">
            {leads.map((lead) => {
              const st = STATUS_META[lead.status] || STATUS_META.new;
              return (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => void openLeadCard(lead.id)}
                  className="w-full text-left p-4 space-y-2 hover:bg-[#F8F8F6] transition-colors block"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#14161F] break-words">{lead.name}</div>
                      <div className="text-[11px] font-mono tabular-nums text-[#6C7280]">
                        {formatAdminDate(lead.created_at)} · <span className="uppercase">{lead.language}</span>
                      </div>
                    </div>
                    <span className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded border shrink-0 ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>

                  <div className="text-xs font-medium text-[#14161F] break-words">
                    {courseNameForSlug(lead.course_slug)}
                  </div>

                  <div className="grid grid-cols-1 gap-1 text-xs text-[#4B505E]">
                    <div className="font-mono tabular-nums break-all">{lead.phone}</div>
                    <div className="break-all">{lead.email}</div>
                  </div>

                  {(lead.utm_source || lead.utm_campaign) && (
                    <div className="text-[11px] text-[#6C7280] font-mono break-all pt-1 border-t border-[#F1F1EE]">
                      UTM: {lead.utm_source || '—'} / {lead.utm_campaign || '—'}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
        {paginationBar}
      </div>

      {/* Full Lead Detail Drawer */}
      {selectedLead && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedLead(null);
          }}
        >
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Заявка #${selectedLead.id}: ${selectedLead.name}`}
            className="w-full max-w-2xl h-full bg-white border-l border-[#E2E2DC] overflow-y-auto p-4 sm:p-6 space-y-6"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E2DC]">
              <div className="min-w-0">
                <div className="text-xs font-mono text-[#6C7280] tabular-nums break-all">
                  Заявка #{selectedLead.id} · {formatAdminDate(selectedLead.created_at)}
                </div>
                <h2 className="text-2xl font-bold text-[#14161F] mt-1 break-words">{selectedLead.name}</h2>
              </div>
              <button
                ref={closeLeadRef}
                type="button"
                onClick={() => setSelectedLead(null)}
                aria-label="Закрыть карточку заявки"
                className="inline-flex w-11 h-11 items-center justify-center border border-[#E2E2DC] rounded-lg hover:bg-[#F1F1EE] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Workflow Status & Assignment */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-[#F8F8F6] border border-[#E2E2DC] rounded-lg">
              <div>
                <label className="block text-xs font-semibold text-[#4B505E] mb-1">Статус</label>
                <select
                  value={selectedLead.status}
                  onChange={(e) => void updateLead({ status: e.target.value as LeadStatus })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-md"
                >
                  <option value="new">Новый</option>
                  <option value="in_progress">В работе</option>
                  <option value="closed_won">Успешно</option>
                  <option value="closed_lost">Отказ</option>
                  <option value="spam">Спам</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B505E] mb-1">Ответственный</label>
                <select
                  value={selectedLead.assigned_to ?? ''}
                  onChange={(e) =>
                    void updateLead({ assigned_to: e.target.value ? Number(e.target.value) : null })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-md"
                >
                  <option value="">Не назначен</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Contact & Consent */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border border-[#E2E2DC] rounded-lg p-4 space-y-2 text-xs min-w-0">
                <h3 className="text-sm font-bold text-[#14161F] mb-2">Контакты</h3>
                <div className="break-words"><span className="text-[#6C7280]">Имя:</span> <span className="font-medium">{selectedLead.name}</span></div>
                <div className="break-words"><span className="text-[#6C7280]">Курс:</span> <span className="font-semibold text-[#14161F]">{courseNameForSlug(selectedLead.course_slug)}</span></div>
                <div className="break-all"><span className="text-[#6C7280]">Телефон:</span> <span className="font-mono tabular-nums">{selectedLead.phone}</span></div>
                <div className="break-all"><span className="text-[#6C7280]">Email:</span> <span className="font-medium">{selectedLead.email}</span></div>
                <div><span className="text-[#6C7280]">Язык:</span> <span className="uppercase font-semibold">{selectedLead.language}</span></div>
                <div className="break-all"><span className="text-[#6C7280]">Форма:</span> <span className="font-mono">{selectedLead.source_form_id}</span></div>
                {selectedLead.preferred_contact_time && (
                  <div className="break-words">
                    <span className="text-[#6C7280]">Удобное время:</span>{' '}
                    <span className="font-medium text-[#14161F]">{selectedLead.preferred_contact_time}</span>
                  </div>
                )}
                {selectedLead.message && (
                  <div className="pt-1.5 mt-1.5 border-t border-[#E2E2DC]">
                    <div className="text-[#6C7280] mb-0.5">Сообщение:</div>
                    <p className="text-[#14161F] whitespace-pre-wrap break-words">{selectedLead.message}</p>
                  </div>
                )}
              </div>

              <div className="border border-[#E2E2DC] rounded-lg p-4 space-y-2 text-xs min-w-0">
                <h3 className="text-sm font-bold text-[#14161F] mb-2">Согласие GDPR</h3>
                <div>
                  <span className="text-[#6C7280]">Согласие на privacy:</span>{' '}
                  <span className="font-semibold text-[#15803D]">
                    {selectedLead.consent_privacy_bool ? 'Предоставлено' : 'Нет'} ({selectedLead.consent_privacy_version})
                  </span>
                </div>
                <div className="text-[#6C7280]">TS: {formatAdminDate(selectedLead.consent_privacy_ts)}</div>
                <div>
                  <span className="text-[#6C7280]">Маркетинг:</span>{' '}
                  <span>{selectedLead.subscribe_marketing_bool ? 'Да' : 'Нет'}</span>
                </div>
                {selectedLead.subscribe_marketing_ts && (
                  <div className="text-[#6C7280]">Mkt TS: {formatAdminDate(selectedLead.subscribe_marketing_ts)}</div>
                )}
                <label className="flex items-center gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(selectedLead.double_optin_confirmed)}
                    onChange={(e) => void updateLead({ double_optin_confirmed: e.target.checked })}
                  />
                  <span>Double opt-in подтвержден</span>
                </label>
              </div>
            </div>

            {/* Threaded Comments */}
            <div className="border border-[#E2E2DC] rounded-lg p-4 space-y-4">
              <h3 className="text-sm font-bold text-[#14161F] flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#14161F]" />
                <span>Комментарии ({comments.length})</span>
              </h3>

              <div className="space-y-2.5">
                {comments.filter((c) => !c.parent_id).map((root) => {
                  const replies = comments.filter((r) => r.parent_id === root.id);
                  return (
                    <div key={root.id} className="bg-[#F8F8F6] rounded-lg p-3 text-xs space-y-2">
                      <div className="flex items-center justify-between text-[#6C7280]">
                        <span className="font-semibold text-[#14161F]">{root.author_name}</span>
                        <span className="tabular-nums">{formatAdminDate(root.created_at)}</span>
                      </div>
                      <p className="text-sm text-[#14161F] break-words">{root.body}</p>
                      <button
                        type="button"
                        onClick={() => setReplyParentId(root.id)}
                        className="text-[11px] font-medium text-[#14161F] hover:underline"
                      >
                        Ответить
                      </button>

                      {replies.map((rep) => (
                        <div key={rep.id} className="ml-4 pl-3 border-l border-[#D4D4CE] pt-1 space-y-1">
                          <div className="flex items-center justify-between text-[#6C7280]">
                            <span className="font-semibold text-[#14161F]">{rep.author_name}</span>
                            <span className="tabular-nums">{formatAdminDate(rep.created_at)}</span>
                          </div>
                          <p className="text-xs text-[#14161F] break-words">{rep.body}</p>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>

              <form onSubmit={postComment} className="space-y-2">
                {replyParentId && (
                  <div className="text-xs text-[#14161F] flex items-center justify-between">
                    <span>Ответ на комментарий #{replyParentId}</span>
                    <button type="button" onClick={() => setReplyParentId(null)} className="underline">
                      Отмена
                    </button>
                  </div>
                )}
                <textarea
                  rows={2}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Добавить внутреннюю заметку по заявке…"
                  className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[#14161F] hover:bg-[#2A2D38] rounded-md"
                >
                  Сохранить заметку
                </button>
              </form>
            </div>

            {/* Immutable History Log */}
            <div className="border border-[#E2E2DC] rounded-lg p-4 space-y-2">
              <h3 className="text-sm font-bold text-[#14161F]">История заявки</h3>
              <div className="divide-y divide-[#E2E2DC] text-xs">
                {history.map((h) => (
                  <div key={h.id} className="py-2 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-semibold text-[#14161F]">{h.actor_name}</span>{' '}
                      <span className="text-[#4B505E]">{h.action}</span>
                      <div className="font-mono text-[11px] text-[#6C7280] mt-0.5 break-all">{h.delta_json}</div>
                    </div>
                    <span className="font-mono text-[11px] text-[#6C7280] whitespace-nowrap tabular-nums">
                      {formatAdminDate(h.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Technical payload: collapsed by default, after working sections */}
            <details className="border border-[#E2E2DC] rounded-lg p-4 text-xs">
              <summary className="cursor-pointer text-sm font-bold text-[#14161F]">Техническая информация</summary>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 font-mono text-[11px] mt-3">
                <div className="break-all"><span className="text-[#6C7280]">utm_source:</span> {selectedLead.utm_source || '—'}</div>
                <div className="break-all"><span className="text-[#6C7280]">utm_medium:</span> {selectedLead.utm_medium || '—'}</div>
                <div className="break-all"><span className="text-[#6C7280]">utm_campaign:</span> {selectedLead.utm_campaign || '—'}</div>
                <div className="break-all"><span className="text-[#6C7280]">utm_term:</span> {selectedLead.utm_term || '—'}</div>
                <div className="break-all"><span className="text-[#6C7280]">utm_content:</span> {selectedLead.utm_content || '—'}</div>
                <div className="break-all"><span className="text-[#6C7280]">gclid:</span> {selectedLead.gclid || '—'}</div>
                <div className="break-all"><span className="text-[#6C7280]">fbclid:</span> {selectedLead.fbclid || '—'}</div>
                <div className="min-w-0 truncate" title={selectedLead.session_id || undefined}><span className="text-[#6C7280]">session_id:</span> {selectedLead.session_id || '—'}</div>
                <div className="break-all"><span className="text-[#6C7280]">ip:</span> {selectedLead.ip || '—'}</div>
                <div className="break-all"><span className="text-[#6C7280]">updated_at:</span> {formatAdminDate(selectedLead.updated_at)}</div>
                <div className="sm:col-span-2 break-all"><span className="text-[#6C7280]">landing_page:</span> {selectedLead.landing_page || '—'}</div>
                <div className="sm:col-span-2 break-all"><span className="text-[#6C7280]">referrer:</span> {selectedLead.referrer || '—'}</div>
                <div className="sm:col-span-2 break-all"><span className="text-[#6C7280]">user_agent:</span> {selectedLead.user_agent || '—'}</div>
              </div>
            </details>

            {/* GDPR Hard Delete */}
            {currentUser.role === 'admin' && (
              <div className="border border-red-200 bg-red-50/50 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-[#B91C1C]">Удаление по GDPR (Ст. 17)</div>
                  <div className="text-xs text-[#4B505E]">
                    Полное удаление заявки, комментариев, истории и согласий с сохранением анонимизированной записи аудита.
                  </div>
                </div>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#B91C1C] bg-white border border-red-300 rounded-md hover:bg-red-50 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Удалить по GDPR</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleGdprDelete()}
                      className="px-3 py-2 text-xs font-semibold text-white bg-[#DC2626] rounded-md"
                    >
                      Подтвердить
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2.5 py-2 text-xs text-[#4B505E] bg-white border border-[#D4D4CE] rounded-md"
                    >
                      Отмена
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { adminFetchJson } from '../../lib/adminApi';

interface AuditEntry {
  id: number;
  actor_email: string;
  action: string;
  target_type: string;
  target_id: string;
  details: string;
  created_at: string;
}

export function AdminAuditTab({ token }: { token: string }) {
  const [logs, setLogs] = useState<AuditEntry[]>([]);

  useEffect(() => {
    adminFetchJson<{ logs: AuditEntry[] }>('/api/admin/audit', token)
      .then((res) => {
        if (res.ok && res.data?.logs) {
          setLogs(res.data.logs);
        }
      })
      .catch(() => {});
  }, [token]);

  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="bg-white border border-[#E2E2DC] rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-[#E2E2DC]">
          <h2 className="text-lg font-bold text-[#14161F]">Журнал аудита</h2>
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F8F8F6] border-b border-[#E2E2DC] text-[#4B505E]">
                <th className="py-2.5 px-4">Когда</th>
                <th className="py-2.5 px-4">Кто</th>
                <th className="py-2.5 px-4">Действие</th>
                <th className="py-2.5 px-4">Цель</th>
                <th className="py-2.5 px-4">Детали</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2DC]">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-[#F8F8F6]">
                  <td className="py-2 px-4 font-mono tabular-nums text-[#6C7280] whitespace-nowrap">
                    {l.created_at.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="py-2 px-4 text-[#14161F]">{l.actor_email}</td>
                  <td className="py-2 px-4 font-medium text-[#1D4ED8]">{l.action}</td>
                  <td className="py-2 px-4 font-mono">{l.target_type} #{l.target_id}</td>
                  <td className="py-2 px-4 text-[#4B505E] break-all">{l.details || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Adaptive Cards (< md) */}
        <div className="md:hidden divide-y divide-[#E2E2DC]">
          {logs.map((l) => (
            <div key={l.id} className="p-4 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#1D4ED8]">{l.action}</span>
                <span className="font-mono tabular-nums text-[#6C7280]">
                  {l.created_at.slice(0, 19).replace('T', ' ')}
                </span>
              </div>
              <div className="text-[#14161F] break-all">{l.actor_email}</div>
              <div className="font-mono text-[#6C7280] break-all">
                {l.target_type} #{l.target_id}
              </div>
              {l.details && <div className="text-[#4B505E] break-all">{l.details}</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

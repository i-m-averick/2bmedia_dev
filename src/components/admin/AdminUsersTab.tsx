import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { adminFetchJson } from '../../lib/adminApi';
import type { AdminUser } from '../../types';

export function AdminUsersTab({
  token,
  currentUser,
  users,
  onUsersReload,
}: {
  token: string;
  currentUser: AdminUser;
  users: AdminUser[];
  onUsersReload: () => void;
}) {
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'editor' | 'manager'>('manager');
  const [newPassword, setNewPassword] = useState('');
  const [deleting, setDeleting] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    try {
      const res = await adminFetchJson('/api/admin/users', token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newEmail, name: newName, role: newRole, password: newPassword }),
      });
      if (!res.ok) {
        setStatusMessage({ type: 'err', text: res.errorMessage || 'Не удалось создать пользователя.' });
        return;
      }
      setNewEmail('');
      setNewName('');
      setNewPassword('');
      setStatusMessage({ type: 'ok', text: 'Пользователь успешно добавлен.' });
      onUsersReload();
    } catch {
      setStatusMessage({ type: 'err', text: 'Ошибка сети при создании пользователя.' });
    }
  };

  const deleteUser = async (userId: number) => {
    setStatusMessage(null);
    if (userId === currentUser.id) {
      setStatusMessage({ type: 'err', text: 'Нельзя удалить самого себя.' });
      return;
    }
    setDeleting(userId);
    try {
      const res = await adminFetchJson(`/api/admin/users/${userId}`, token, {
        method: 'DELETE',
      });
      if (!res.ok) {
        setStatusMessage({ type: 'err', text: res.errorMessage || 'Не удалось удалить пользователя.' });
        return;
      }
      setConfirmDeleteId(null);
      setStatusMessage({ type: 'ok', text: 'Пользователь удалён.' });
      onUsersReload();
    } catch {
      setStatusMessage({ type: 'err', text: 'Ошибка сети при удалении пользователя.' });
    } finally {
      setDeleting(null);
    }
  };

  if (currentUser.role !== 'admin') {
    return (
      <div className="bg-white border border-[#E2E2DC] rounded-xl p-6">
        <p className="text-sm text-[#6C7280]">Доступно только администраторам</p>
      </div>
    );
  }

  const renderDeleteControls = (u: AdminUser) =>
    u.id !== currentUser.id ? (
      confirmDeleteId === u.id ? (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void deleteUser(u.id)}
            disabled={deleting === u.id}
            className="px-2 py-1 text-[11px] font-semibold text-white bg-[#DC2626] rounded hover:bg-[#B91C1C] disabled:opacity-50"
          >
            Подтвердить
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteId(null)}
            className="px-2 py-1 text-[11px] text-[#4B505E] bg-white border border-[#D4D4CE] rounded"
          >
            Отмена
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmDeleteId(u.id)}
          disabled={deleting === u.id}
          className="p-1.5 text-[#B91C1C] border border-red-200 rounded-md hover:bg-red-50 disabled:opacity-50"
          aria-label="Удалить пользователя"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )
    ) : null;

  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="bg-white border border-[#E2E2DC] rounded-xl p-4 sm:p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#14161F]">Команда и роли ({users.length})</h2>
        <form onSubmit={createUser} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          <input
            type="text"
            required
            placeholder="Имя"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full min-w-0 px-3 py-2 text-xs border border-[#D4D4CE] rounded-lg"
          />
          <input
            type="email"
            required
            placeholder="Email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="w-full min-w-0 px-3 py-2 text-xs border border-[#D4D4CE] rounded-lg"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as 'admin' | 'editor' | 'manager')}
            className="w-full min-w-0 px-3 py-2 text-xs border border-[#D4D4CE] rounded-lg bg-white"
          >
            <option value="manager">Менеджер</option>
            <option value="editor">Редактор</option>
            <option value="admin">Администратор</option>
          </select>
          <input
            type="password"
            required
            minLength={10}
            placeholder="Пароль (от 10 символов)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full min-w-0 px-3 py-2 text-xs border border-[#D4D4CE] rounded-lg"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF]"
          >
            <Plus className="w-4 h-4" />
            <span>Добавить</span>
          </button>
        </form>

        {statusMessage && (
          <div
            role="status"
            className={`p-3 text-xs rounded-lg border ${
              statusMessage.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-[#B91C1C]'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Desktop Table (md+) */}
        <div className="hidden md:block border border-[#E2E2DC] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8F8F6] border-b border-[#E2E2DC] text-[#4B505E] font-semibold">
                  <th className="py-2.5 px-4">Имя</th>
                  <th className="py-2.5 px-4">Email</th>
                  <th className="py-2.5 px-4">Роль</th>
                  <th className="py-2.5 px-4 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E2DC]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F8F8F6]">
                    <td className="py-2.5 px-4 font-semibold text-[#14161F]">{u.name}</td>
                    <td className="py-2.5 px-4 text-[#4B505E]">{u.email}</td>
                    <td className="py-2.5 px-4">
                      <span className="uppercase font-semibold text-[#4B505E] px-2 py-1 bg-[#F8F8F6] border border-[#E2E2DC] rounded">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex justify-end">{renderDeleteControls(u)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Adaptive Cards (< md) */}
        <div className="md:hidden space-y-2.5">
          {users.map((u) => (
            <div key={u.id} className="p-3.5 border border-[#E2E2DC] rounded-lg bg-[#F8F8F6] flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="font-semibold text-sm text-[#14161F] break-words">{u.name}</div>
                <div className="text-xs text-[#6C7280] break-all">{u.email}</div>
                <span className="inline-block uppercase font-semibold text-[11px] text-[#4B505E] px-2 py-0.5 bg-white border border-[#E2E2DC] rounded">
                  {u.role}
                </span>
              </div>
              <div className="shrink-0">{renderDeleteControls(u)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
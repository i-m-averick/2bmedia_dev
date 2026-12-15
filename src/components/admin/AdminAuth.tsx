import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { parseJsonSafe } from '../../lib/adminApi';
import type { AdminUser } from '../../types';
import { BrandLogo } from '../BrandMark';

interface AdminAuthProps {
  onAuthenticated: (token: string, user: AdminUser) => void;
  onBackToSite: () => void;
}

export function AdminAuth({ onAuthenticated, onBackToSite }: AdminAuthProps) {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [initialized, setInitialized] = useState(true);
  const [setupRequiresToken, setSetupRequiresToken] = useState(false);
  const [mode, setMode] = useState<'login' | 'setup' | 'reset'>('login');

  const [name, setName] = useState('Administrator');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [adminSetupToken, setAdminSetupToken] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rTok = params.get('reset');
    if (rTok) {
      setResetToken(rTok);
      setMode('reset');
    }

    fetch('/api/admin/auth/status')
      .then((r) => parseJsonSafe<{ initialized: boolean; setupRequiresToken?: boolean }>(r))
      .then(({ data }) => {
        if (!data) return;
        setInitialized(data.initialized);
        setSetupRequiresToken(Boolean(data.setupRequiresToken));
        if (!data.initialized && !rTok) {
          setMode('setup');
        }
      })
      .catch(() => {})
      .finally(() => setLoadingStatus(false));
  }, []);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (adminSetupToken.trim()) {
        headers['X-Admin-Setup-Token'] = adminSetupToken.trim();
      }
      const resp = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });
      const { data, isJson } = await parseJsonSafe<{
        error?: string;
        token?: string;
        user?: AdminUser;
      }>(resp);
      if (!resp.ok) {
        setError(data?.error || (isJson ? 'Ошибка настройки' : `Ошибка сервера (HTTP ${resp.status})`));
        return;
      }
      if (data?.token && data?.user) {
        setAdminSetupToken('');
        setPassword('');
        onAuthenticated(data.token, data.user);
      } else {
        setError('Некорректный ответ сервера при настройке');
      }
    } catch {
      setError('Ошибка сети при настройке');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const resp = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });
      const { data, isJson } = await parseJsonSafe<{
        error?: string;
        token?: string;
        user?: AdminUser;
      }>(resp);
      if (!resp.ok) {
        setError(data?.error || (isJson ? 'Ошибка авторизации' : `Ошибка сервера (HTTP ${resp.status})`));
        return;
      }
      if (data?.token && data?.user) {
        onAuthenticated(data.token, data.user);
      } else {
        setError('Некорректный ответ сервера при входе');
      }
    } catch {
      setError('Ошибка сети при входе');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (resetToken) {
        const resp = await fetch('/api/admin/auth/reset-confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: resetToken, password }),
        });
        const { data, isJson } = await parseJsonSafe<{ error?: string }>(resp);
        if (!resp.ok) {
          setError(data?.error || (isJson ? 'Ошибка сброса' : `Ошибка сервера (HTTP ${resp.status})`));
          return;
        }
        setResetToken('');
        setMode('login');
      } else {
        const resp = await fetch('/api/admin/auth/reset-request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim() }),
        });
        const { data, isJson } = await parseJsonSafe<{ error?: string }>(resp);
        if (!resp.ok) {
          setError(data?.error || (isJson ? 'Ошибка запроса сброса' : `Ошибка сервера (HTTP ${resp.status})`));
          return;
        }
        setResetSent(true);
      }
    } catch {
      setError('Ошибка сети');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingStatus) {
    return (
      <div className="min-h-screen bg-[#F8F8F6] flex items-center justify-center p-6">
        <div className="text-sm text-[#4B505E]">Загрузка панели администратора…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#14161F] flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white border border-[#242429] rounded-xl overflow-hidden shadow-2xl">
        <div className="bg-[#131316] px-6 py-4 flex items-center justify-between border-b border-[#242429]">
          <BrandLogo compact />
          <button
            type="button"
            onClick={onBackToSite}
            className="text-xs font-medium text-[#B0B0B5] hover:text-[#FAFAFA] underline underline-offset-2"
          >
            На сайт
          </button>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8] mb-2">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>{mode === 'setup' ? 'Первичная настройка администратора' : 'Защищенная консоль'}</span>
          </div>

          <h1 className="text-2xl font-bold text-[#14161F] mb-2">
            {mode === 'setup'
              ? 'Инициализация учетной записи'
              : mode === 'reset'
                ? 'Сброс пароля администратора'
                : 'Вход в админ-панель'}
          </h1>
          <p className="text-xs sm:text-sm text-[#4B505E] mb-6">
            {mode === 'setup'
              ? 'В базе еще нет пользователей. Создайте первого администратора системы.'
              : mode === 'reset'
                ? 'Введите email для получения ссылки сброса или задайте новый пароль.'
                : 'Введите учетные данные для входа.'}
          </p>

          {mode === 'setup' && (
            <form onSubmit={handleSetup} className="space-y-4">
              {!initialized && setupRequiresToken && (
                <div>
                  <label htmlFor="admin-setup-token" className="block text-xs font-semibold text-[#14161F] mb-1">
                    Токен настройки администратора
                  </label>
                  <input
                    id="admin-setup-token"
                    type="password"
                    required
                    autoComplete="off"
                    value={adminSetupToken}
                    onChange={(e) => setAdminSetupToken(e.target.value)}
                    placeholder="Токен настройки"
                    className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg font-mono"
                  />
                </div>
              )}
              <div>
                <label htmlFor="admin-name" className="block text-xs font-semibold text-[#14161F] mb-1">ФИО</label>
                <input
                  id="admin-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="admin-email" className="block text-xs font-semibold text-[#14161F] mb-1">Email администратора</label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@2bmediaschool.md"
                  className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="admin-password" className="block text-xs font-semibold text-[#14161F] mb-1">Пароль (мин. 10 символов)</label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={10}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
                />
              </div>

              {error && <div className="text-xs font-medium text-[#DC2626]">{error}</div>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg"
              >
                {submitting ? 'Обработка…' : 'Создать учетную запись'}
              </button>
            </form>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-[#14161F] mb-1">Email</label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#14161F] mb-1">Пароль</label>
                <input
                  id="login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
                />
              </div>

              {error && <div className="text-xs font-medium text-[#DC2626]">{error}</div>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg"
              >
                {submitting ? 'Вход…' : 'Войти'}
              </button>

              <div className="pt-2 flex items-center justify-between text-xs text-[#4B505E]">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('reset');
                  }}
                  className="hover:text-[#14161F] underline underline-offset-2"
                >
                  Забыли пароль?
                </button>
                {!initialized && (
                  <button
                    type="button"
                    onClick={() => setMode('setup')}
                    className="hover:text-[#14161F] underline underline-offset-2"
                  >
                    Первичная настройка
                  </button>
                )}
              </div>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleReset} className="space-y-4">
              {resetToken ? (
                <div>
                  <label htmlFor="reset-password" className="block text-xs font-semibold text-[#14161F] mb-1">Новый пароль (мин. 10 символов)</label>
                  <input
                    id="reset-password"
                    type="password"
                    required
                    minLength={10}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-semibold text-[#14161F] mb-1">Email администратора</label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D4D4CE] rounded-lg"
                  />
                </div>
              )}

              {resetSent && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 rounded-lg">
                  Если учетная запись существует и SMTP настроен, инструкции по сбросу отправлены.
                </div>
              )}
              {error && <div className="text-xs font-medium text-[#DC2626]">{error}</div>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg"
              >
                {resetToken ? 'Подтвердить новый пароль' : 'Отправить письмо сброса'}
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-xs text-[#4B505E] hover:text-[#14161F] underline"
              >
                Вернуться ко входу
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
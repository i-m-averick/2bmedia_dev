import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCircle2, Send, ShieldAlert, Trash2 } from 'lucide-react';
import { adminFetchJson } from '../../lib/adminApi';
import type { AdminUser } from '../../types';

interface TelegramSettingsState {
  enabled: boolean;
  chatId: string;
  hasToken: boolean;
  tokenMasked: string;
  envConfigured: boolean;
  source: 'database' | 'env' | 'none';
  updatedAt: string | null;
  channelEnabled: boolean;
  channelId: string;
}

export function AdminTelegramTab({ token, currentUser }: { token: string; currentUser: AdminUser }) {
  const [settings, setSettings] = useState<TelegramSettingsState | null>(null);
  const [loading, setLoading] = useState(true);

  const [enabled, setEnabled] = useState(false);
  const [chatId, setChatId] = useState('');
  const [botToken, setBotToken] = useState('');

  const [channelEnabled, setChannelEnabled] = useState(false);
  const [channelId, setChannelId] = useState('');

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const isAdmin = currentUser.role === 'admin';

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetchJson<TelegramSettingsState>('/api/admin/settings/telegram', token);
      if (res.ok && res.data) {
        setSettings(res.data);
        setEnabled(res.data.enabled);
        setChatId(res.data.chatId);
        setChannelEnabled(res.data.channelEnabled);
        setChannelId(res.data.channelId);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setStatusMessage(null);
    setSaving(true);
    try {
      const res = await adminFetchJson<TelegramSettingsState>('/api/admin/settings/telegram', token, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled,
          chatId: chatId.trim(),
          botToken: botToken.trim() || undefined,
          channelEnabled,
          channelId: channelId.trim(),
        }),
      });
      if (!res.ok) {
        setStatusMessage({ type: 'err', text: res.errorMessage || 'Не удалось сохранить настройки Telegram.' });
        return;
      }
      if (res.data) {
        setSettings(res.data);
      }
      setBotToken('');
      setStatusMessage({ type: 'ok', text: 'Настройки Telegram успешно сохранены.' });
    } catch {
      setStatusMessage({ type: 'err', text: 'Ошибка сети при сохранении настроек Telegram.' });
    } finally {
      setSaving(false);
    }
  };

  const handleClearDbToken = async () => {
    if (!isAdmin) return;
    setStatusMessage(null);
    setSaving(true);
    try {
      const res = await adminFetchJson<TelegramSettingsState>('/api/admin/settings/telegram', token, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled,
          chatId: chatId.trim(),
          clearToken: true,
        }),
      });
      if (res.ok && res.data) {
        setSettings(res.data);
        setBotToken('');
        setStatusMessage({ type: 'ok', text: 'Токен в БД очищен (применяется резервный токен из .env, если задан).' });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    if (!isAdmin) return;
    setStatusMessage(null);
    setTesting(true);
    try {
      const res = await adminFetchJson<{ ok?: boolean }>('/api/admin/settings/telegram/test', token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          botToken: botToken.trim() || undefined,
          chatId: chatId.trim() || undefined,
        }),
      });
      if (!res.ok) {
        setStatusMessage({ type: 'err', text: res.errorMessage || 'Тестовое сообщение в Telegram не доставлено.' });
        return;
      }
      setStatusMessage({ type: 'ok', text: 'Тестовое сообщение успешно отправлено в Telegram.' });
    } catch {
      setStatusMessage({ type: 'err', text: 'Ошибка сети при отправке тестового сообщения.' });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return <div className="p-6 bg-white border border-[#E2E2DC] rounded-lg text-sm text-[#6C7280]">Загрузка настроек Telegram…</div>;
  }

  return (
    <div className="space-y-6 w-full min-w-0 max-w-3xl">
      <div className="bg-white border border-[#E2E2DC] rounded-xl p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E2DC]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#0A0A0A] text-[#FAFAFA] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 text-[#E43232]" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#14161F]">Telegram уведомления о заявках</h2>
              <p className="text-xs sm:text-sm text-[#4B505E] mt-0.5">
                Мгновенные оповещения в чат приемной комиссии при отправке заявки.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {settings?.enabled && settings.hasToken && settings.chatId ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Активно ({settings.source})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                <ShieldAlert className="w-3.5 h-3.5" />
                {settings?.enabled ? 'Требуется токен / ID чата' : 'Отключено'}
              </span>
            )}
          </div>
        </div>

        {!isAdmin && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
            Режим чтения: только администраторы могут изменять настройки Telegram и отправлять тесты.
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-5">
          <label className="flex items-center justify-between p-4 rounded-lg border border-[#E2E2DC] bg-[#F8F8F6] cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-[#14161F]">Включить уведомления в Telegram</div>
              <div className="text-xs text-[#4B505E]">
                Отправляет имя, выбранный курс, телефон, email и UTM-метки сразу при заполнении формы.
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!isAdmin}
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-5 h-5 rounded accent-[#E43232] shrink-0"
            />
          </label>

          <div>
            <label htmlFor="tg-bot-token" className="block text-xs font-semibold text-[#14161F] mb-1.5">
              Токен Telegram бота (Bot Token)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="tg-bot-token"
                type="password"
                autoComplete="off"
                disabled={!isAdmin}
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                placeholder={
                  settings?.hasToken
                    ? `Токен сохранен: ${settings.tokenMasked} (оставьте пустым, чтобы не менять)`
                    : '123456789:ABCdefGHIjklMNOpqrsTUVwxyz'
                }
                className="flex-1 px-3.5 py-2 text-sm font-mono bg-white border border-[#D4D4CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E43232]"
              />
              {isAdmin && settings?.source === 'database' && settings.hasToken && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleClearDbToken()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#B91C1C] bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Очистить токен</span>
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs text-[#6C7280]">
              Токен шифруется в базе данных и не отображается в открытом виде.
            </p>
          </div>

          <div>
            <label htmlFor="tg-chat-id" className="block text-xs font-semibold text-[#14161F] mb-1.5">
              ID чата (Группа, Супергруппа или ID пользователя)
            </label>
            <input
              id="tg-chat-id"
              type="text"
              disabled={!isAdmin}
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
              placeholder="-1001234567890"
              className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-[#D4D4CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E43232]"
            />
          </div>

          <div className="border-t border-[#E2E2DC] pt-5 mt-5">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-[#0A0A0A] text-[#FAFAFA] flex items-center justify-center shrink-0">
                <Send className="w-4 h-4 text-[#E43232]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#14161F]">Канал контента (автопостинг)</h3>
                <p className="text-xs text-[#4B505E] mt-0.5">
                  Автоматически публиковать анонсы новостей в Telegram-канал при публикации статей.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <label className="flex items-center justify-between p-4 rounded-lg border border-[#E2E2DC] bg-[#F8F8F6] cursor-pointer">
                <div>
                  <div className="text-sm font-semibold text-[#14161F]">Включить автопостинг в канал</div>
                  <div className="text-xs text-[#4B505E]">
                    Публикует заголовок статьи, краткое описание и ссылку при публикации новости.
                  </div>
                </div>
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={channelEnabled}
                  onChange={(e) => setChannelEnabled(e.target.checked)}
                  className="w-5 h-5 rounded accent-[#E43232] shrink-0"
                />
              </label>

              <div>
                <label htmlFor="tg-channel-id" className="block text-xs font-semibold text-[#14161F] mb-1.5">
                  ID канала или @username
                </label>
                <input
                  id="tg-channel-id"
                  type="text"
                  disabled={!isAdmin}
                  value={channelId}
                  onChange={(e) => setChannelId(e.target.value)}
                  placeholder="@twobmediaschool"
                  className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-[#D4D4CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E43232]"
                />
                <p className="mt-1.5 text-xs text-[#6C7280]">
                  Бот должен быть администратором канала.
                </p>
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

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 text-sm font-semibold text-[#0A0A0A] bg-[#E43232] hover:bg-[#F04444] disabled:opacity-60 rounded-lg transition-colors"
              >
                {saving ? 'Сохранение…' : 'Сохранить настройки Telegram'}
              </button>

              <button
                type="button"
                disabled={testing}
                onClick={() => void handleSendTest()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#14161F] bg-[#F8F8F6] border border-[#D4D4CE] hover:bg-[#F1F1EE] disabled:opacity-60 rounded-lg transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>{testing ? 'Отправка теста…' : 'Отправить тестовое сообщение'}</span>
              </button>
            </div>
          )}
        </form>
      </div>

      <div className="bg-white border border-[#E2E2DC] rounded-xl p-5 text-xs text-[#4B505E] space-y-2">
        <h3 className="text-sm font-bold text-[#14161F]">Инструкция по быстрой настройке</h3>
        <ol className="list-decimal pl-5 space-y-1">
          <li>Откройте <strong>@BotFather</strong> в Telegram и выполните <code>/newbot</code> для создания бота.</li>
          <li>Добавьте созданного бота в вашу группу приемной комиссии (или начните личный чат с ним).</li>
          <li>Узнайте ID чата (для групп используйте <code>-100...</code> через <strong>@userinfobot</strong> или Bot API).</li>
          <li>Вставьте значения выше, включите уведомления и нажмите <strong>Отправить тестовое сообщение</strong>.</li>
        </ol>
        {settings?.updatedAt && (
          <div className="pt-2 text-[11px] font-mono text-[#6C7280]">
            Последнее обновление: {settings.updatedAt}
          </div>
        )}
      </div>
    </div>
  );
}

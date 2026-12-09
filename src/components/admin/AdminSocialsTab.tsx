import React, { useCallback, useEffect, useState } from 'react';
import { Globe, Share2 } from 'lucide-react';
import { adminFetchJson } from '../../lib/adminApi';
import type { AdminUser, SocialLinkItem } from '../../types';
import { SocialIcon } from '../BrandMark';

export function AdminSocialsTab({ token, currentUser }: { token: string; currentUser: AdminUser }) {
  const [yt, setYt] = useState('');
  const [tiktok, setTiktok] = useState('');
  const [tg, setTg] = useState('');
  const [ig, setIg] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const isAdmin = currentUser.role === 'admin';

  const loadSocials = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetchJson<{ socials?: SocialLinkItem[] }>('/api/admin/settings/socials', token);
      if (res.ok && res.data) {
        const map = new Map((res.data.socials || []).map((s) => [s.id, s.url]));
        setYt(map.get('yt') || '');
        setTiktok(map.get('tiktok') || '');
        setTg(map.get('tg') || '');
        setIg(map.get('ig') || '');
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadSocials();
  }, [loadSocials]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setStatusMessage(null);
    setSaving(true);
    try {
      const res = await adminFetchJson<{ socials?: SocialLinkItem[] }>('/api/admin/settings/socials', token, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ yt, tiktok, tg, ig }),
      });
      if (!res.ok) {
        setStatusMessage({ type: 'err', text: res.errorMessage || 'Не удалось сохранить социальные ссылки.' });
        return;
      }
      if (Array.isArray(res.data?.socials)) {
        const map = new Map(res.data.socials.map((s) => [s.id, s.url]));
        setYt(map.get('yt') || '');
        setTiktok(map.get('tiktok') || '');
        setTg(map.get('tg') || '');
        setIg(map.get('ig') || '');
      }
      setStatusMessage({
        type: 'ok',
        text: 'Социальные ссылки успешно обновлены.',
      });
    } catch {
      setStatusMessage({ type: 'err', text: 'Ошибка сети при сохранении социальных ссылок.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 bg-white border border-[#E2E2DC] rounded-lg text-sm text-[#6C7280]">
        Загрузка настроек социальных сетей…
      </div>
    );
  }

  const fields: Array<{
    id: 'yt' | 'tiktok' | 'tg' | 'ig';
    label: string;
    value: string;
    onChange: (val: string) => void;
    placeholder: string;
  }> = [
    {
      id: 'yt',
      label: 'YouTube (YT)',
      value: yt,
      onChange: setYt,
      placeholder: 'https://www.youtube.com/@2bmediaschool',
    },
    {
      id: 'tiktok',
      label: 'TikTok (TT)',
      value: tiktok,
      onChange: setTiktok,
      placeholder: 'https://www.tiktok.com/@2bmediaschool',
    },
    {
      id: 'tg',
      label: 'Telegram (TG)',
      value: tg,
      onChange: setTg,
      placeholder: 'https://t.me/twobmediaschool',
    },
    {
      id: 'ig',
      label: 'Instagram (IG)',
      value: ig,
      onChange: setIg,
      placeholder: 'https://www.instagram.com/2bmediaschool',
    },
  ];

  return (
    <div className="space-y-6 w-full min-w-0 max-w-3xl">
      <div className="bg-white border border-[#E2E2DC] rounded-xl p-4 sm:p-6 space-y-6">
        <div className="flex items-start gap-3 pb-5 border-b border-[#E2E2DC]">
          <div className="w-10 h-10 rounded-lg bg-[#0A0A0A] text-[#FAFAFA] flex items-center justify-center shrink-0">
            <Share2 className="w-5 h-5 text-[#E43232]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#14161F]">Ссылки на соцсети в шапке и подвале</h2>
            <p className="text-xs sm:text-sm text-[#4B505E] mt-0.5">
              Управление официальными ссылками YouTube, TikTok, Telegram и Instagram. Оставьте поле пустым, чтобы скрыть сеть.
            </p>
          </div>
        </div>

        {!isAdmin && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
            Режим чтения: только пользователи с ролью <strong>admin</strong> могут изменять социальные ссылки.
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          {fields.map((f) => (
            <div key={f.id}>
              <label htmlFor={`social-${f.id}`} className="flex items-center gap-2 text-xs font-semibold text-[#14161F] mb-1.5">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-[#0A0A0A] text-white">
                  <SocialIcon platform={f.id} />
                </span>
                <span>{f.label}</span>
              </label>
              <div className="relative">
                <Globe className="w-4 h-4 text-[#6C7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id={`social-${f.id}`}
                  type="url"
                  disabled={!isAdmin}
                  value={f.value}
                  onChange={(e) => f.onChange(e.target.value)}
                  placeholder={f.placeholder}
                  className="w-full pl-9 pr-3.5 py-2 text-sm font-mono bg-white border border-[#D4D4CE] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E43232]"
                />
              </div>
            </div>
          ))}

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
            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 text-sm font-semibold text-[#0A0A0A] bg-[#E43232] hover:bg-[#F04444] disabled:opacity-60 rounded-lg transition-colors"
              >
                {saving ? 'Сохранение…' : 'Сохранить социальные ссылки'}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

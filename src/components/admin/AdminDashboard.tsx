import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, ChevronDown, FileText, Globe, HelpCircle, LogOut, Newspaper, Send, Share2, ShieldAlert, Users } from 'lucide-react';
import { adminFetchJson } from '../../lib/adminApi';
import type { AdminUser } from '../../types';
import { BrandLogo } from '../BrandMark';
import { AdminAuditTab } from './AdminAuditTab';
import { AdminAuth } from './AdminAuth';
import { AdminContentTab } from './AdminContentTab';
import { AdminCoursesTab } from './AdminCoursesTab';
import { AdminCrmTab } from './AdminCrmTab';
import { AdminFaqTab } from './AdminFaqTab';
import { AdminNewsTab } from './AdminNewsTab';
import { AdminSeoTab } from './AdminSeoTab';
import { AdminSocialsTab } from './AdminSocialsTab';
import { AdminTelegramTab } from './AdminTelegramTab';
import { AdminUsersTab } from './AdminUsersTab';

type AdminTab = 'crm' | 'news' | 'courses' | 'faq' | 'seo' | 'socials' | 'telegram' | 'users' | 'content' | 'audit';

export function AdminDashboard({ onBackToSite }: { onBackToSite: () => void }) {
  const [token, setToken] = useState<string>(() => {
    return localStorage.getItem('2b_admin_token') || '';
  });
  const [user, setUser] = useState<AdminUser | null>(() => {
    const userStr = localStorage.getItem('2b_admin_user');
    if (userStr) {
      try {
        return JSON.parse(userStr) as AdminUser;
      } catch {
        return null;
      }
    }
    return null;
  });
  const [activeTab, setActiveTab] = useState<AdminTab>('crm');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [users, setUsers] = useState<AdminUser[]>([]);

  const clearSession = useCallback(() => {
    localStorage.removeItem('2b_admin_token');
    localStorage.removeItem('2b_admin_user');
    setToken('');
    setUser(null);
  }, []);

  const loadUsers = useCallback(async () => {
    if (!token) return;
    try {
      const res = await adminFetchJson<{ users: AdminUser[] }>('/api/admin/users', token);
      if (res.status === 401) {
        clearSession();
        return;
      }
      if (res.ok && res.data?.users) {
        setUsers(res.data.users);
      }
    } catch {
      // keep existing UI state on transient network error
    }
  }, [clearSession, token]);

  useEffect(() => {
    const verifyToken = async () => {
      const storedToken = localStorage.getItem('2b_admin_token');
      const storedUser = localStorage.getItem('2b_admin_user');
      if (!storedToken || !storedUser) return;
      try {
        const res = await adminFetchJson<{ user?: AdminUser }>('/api/admin/me', storedToken);
        if (!res.ok) {
          clearSession();
        }
      } catch {
        clearSession();
      }
    };
    void verifyToken();
    void loadUsers();
  }, [clearSession, loadUsers]);

  if (!token || !user) {
    return (
      <AdminAuth
        onAuthenticated={(tok, usr) => {
          localStorage.setItem('2b_admin_token', tok);
          localStorage.setItem('2b_admin_user', JSON.stringify(usr));
          setToken(tok);
          setUser(usr);
        }}
        onBackToSite={onBackToSite}
      />
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'crm', label: 'Заявки', icon: <Users className="w-4 h-4" /> },
    { id: 'news', label: 'Новости', icon: <Newspaper className="w-4 h-4" /> },
    { id: 'courses', label: 'Курсы', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'faq', label: 'FAQ', icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'seo', label: 'SEO настройки', icon: <Globe className="w-4 h-4" /> },
    { id: 'socials', label: 'Соцсети', icon: <Share2 className="w-4 h-4" /> },
    { id: 'telegram', label: 'Telegram', icon: <Send className="w-4 h-4" /> },
    { id: 'users', label: 'Пользователи', icon: <Users className="w-4 h-4" /> },
    { id: 'content', label: 'Тексты сайта', icon: <FileText className="w-4 h-4" /> },
    { id: 'audit', label: 'Журнал аудита', icon: <ShieldAlert className="w-4 h-4" /> },
  ];

  const currentTabItem = navItems.find((item) => item.id === activeTab) || navItems[0];

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F8F8F6] text-[#14161F] flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-[#E2E2DC] p-4 sm:p-5 flex flex-col justify-between shrink-0 min-w-0">
        <div>
          <div className="pb-4 sm:pb-5 mb-4 sm:mb-5 border-b border-[#E2E2DC] flex items-center justify-between lg:block">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onBackToSite();
              }}
              className="inline-flex items-center px-3 py-2 rounded-lg bg-[#0A0A0A]"
            >
              <BrandLogo compact />
            </a>
            <div className="text-xs text-[#6C7280] mt-2">
              {user.name} · <span className="uppercase font-semibold">{user.role}</span>
            </div>
          </div>

          {/* Desktop sidebar navigation */}
          <nav className="hidden lg:flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={activeTab === item.id ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
                  activeTab === item.id
                    ? 'bg-[#14161F] text-white'
                    : 'text-[#4B505E] hover:bg-[#F1F1EE] hover:text-[#14161F]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          {/* Mobile dropdown / accordion navigation (< lg) */}
          <div className="block lg:hidden relative">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[#F1F1EE] hover:bg-[#E8E8E3] text-[#14161F] rounded-lg text-sm font-medium transition-colors border border-[#E2E2DC]"
              aria-expanded={isMobileMenuOpen}
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-[#14161F] shrink-0">{currentTabItem.icon}</span>
                <span className="truncate">{currentTabItem.label}</span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[#4B505E] transition-transform duration-200 shrink-0 ml-2 ${
                  isMobileMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isMobileMenuOpen && (
              <>
                {/* Backdrop to close menu */}
                <div
                  className="fixed inset-0 z-20 bg-black/10"
                  onClick={() => setIsMobileMenuOpen(false)}
                />
                <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-[#E2E2DC] py-1.5 z-30 max-h-[65vh] overflow-y-auto">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={activeTab === item.id ? 'page' : undefined}
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-left transition-colors ${
                        activeTab === item.id
                          ? 'bg-[#14161F] text-white'
                          : 'text-[#4B505E] hover:bg-[#F8F8F6] hover:text-[#14161F]'
                      }`}
                    >
                      <span className={activeTab === item.id ? 'text-white' : 'text-[#4B505E]'}>
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="pt-4 mt-4 border-t border-[#E2E2DC] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToSite}
            className="text-xs font-medium text-[#4B505E] hover:text-[#14161F] underline underline-offset-2"
          >
            На сайт
          </button>
          <button
            type="button"
            onClick={clearSession}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-red-50 rounded-md"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Выйти</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 w-full p-4 sm:p-6 lg:p-8 max-w-[1400px] overflow-x-hidden">
        {activeTab === 'crm' && <AdminCrmTab token={token} currentUser={user} users={users} />}
        {activeTab === 'news' && <AdminNewsTab token={token} />}
        {activeTab === 'courses' && <AdminCoursesTab token={token} />}
        {activeTab === 'faq' && <AdminFaqTab token={token} />}
        {activeTab === 'seo' && <AdminSeoTab token={token} currentUser={user} />}
        {activeTab === 'socials' && <AdminSocialsTab token={token} currentUser={user} />}
        {activeTab === 'telegram' && <AdminTelegramTab token={token} currentUser={user} />}
        {activeTab === 'users' && (
          <AdminUsersTab
            token={token}
            currentUser={user}
            users={users}
            onUsersReload={() => void loadUsers()}
          />
        )}
        {activeTab === 'content' && <AdminContentTab token={token} currentUser={user} />}
        {activeTab === 'audit' && <AdminAuditTab token={token} />}
      </main>
    </div>
  );
}

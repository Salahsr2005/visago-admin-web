import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  House, Briefcase, MapPin, FileText, Receipt, SignOut, List, X,
  GlobeHemisphereWest, UserPlus, MagnifyingGlass, Article,
  Bell, Question, Gear, Users, Clock, Buildings, ProjectorScreen, Wallet
} from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { getUser, logout, isSuperAdmin } from '@/lib/auth';
import { ClayCommandPalette } from '@/components/clay/ClayCommandPalette';

const navItems = [
  { title: 'لوحة القيادة', path: '/dashboard', icon: House },
  { title: 'إدارة الخدمات', path: '/services', icon: Briefcase },
  { title: 'الوجهات الدولية', path: '/destinations', icon: MapPin },
  { title: 'سجل الطلبات', path: '/applications', icon: FileText },
  { title: 'الدفتر المالي', path: '/receipts', icon: Receipt },
  { title: 'نظام التدوين', path: '/blog', icon: Article },
  { title: 'إدارة المسؤولين', path: '/admins', icon: Users },
  { title: 'سجلات التدقيق', path: '/audit-logs', icon: Clock },
];

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const user = getUser();
  const superAdmin = isSuperAdmin();

  const currentTitle = navItems.find((n) => location.pathname.startsWith(n.path))?.title
    || (location.pathname === '/register' ? 'إدارة الوصول' : 'مساحة العمل | VisaGo');

  return (
    <div className="flex h-screen overflow-hidden bg-[#FAFAFA] font-sans text-[#252423]" dir="rtl">
      <ClayCommandPalette />
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Corporate Dense Sidebar */}
      <aside
        className={cn(
          'fixed lg:relative z-50 h-full w-[250px] bg-[#FFFFFF] border-l border-[#E1DFDD] flex flex-col transition-transform duration-200 ease-in-out shrink-0',
          sidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="h-[48px] flex items-center justify-between px-4 border-b border-[#E1DFDD] bg-[#F8F8F8]">
          <div className="flex items-center gap-2">
            <GlobeHemisphereWest weight="fill" size={18} className="text-[#0078D4]" />
            <span className="text-[14px] font-bold tracking-tight text-[#005A9E]">فيزاغو <span className="font-normal opacity-70">للإدارة</span></span>
          </div>
          <button className="lg:hidden text-[#605E5C] hover:text-[#323130]" onClick={() => setSidebarOpen(false)}>
            <X weight="bold" size={16} />
          </button>
        </div>

        {/* Navigation Wrapper */}
        <div className="flex-1 overflow-y-auto py-4">
          <div className="px-4 mb-2">
             <div className="text-[10px] font-bold text-[#A19F9D] uppercase tracking-widest mb-1">القائمة الرئيسية</div>
          </div>
          <nav className="space-y-[2px] px-2">
            {navItems.map((item) => {
              const active = location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    'flex items-center gap-3 px-3 py-[8px] rounded-[4px] text-[13px] transition-colors',
                    active
                      ? 'bg-[#EDEBE9] font-bold text-[#323130] border-r-[3px] border-[#0078D4]'
                      : 'text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#323130] font-medium'
                  )}
                >
                  <item.icon weight={active ? "fill" : "regular"} size={18} className={active ? "text-[#0078D4]" : "text-[#605E5C]"} />
                  {item.title}
                </Link>
              );
            })}
            
            {superAdmin && (
              <>
                 <div className="px-4 mt-6 mb-2 border-t border-[#E1DFDD] pt-4">
                   <div className="text-[10px] font-bold text-[#A19F9D] uppercase tracking-widest mb-1">الضبط والصلاحيات</div>
                 </div>
                <Link
                  to="/register"
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    'flex items-center gap-3 px-3 py-[8px] rounded-[4px] text-[13px] transition-colors',
                    location.pathname === '/register'
                      ? 'bg-[#EDEBE9] font-bold text-[#323130] border-r-[3px] border-[#0078D4]'
                      : 'text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#323130] font-medium'
                  )}
                >
                  <UserPlus weight={location.pathname === '/register' ? "fill" : "regular"} size={18} />
                  إدارة المشرفين
                </Link>
                <Link
                  to="/companies"
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    'flex items-center gap-3 px-3 py-[8px] rounded-[4px] text-[13px] transition-colors',
                    location.pathname === '/companies'
                      ? 'bg-[#EDEBE9] font-bold text-[#323130] border-r-[3px] border-[#0078D4]'
                      : 'text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#323130] font-medium'
                  )}
                >
                  <Buildings weight={location.pathname === '/companies' ? "fill" : "regular"} size={18} />
                  إدارة الشركات
                </Link>
                <Link
                  to="/departments"
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    'flex items-center gap-3 px-3 py-[8px] rounded-[4px] text-[13px] transition-colors',
                    location.pathname === '/departments'
                      ? 'bg-[#EDEBE9] font-bold text-[#323130] border-r-[3px] border-[#0078D4]'
                      : 'text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#323130] font-medium'
                  )}
                >
                  <ProjectorScreen weight={location.pathname === '/departments' ? "fill" : "regular"} size={18} />
                  إدارة الأقسام
                </Link>
                <Link
                  to="/transactions"
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    'flex items-center gap-3 px-3 py-[8px] rounded-[4px] text-[13px] transition-colors',
                    location.pathname === '/transactions'
                      ? 'bg-[#EDEBE9] font-bold text-[#323130] border-r-[3px] border-[#0078D4]'
                      : 'text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#323130] font-medium'
                  )}
                >
                  <Wallet weight={location.pathname === '/transactions' ? "fill" : "regular"} size={18} />
                  المعاملات المالية
                </Link>
              </>
            )}
          </nav>
        </div>

        {/* User Identity Area */}
        <div className="h-[60px] border-t border-[#E1DFDD] flex items-center justify-between px-4 bg-[#F8F8F8] hover:bg-[#F3F2F1] transition-colors group">
          <div className="flex items-center gap-3">
             <div className="w-[32px] h-[32px] rounded-full bg-[#0078D4] flex items-center justify-center text-white text-[13px] font-bold shadow-sm">
               {user?.name?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
             </div>
             <div className="flex-1 min-w-0">
               <p className="text-[12px] font-bold text-[#323130] truncate leading-tight">{user?.name || user?.email}</p>
               <p className="text-[10px] text-[#605E5C] truncate">{user?.role === 'superadmin' ? 'مدير نظام' : 'محرر'}</p>
             </div>
          </div>
          <button onClick={logout} className="text-[#605E5C] hover:text-[#A4262C] transition-colors p-2 rounded-full hover:bg-white" title="تسجيل الخروج">
            <SignOut weight="bold" size={16} />
          </button>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#FAFAFA]">
        {/* Unified Application Header Bar */}
        <header className="h-[48px] bg-[#FFFFFF] border-b border-[#E1DFDD] flex items-center justify-between px-6 shrink-0 shadow-sm relative z-10 w-full">
          <div className="flex items-center gap-4">
            <button className="lg:hidden text-[#605E5C] hover:text-[#323130]" onClick={() => setSidebarOpen(true)}>
              <List weight="bold" size={18} />
            </button>
            <h1 className="text-[15px] font-bold text-[#323130]">{currentTitle}</h1>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Command Palette Trigger */}
            <button
              onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
              className="hidden sm:flex items-center justify-between px-3 py-1 lg:w-[240px] bg-[#F3F2F1] border border-[#edebe9] rounded-[4px] hover:border-[#C8C6C4] hover:bg-[#FFFFFF] transition-all cursor-text text-right"
            >
              <div className="flex items-center gap-2 text-[#605E5C]">
                 <MagnifyingGlass weight="bold" size={14} />
                 <span className="text-[12px] font-medium">البحث الشامل...</span>
              </div>
              <kbd className="text-[9px] bg-[#E1DFDD] text-[#323130] px-1.5 py-0.5 rounded-[2px] font-mono leading-none">⌘K</kbd>
            </button>

            {/* Global Actions */}
            <div className="h-[24px] border-r border-[#E1DFDD] mx-2" />
            <div className="flex items-center">
               <button className="w-[32px] h-[32px] flex items-center justify-center text-[#605E5C] hover:bg-[#F3F2F1] rounded-[4px] transition-colors relative" title="الإشعارات">
                  <Bell weight="bold" size={16} />
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#A4262C] rounded-full" />
               </button>
               <button className="w-[32px] h-[32px] flex items-center justify-center text-[#605E5C] hover:bg-[#F3F2F1] rounded-[4px] transition-colors" title="مركز المساعدة">
                  <Question weight="bold" size={16} />
               </button>
               <button className="w-[32px] h-[32px] flex items-center justify-center text-[#605E5C] hover:bg-[#F3F2F1] rounded-[4px] transition-colors" title="إعدادات المنظومة">
                  <Gear weight="bold" size={16} />
               </button>
            </div>
          </div>
        </header>

        {/* Dynamic Content Frame */}
        <main className="flex-1 overflow-auto p-6 bg-[#FAFAFA]">
          <div className="mx-auto max-w-[1400px]">
             {children}
          </div>
        </main>
      </div>
    </div>
  );
};

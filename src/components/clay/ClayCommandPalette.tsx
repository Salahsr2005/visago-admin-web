import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MagnifyingGlass, House, Briefcase, MapPin, FileText, Receipt,
  ArrowLeft, Command, X, Article
} from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import gsap from 'gsap';

interface SearchResult {
  id: string;
  type: 'page' | 'service' | 'destination' | 'application' | 'receipt' | 'blog';
  title: string;
  subtitle?: string;
  path: string;
  icon: React.ReactNode;
}

const staticPages: SearchResult[] = [
  { id: 'nav-dashboard', type: 'page', title: 'لوحة التحكم', subtitle: 'نظرة عامة والإحصائيات', path: '/dashboard', icon: <House weight="duotone" size={20} /> },
  { id: 'nav-services', type: 'page', title: 'الخدمات', subtitle: 'إدارة أنواع الخدمات', path: '/services', icon: <Briefcase weight="duotone" size={20} /> },
  { id: 'nav-destinations', type: 'page', title: 'الوجهات', subtitle: 'إدارة الوجهات', path: '/destinations', icon: <MapPin weight="duotone" size={20} /> },
  { id: 'nav-applications', type: 'page', title: 'الطلبات', subtitle: 'عرض وإدارة الطلبات', path: '/applications', icon: <FileText weight="duotone" size={20} /> },
  { id: 'nav-receipts', type: 'page', title: 'الإيصالات', subtitle: 'إدارة الإيصالات', path: '/receipts', icon: <Receipt weight="duotone" size={20} /> },
  { id: 'nav-blog', type: 'page', title: 'المدونة', subtitle: 'إدارة المقالات والأقسام', path: '/blog', icon: <Article weight="duotone" size={20} /> },
];

export const ClayCommandPalette: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>(staticPages);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(prev => !prev);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      if (panelRef.current) {
        gsap.fromTo(panelRef.current, { y: -20, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.25, ease: 'power3.out' });
      }
      if (overlayRef.current) {
        gsap.fromTo(overlayRef.current, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      }
    } else {
      setQuery('');
      setResults(staticPages);
      setSelectedIndex(0);
    }
  }, [open]);

  const searchDebounce = useRef<NodeJS.Timeout>();
  const handleSearch = useCallback((q: string) => {
    setQuery(q);
    setSelectedIndex(0);

    if (!q.trim()) { setResults(staticPages); return; }

    const filteredPages = staticPages.filter(p =>
      p.title.toLowerCase().includes(q.toLowerCase()) ||
      p.subtitle?.toLowerCase().includes(q.toLowerCase())
    );
    setResults(filteredPages);

    clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(async () => {
      setLoading(true);
      try {
        const [services, destinations, applications, blogPosts] = await Promise.allSettled([
          api.get('/service?active=true'),
          api.get('/destination?active=true'),
          api.get('/application'),
          api.get('/blogs/posts'),
        ]);

        const apiResults: SearchResult[] = [];

        if (services.status === 'fulfilled') {
          const svcList = Array.isArray(services.value) ? services.value : services.value?.data || [];
          svcList.filter((s: any) => s.name?.toLowerCase().includes(q.toLowerCase()) || s.slug?.toLowerCase().includes(q.toLowerCase()))
            .forEach((s: any) => apiResults.push({
              id: `svc-${s.id || s._id}`, type: 'service', title: s.name, subtitle: `خدمة • ${s.slug}`,
              path: '/services', icon: <Briefcase weight="duotone" size={20} className="text-blue-500" />
            }));
        }

        if (destinations.status === 'fulfilled') {
          const destList = Array.isArray(destinations.value) ? destinations.value : destinations.value?.data || [];
          destList.filter((d: any) => d.country?.toLowerCase().includes(q.toLowerCase()))
            .forEach((d: any) => apiResults.push({
              id: `dest-${d.id || d._id}`, type: 'destination', title: d.country,
              subtitle: `وجهة • ${d.serviceType?.name || ''}`,
              path: '/destinations', icon: <MapPin weight="duotone" size={20} className="text-purple-500" />
            }));
        }

        if (applications.status === 'fulfilled') {
          const appList = Array.isArray(applications.value) ? applications.value : applications.value?.data || [];
          appList.filter((a: any) => (a.refCode || a.referenceCode || '').toLowerCase().includes(q.toLowerCase()))
            .slice(0, 8)
            .forEach((a: any) => apiResults.push({
              id: `app-${a.id || a._id}`, type: 'application', title: a.refCode || a.referenceCode || 'بدون كود',
              subtitle: `طلب • ${a.status === 'approved' ? 'مقبول' : a.status === 'rejected' ? 'مرفوض' : 'معلق'}`,
              path: '/applications', icon: <FileText weight="duotone" size={20} className="text-green-500" />
            }));
        }

        if (blogPosts.status === 'fulfilled') {
          const postList = Array.isArray(blogPosts.value) ? blogPosts.value : blogPosts.value?.data || [];
          postList.filter((p: any) => p.title?.toLowerCase().includes(q.toLowerCase()) || p.slug?.toLowerCase().includes(q.toLowerCase()))
            .slice(0, 5)
            .forEach((p: any) => apiResults.push({
              id: `blog-${p.id || p._id}`, type: 'blog', title: p.title,
              subtitle: `مقال • ${p.category?.name || ''}`,
              path: '/blog', icon: <Article weight="duotone" size={20} className="text-orange-500" />
            }));
        }

        setResults([...filteredPages, ...apiResults]);
      } catch { }
      finally { setLoading(false); }
    }, 300);
  }, []);

  const handleSelect = (result: SearchResult) => {
    navigate(result.path);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex(i => Math.min(i + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && results[selectedIndex]) { handleSelect(results[selectedIndex]); }
  };

  if (!open) return null;

  const grouped = {
    pages: results.filter(r => r.type === 'page'),
    services: results.filter(r => r.type === 'service'),
    destinations: results.filter(r => r.type === 'destination'),
    applications: results.filter(r => r.type === 'application'),
    receipts: results.filter(r => r.type === 'receipt'),
    blog: results.filter(r => r.type === 'blog'),
  };

  const groupLabels: Record<string, string> = {
    pages: 'الصفحات', services: 'الخدمات', destinations: 'الوجهات',
    applications: 'الطلبات', receipts: 'الإيصالات', blog: 'المدونة',
  };

  let flatIndex = -1;

  return (
    <div ref={overlayRef} className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]" onClick={() => setOpen(false)}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        ref={panelRef}
        className="relative w-full max-w-[640px] mx-4 bg-clay-surface rounded-[28px] shadow-clay-card-elevated overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-6 py-4 border-b border-border">
          <MagnifyingGlass weight="duotone" size={22} className="clay-text-secondary shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => handleSearch(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="ابحث في الصفحات، الخدمات، الوجهات، الطلبات، المقالات..."
            className="flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            dir="rtl"
          />
          {loading && <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />}
          <div className="flex items-center gap-1 text-xs clay-text-secondary bg-clay-base px-2 py-1 rounded-lg shadow-clay-card-inset">
            <Command size={12} />K
          </div>
          <button onClick={() => setOpen(false)} className="clay-text-secondary hover:text-foreground">
            <X weight="bold" size={18} />
          </button>
        </div>

        <div className="max-h-[400px] overflow-y-auto py-2">
          {results.length === 0 ? (
            <div className="py-12 text-center clay-text-secondary">
              <MagnifyingGlass weight="duotone" size={32} className="mx-auto mb-3 opacity-40" />
              <p className="text-sm">لا توجد نتائج لـ "{query}"</p>
            </div>
          ) : (
            Object.entries(grouped).map(([group, items]) => {
              if (items.length === 0) return null;
              return (
                <div key={group}>
                  <div className="px-6 py-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider clay-text-secondary">{groupLabels[group]}</span>
                  </div>
                  {items.map(item => {
                    flatIndex++;
                    const idx = flatIndex;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(item)}
                        className={cn(
                          'w-full flex items-center gap-3 px-6 py-3 text-right transition-all duration-150',
                          idx === selectedIndex ? 'bg-primary/10' : 'hover:bg-clay-base/60'
                        )}
                      >
                        <div className="w-9 h-9 rounded-xl bg-clay-base shadow-clay-card-inset flex items-center justify-center shrink-0">
                          {item.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{item.title}</p>
                          {item.subtitle && <p className="text-xs clay-text-secondary truncate">{item.subtitle}</p>}
                        </div>
                        <ArrowLeft weight="bold" size={14} className="clay-text-secondary shrink-0" />
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        <div className="px-6 py-3 border-t border-border flex items-center gap-4 text-[11px] clay-text-secondary">
          <span className="flex items-center gap-1"><kbd className="bg-clay-base px-1.5 py-0.5 rounded shadow-clay-card-inset font-mono">↑↓</kbd> تنقل</span>
          <span className="flex items-center gap-1"><kbd className="bg-clay-base px-1.5 py-0.5 rounded shadow-clay-card-inset font-mono">↵</kbd> اختيار</span>
          <span className="flex items-center gap-1"><kbd className="bg-clay-base px-1.5 py-0.5 rounded shadow-clay-card-inset font-mono">Esc</kbd> إغلاق</span>
        </div>
      </div>
    </div>
  );
};

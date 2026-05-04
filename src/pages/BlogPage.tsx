import React, { useEffect, useState, useMemo } from 'react';
import {
  Plus, PencilSimple, Trash, Power, Tag, Folder, Article,
  ChatCircle, ImageIcon, MagnifyingGlass, CircleDashed, XCircle,
} from '@phosphor-icons/react';
import { api } from '@/lib/api';
import { showClayToast } from '@/components/clay/ClayToast';
import { cn } from '@/lib/utils';

type BlogTab = 'posts' | 'categories' | 'tags' | 'comments';

// ─── INTERFACES ───
interface BlogCategory {
  id?: string; _id?: string; name: string; slug: string; description?: string;
  colorHex?: string; icon?: string; sortOrder?: number; isActive?: boolean;
}
const emptyCategory: BlogCategory = { name: '', slug: '', description: '', colorHex: '#0078D4', icon: '', sortOrder: 0, isActive: true };

interface BlogTag { id?: string; _id?: string; name: string; slug: string; }
const emptyTag: BlogTag = { name: '', slug: '' };

interface BlogPost {
  id?: string; _id?: string; title: string; slug: string; categoryId?: string;
  content?: any; coverImage?: string; tagIds?: string[]; category?: any; tags?: any[];
  createdAt?: string; updatedAt?: string;
}

interface BlogComment {
  id?: string; _id?: string; postId?: string; content: string; userId?: string;
  user?: any; post?: any; createdAt?: string;
}

const getId = (item: any) => item?.id || item?._id || '';

const BlogPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<BlogTab>('posts');

  const tabs: { key: BlogTab; label: string; icon: React.ReactNode }[] = [
    { key: 'posts', label: 'المقالات', icon: <Article weight="fill" size={16} /> },
    { key: 'categories', label: 'الأقسام', icon: <Folder weight="fill" size={16} /> },
    { key: 'tags', label: 'الوسوم', icon: <Tag weight="fill" size={16} /> },
    { key: 'comments', label: 'التعليقات', icon: <ChatCircle weight="fill" size={16} /> },
  ];

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      
      {/* Top Action Bar */}
      <div className="flex items-center justify-between pb-2 border-b border-[#E1DFDD]">
         <div className="space-y-1">
            <h2 className="text-[20px] font-semibold text-[#323130] leading-tight">نظام إدارة المحتوى (CMS)</h2>
            <p className="text-[12px] text-[#605E5C]">التحكم في التدوينات والأقسام المعرفية</p>
         </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-[#E1DFDD] mb-4 overflow-x-auto hide-scrollbar">
         {tabs.map(t => (
            <button 
               key={t.key}
               onClick={() => setActiveTab(t.key)}
               className={cn(
                  "px-4 py-2 text-[12px] font-bold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap", 
                  activeTab === t.key ? "border-[#0078D4] text-[#0078D4]" : "border-transparent text-[#605E5C] hover:text-[#323130] hover:bg-[#F3F2F1]"
               )}
            >
               {t.icon}
               {t.label}
            </button>
         ))}
      </div>

      {/* Dynamic Tab Content */}
      <div className="min-h-[500px]">
         {activeTab === 'categories' && <CategoriesManager />}
         {activeTab === 'tags' && <TagsManager />}
         {activeTab === 'posts' && <PostsManager />}
         {activeTab === 'comments' && <CommentsManager />}
      </div>

    </div>
  );
};

// ─── 1. CATEGORIES MANAGER ───
const CategoriesManager = () => {
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<BlogCategory | null>(null);
  const [form, setForm] = useState(emptyCategory);
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.blogs.categories.getAll();
      setCategories(Array.isArray(data) ? data : data?.data || []);
    } catch { setCategories([]); }
    finally { setLoading(false); }
  };

  const filtered = useMemo(() => {
    let list = [...categories];
    if (search) list = list.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.slug.toLowerCase().includes(search.toLowerCase()));
    return list.sort((a,b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  }, [categories, search]);

  const openCreate = () => { setEditing(null); setForm(emptyCategory); setShowForm(true); };
  const openEdit = (c: BlogCategory) => { setEditing(c); setForm({ ...c }); setShowForm(true); };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editing) await api.blogs.categories.update(getId(editing), form);
      else await api.blogs.categories.create(form);
      showClayToast('success', 'تم حفظ التغييرات');
      setShowForm(false); load();
    } catch (err: any) { showClayToast('error', err.message); }
    finally { setSaving(false); }
  };

  const handleToggle = async (c: BlogCategory) => {
    try {
      await api.blogs.categories.toggle(getId(c));
      showClayToast('success', c.isActive ? 'تم التعطيل' : 'تم التفعيل');
      load();
    } catch (err: any) { showClayToast('error', err.message); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2">
         <div className="relative">
           <MagnifyingGlass size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-[#A19F9D]" />
           <input type="text" placeholder="بحث في الأقسام..." className="pr-8 pl-3 py-1.5 text-[12px] w-[240px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4] bg-[#FFFFFF]" value={search} onChange={e => setSearch(e.target.value)} />
         </div>
         <button onClick={openCreate} className="px-4 py-1.5 bg-[#0078D4] border border-[#0078D4] rounded-[2px] text-[12px] font-semibold text-white hover:bg-[#005A9E] transition-colors flex items-center gap-1"><Plus /> قسم جديد</button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] shadow-sm overflow-hidden">
         <table className="w-full text-right" dir="rtl">
            <thead className="bg-[#F3F2F1] border-b border-[#E1DFDD]">
               <tr>
                  <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase w-12 text-center">اللون</th>
                  <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase">الاسم الكامل</th>
                  <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase">المعرف التقني (Slug)</th>
                  <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase">الترتيب</th>
                  <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase text-left">الإجراءات</th>
               </tr>
            </thead>
            <tbody className="divide-y divide-[#EDEBE9]">
               {filtered.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-[#A19F9D] text-[12px] font-semibold">لا يوجد أقسام.</td></tr>
               ) : filtered.map(c => (
                  <tr key={getId(c)} className="hover:bg-[#F8F8F8] transition-colors">
                     <td className="py-2 px-4 text-center">
                        <div className="w-4 h-4 rounded-[2px] inline-block mt-1" style={{ background: c.colorHex || '#E1DFDD' }} />
                     </td>
                     <td className="py-2 px-4 text-[12px] font-bold text-[#323130]">{c.name} {(!c.isActive) && <span className="text-[10px] bg-[#FDE7E9] text-[#A4262C] font-semibold px-1 rounded mx-1">معطل</span>}</td>
                     <td className="py-2 px-4 text-[11px] font-mono text-[#605E5C]">{c.slug}</td>
                     <td className="py-2 px-4 text-[12px] text-[#605E5C]">{c.sortOrder}</td>
                     <td className="py-2 px-4 text-left">
                        <div className="flex items-center justify-end gap-2">
                           <button onClick={() => openEdit(c)} className="text-[#0078D4] hover:text-[#005A9E]"><PencilSimple size={16} /></button>
                           <button onClick={() => handleToggle(c)} className="text-[#605E5C] hover:text-[#323130]"><Power size={16} /></button>
                        </div>
                     </td>
                  </tr>
               ))}
            </tbody>
         </table>
      </div>

      {showForm && (
         <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] shadow-lg w-full max-w-[500px]">
               <div className="h-[48px] bg-[#F8F8F8] border-b border-[#E1DFDD] flex items-center justify-between px-4">
                  <h2 className="text-[14px] font-bold text-[#323130]">{editing ? 'تعديل قسم' : 'إنشاء قسم'}</h2>
                  <button onClick={() => setShowForm(false)} className="text-[#605E5C] hover:text-[#A4262C]"><XCircle size={16} /></button>
               </div>
               <div className="p-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1 col-span-2">
                        <label className="text-[12px] font-bold text-[#605E5C]">الاسم</label>
                        <input className="w-full px-3 py-1.5 text-[13px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.name} onChange={e => {
                           const v = e.target.value;
                           setForm(p => ({ ...p, name: v, ...(!editing ? { slug: v.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/gi, '') } : {})}));
                        }} />
                     </div>
                     <div className="space-y-1">
                        <label className="text-[12px] font-bold text-[#605E5C]">المعرف (Slug)</label>
                        <input className="w-full px-3 py-1.5 text-[13px] font-mono border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.slug} onChange={e => setForm(p => ({ ...p, slug: e.target.value }))} />
                     </div>
                     <div className="space-y-1">
                        <label className="text-[12px] font-bold text-[#605E5C]">اللون (Hex)</label>
                        <div className="flex gap-1">
                           <input type="color" className="w-8 h-8 p-0 border-0" value={form.colorHex} onChange={e => setForm(p => ({ ...p, colorHex: e.target.value }))} />
                           <input className="flex-1 px-3 py-1.5 text-[13px] font-mono border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.colorHex} onChange={e => setForm(p => ({ ...p, colorHex: e.target.value }))} />
                        </div>
                     </div>
                     <div className="space-y-1 col-span-2">
                        <label className="text-[12px] font-bold text-[#605E5C]">الترتيب</label>
                        <input type="number" className="w-full px-3 py-1.5 text-[13px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.sortOrder} onChange={e => setForm(p => ({ ...p, sortOrder: Number(e.target.value) }))} />
                     </div>
                  </div>
               </div>
               <div className="p-4 border-t border-[#E1DFDD] bg-[#F8F8F8] flex justify-end gap-2 text-left">
                  <button onClick={() => setShowForm(false)} className="px-4 py-1.5 bg-[#FFFFFF] border border-[#CCCCCC] rounded-[2px] text-[12px] font-semibold text-[#323130] hover:bg-[#F3F2F1]">إلغاء</button>
                  <button onClick={handleSave} disabled={saving} className="px-4 py-1.5 bg-[#0078D4] border border-[#0078D4] rounded-[2px] text-[12px] font-semibold text-white hover:bg-[#005A9E] disabled:bg-[#A19F9D] disabled:border-[#A19F9D]">{saving ? 'جاري الحفظ...' : 'تأكيد'}</button>
               </div>
            </div>
         </div>
      )}
    </div>
  );
};

// ─── 2. TAGS MANAGER ───
const TagsManager = () => {
  const [tags, setTags] = useState<BlogTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<BlogTag | null>(null);
  const [form, setForm] = useState(emptyTag);
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.blogs.tags.getAll();
      setTags(Array.isArray(data) ? data : data?.data || []);
    } catch { setTags([]); }
    finally { setLoading(false); }
  };

  const filtered = useMemo(() => {
    let list = [...tags];
    if (search) list = list.filter(t => t.name.toLowerCase().includes(search.toLowerCase()) || t.slug.toLowerCase().includes(search.toLowerCase()));
    return list;
  }, [tags, search]);

  const openCreate = () => { setEditing(null); setForm(emptyTag); setShowForm(true); };
  const openEdit = (t: BlogTag) => { setEditing(t); setForm({ ...t }); setShowForm(true); };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editing) await api.blogs.tags.update(getId(editing), form);
      else await api.blogs.tags.create(form);
      showClayToast('success', 'تم حفظ الوسم');
      setShowForm(false); load();
    } catch (err: any) { showClayToast('error', err.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (t: BlogTag) => {
    if (!confirm('تأكيد حذف الوسم؟')) return;
    try {
      await api.blogs.tags.delete(getId(t));
      showClayToast('success', 'تم الحذف');
      load();
    } catch (err: any) { showClayToast('error', err.message); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2">
         <div className="relative">
           <MagnifyingGlass size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-[#A19F9D]" />
           <input type="text" placeholder="بحث في الوسوم..." className="pr-8 pl-3 py-1.5 text-[12px] w-[240px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4] bg-[#FFFFFF]" value={search} onChange={e => setSearch(e.target.value)} />
         </div>
         <button onClick={openCreate} className="px-4 py-1.5 bg-[#107C10] border border-[#107C10] rounded-[2px] text-[12px] font-semibold text-white hover:bg-[#0B5A0B] transition-colors flex items-center gap-1"><Plus /> وسم جديد</button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
         {filtered.map(t => (
            <div key={getId(t)} className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] p-2 px-3 shadow-sm flex items-center justify-between group">
               <div>
                  <div className="text-[12px] font-bold text-[#323130] leading-none mb-1">{t.name}</div>
                  <div className="text-[10px] font-mono text-[#A19F9D] leading-none">{t.slug}</div>
               </div>
               <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(t)} className="text-[#0078D4] hover:text-[#005A9E]"><PencilSimple size={12} /></button>
                  <button onClick={() => handleDelete(t)} className="text-[#A4262C] hover:text-[#791818]"><Trash size={12} /></button>
               </div>
            </div>
         ))}
      </div>

      {showForm && (
         <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] shadow-lg w-full max-w-[400px]">
               <div className="h-[48px] bg-[#F8F8F8] border-b border-[#E1DFDD] flex items-center justify-between px-4">
                  <h2 className="text-[14px] font-bold text-[#323130]">{editing ? 'تعديل وسم' : 'إنشاء وسم'}</h2>
                  <button onClick={() => setShowForm(false)} className="text-[#605E5C] hover:text-[#A4262C]"><XCircle size={16} /></button>
               </div>
               <div className="p-4 space-y-4">
                  <div className="space-y-1">
                     <label className="text-[12px] font-bold text-[#605E5C]">اسم الوسم</label>
                     <input className="w-full px-3 py-1.5 text-[13px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.name} onChange={e => {
                        const v = e.target.value;
                        setForm(p => ({ ...p, name: v, ...(!editing ? { slug: v.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/gi, '') } : {})}));
                     }} />
                  </div>
                  <div className="space-y-1">
                     <label className="text-[12px] font-bold text-[#605E5C]">المعرف (Slug)</label>
                     <input className="w-full px-3 py-1.5 text-[13px] font-mono border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.slug} onChange={e => setForm(p => ({ ...p, slug: e.target.value }))} />
                  </div>
               </div>
               <div className="p-4 border-t border-[#E1DFDD] bg-[#F8F8F8] flex justify-end gap-2 text-left">
                  <button onClick={() => setShowForm(false)} className="px-4 py-1.5 bg-[#FFFFFF] border border-[#CCCCCC] rounded-[2px] text-[12px] font-semibold text-[#323130] hover:bg-[#F3F2F1]">إلغاء</button>
                  <button onClick={handleSave} disabled={saving} className="px-4 py-1.5 bg-[#107C10] border border-[#107C10] rounded-[2px] text-[12px] font-semibold text-white hover:bg-[#0B5A0B] disabled:bg-[#A19F9D] disabled:border-[#A19F9D]">{saving ? 'حفظ...' : 'تأكيد'}</button>
               </div>
            </div>
         </div>
      )}
    </div>
  );
};

// ─── 3. POSTS MANAGER ───
const emptyPost: BlogPost = { title: '', slug: '', categoryId: '', content: '', coverImage: '', tagIds: [] };

const PostsManager = () => {
   const [posts, setPosts] = useState<BlogPost[]>([]);
   const [categories, setCategories] = useState<BlogCategory[]>([]);
   const [loading, setLoading] = useState(true);
   const [showForm, setShowForm] = useState(false);
   const [editing, setEditing] = useState<BlogPost | null>(null);
   const [form, setForm] = useState<BlogPost>(emptyPost);
   const [saving, setSaving] = useState(false);

   useEffect(() => { load(); }, []);
   const load = async () => {
      setLoading(true);
      try { 
        const [postsRes, catsRes] = await Promise.all([
          api.blogs.posts.getAll(),
          api.blogs.categories.getAll()
        ]);
        setPosts(Array.isArray(postsRes) ? postsRes : postsRes?.data || []);
        setCategories(Array.isArray(catsRes) ? catsRes : catsRes?.data || []);
      }
      catch { setPosts([]); } finally { setLoading(false); }
   };

   const openCreate = () => { setEditing(null); setForm(emptyPost); setShowForm(true); };
   const openEdit = (p: BlogPost) => { 
      setEditing(p); 
      setForm({ 
        ...p,
        categoryId: p.categoryId || (p as any).category?.id || (p as any).category?._id || ''
      }); 
      setShowForm(true); 
   };

   const handleSave = async () => {
      if (!form.title || !form.slug) {
        showClayToast('warning', 'العنوان والمعرف حقول مطلوبة');
        return;
      }
      setSaving(true);
      try {
         // The backend expects multipart/form-data for posts
         const formData = new FormData();
         formData.append('title', form.title);
         formData.append('slug', form.slug);
         formData.append('categoryId', form.categoryId || '');
         
         // If content is a string, we might need to wrap it in an array/object if the backend expects JSON-in-string
         // But the Postman doc shows a stringified array. For now, let's try sending it as is, 
         // but if it's supposed to be JSON, we should probably wrap it.
         // Given the error "Unexpected token 'A'", it's likely the backend tries to JSON.parse(content)
         // So we MUST send a valid JSON string even for plain text.
         const contentValue = JSON.stringify([{ type: 'paragraph', children: [{ text: form.content }] }]);
         formData.append('content', contentValue);
         
         if (form.coverImage) {
            // Check if it's a file or a URL
            if (typeof form.coverImage !== 'string') {
               formData.append('coverImage', form.coverImage);
            } else {
               formData.append('coverImage', form.coverImage);
            }
         }
         
         if (form.tagIds && form.tagIds.length > 0) {
            formData.append('tagIds', JSON.stringify(form.tagIds));
         }

         if (editing) {
            await api.upload(`/blogs/posts/${getId(editing)}`, formData, 'PATCH');
         } else {
            await api.upload('/blogs/posts', formData, 'POST');
         }
         
         showClayToast('success', 'تم الحفظ بنجاح');
         setShowForm(false); load();
      } catch (err: any) { 
         showClayToast('error', err?.message || 'حدث خطأ أثناء الحفظ'); 
      }
      finally { setSaving(false); }
   };

   const handleDelete = async (p: BlogPost) => {
      if (!confirm('تأكيد حذف هذه التدوينة؟')) return;
      try {
         await api.blogs.posts.delete(getId(p));
         showClayToast('success', 'تم الحذف');
         load();
      } catch (err: any) { showClayToast('error', err?.message || 'Error occurred'); }
   };

   return (
      <div className="space-y-4">
         <div className="flex items-center justify-between pb-2">
            <h3 className="text-[14px] font-bold text-[#323130]">إدارة التدوينات النشطة</h3>
            <button onClick={openCreate} className="px-4 py-1.5 bg-[#0078D4] border border-[#0078D4] rounded-[2px] text-[12px] font-semibold text-white hover:bg-[#005A9E] transition-colors flex items-center gap-1"><Plus /> تدوينة جديدة</button>
         </div>
         {loading ? <div className="text-[12px] text-[#A19F9D]">جاري تحميل التدوينات...</div> : (
         <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] shadow-sm overflow-hidden">
            <table className="w-full text-right" dir="rtl">
               <thead className="bg-[#F3F2F1] border-b border-[#E1DFDD]">
                  <tr>
                     <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase w-16">غلاف</th>
                     <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase">العنوان</th>
                     <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase">القسم الإداري</th>
                     <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase text-left">التاريخ</th>
                     <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase text-left w-20">إجراءات</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-[#EDEBE9]">
                  {posts.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-[12px] text-[#A19F9D]">لا توجد تدوينات.</td></tr>}
                  {posts.map(p => (
                     <tr key={getId(p)} className="hover:bg-[#F8F8F8] transition-colors">
                        <td className="py-2 px-4">{p.coverImage ? <img src={p.coverImage} className="w-8 h-8 object-cover rounded-[2px] border border-[#E1DFDD]" alt="" /> : <div className="w-8 h-8 bg-[#F3F2F1] rounded-[2px] border border-[#E1DFDD] flex items-center justify-center"><ImageIcon size={14} className="text-[#A19F9D]" /></div>}</td>
                        <td className="py-2 px-4 text-[12px] font-bold text-[#323130]">{p.title}</td>
                        <td className="py-2 px-4">
                           <span className="text-[10px] bg-[#E1F1FF] text-[#0078D4] px-2 py-0.5 rounded font-bold">
                              {p.category?.name || categories.find(c => getId(c) === p.categoryId)?.name || 'غير مصنف'}
                           </span>
                        </td>
                        <td className="py-2 px-4 text-[11px] text-[#605E5C] text-left">{new Date(p.createdAt || new Date()).toLocaleDateString('ar-DZ')}</td>
                        <td className="py-2 px-4 text-left">
                           <div className="flex items-center justify-end gap-2">
                              <button onClick={() => openEdit(p)} className="text-[#0078D4] hover:text-[#005A9E]"><PencilSimple size={16} /></button>
                              <button onClick={() => handleDelete(p)} className="text-[#A4262C] hover:text-[#791818]"><Trash size={16} /></button>
                           </div>
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>
         )}

         {showForm && (
         <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] shadow-lg w-full max-w-[650px] animate-in zoom-in-95 duration-200">
               <div className="h-[48px] bg-[#F8F8F8] border-b border-[#E1DFDD] flex items-center justify-between px-4">
                  <h2 className="text-[14px] font-bold text-[#323130]">{editing ? 'تعديل تدوينة' : 'إنشاء تدوينة جديدة'}</h2>
                  <button onClick={() => setShowForm(false)} className="text-[#605E5C] hover:text-[#A4262C] transition-colors"><XCircle size={20} weight="fill" /></button>
               </div>
               <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1 col-span-2">
                       <label className="text-[12px] font-bold text-[#605E5C]">العنوان الرئيسي</label>
                       <input className="w-full px-3 py-1.5 text-[13px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.title} onChange={e => { 
                          const v = e.target.value; 
                          setForm(p => ({ ...p, title: v, ...(!editing ? { slug: v.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/gi, '') } : {})})); 
                       }} />
                    </div>
                    <div className="space-y-1">
                       <label className="text-[12px] font-bold text-[#605E5C]">المعرف (Slug)</label>
                       <input className="w-full px-3 py-1.5 text-[13px] font-mono border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.slug} onChange={e => setForm(p => ({ ...p, slug: e.target.value }))} />
                    </div>
                    <div className="space-y-1">
                       <label className="text-[12px] font-bold text-[#605E5C]">القسم</label>
                       <select className="w-full px-3 py-1.5 text-[13px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.categoryId} onChange={e => setForm(p => ({ ...p, categoryId: e.target.value }))}>
                          <option value="">اختر قسماً...</option>
                          {categories.map(c => <option key={getId(c)} value={getId(c)}>{c.name}</option>)}
                       </select>
                    </div>
                  </div>
                  <div className="space-y-1">
                     <label className="text-[12px] font-bold text-[#605E5C]">صورة الغلاف</label>
                     <div className="flex items-center gap-4">
                        <div className="w-20 h-20 bg-[#F3F2F1] rounded-[2px] border border-[#E1DFDD] flex items-center justify-center overflow-hidden shrink-0">
                           {form.coverImage ? (
                              <img 
                                 src={typeof form.coverImage === 'string' ? form.coverImage : URL.createObjectURL(form.coverImage)} 
                                 className="w-full h-full object-cover" 
                                 alt="Preview" 
                              />
                           ) : (
                              <ImageIcon size={24} className="text-[#A19F9D]" />
                           )}
                        </div>
                        <div className="flex-1 space-y-2">
                           <input 
                              type="file" 
                              accept="image/*"
                              className="hidden" 
                              id="cover-upload"
                              onChange={e => {
                                 const file = e.target.files?.[0];
                                 if (file) setForm(p => ({ ...p, coverImage: file }));
                              }}
                           />
                           <label 
                              htmlFor="cover-upload" 
                              className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#FFFFFF] border border-[#CCCCCC] rounded-[2px] text-[12px] font-semibold text-[#323130] hover:bg-[#F3F2F1] cursor-pointer"
                           >
                              <Plus size={14} /> اختر صورة
                           </label>
                           <p className="text-[10px] text-[#605E5C]">يمكنك رفع صورة JPG أو PNG (الحد الأقصى 2 ميجابايت)</p>
                        </div>
                     </div>
                  </div>
                  <div className="space-y-1">
                     <label className="text-[12px] font-bold text-[#605E5C]">محتوى التدوينة</label>
                     <textarea rows={8} className="w-full px-3 py-1.5 text-[13px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4] resize-none" value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} placeholder="اكتب محتوى التدوينة هنا..." />
                  </div>
               </div>
               <div className="p-4 border-t border-[#E1DFDD] bg-[#F8F8F8] flex justify-end gap-2 text-left">
                  <button onClick={() => setShowForm(false)} className="px-5 py-1.5 bg-[#FFFFFF] border border-[#CCCCCC] rounded-[2px] text-[12px] font-semibold text-[#323130] hover:bg-[#F3F2F1]">إلغاء</button>
                  <button onClick={handleSave} disabled={saving} className="px-6 py-1.5 bg-[#0078D4] border border-[#0078D4] rounded-[2px] text-[12px] font-semibold text-white hover:bg-[#005A9E] disabled:bg-[#A19F9D] shadow-sm">{saving ? 'جاري الحفظ...' : 'حفظ التدوينة'}</button>
               </div>
            </div>
         </div>
         )}
      </div>
   );
};

// ─── 4. COMMENTS MANAGER (Placeholder) ───
const CommentsManager = () => {
   return (
      <div className="flex items-center justify-center h-48 border border-[#E1DFDD] bg-[#FFFFFF] rounded-[2px]">
         <div className="text-[12px] font-semibold text-[#A19F9D]">وحدة التعليقات قيد التطوير والصيانة الإدارية...</div>
      </div>
   );
};

export default BlogPage;

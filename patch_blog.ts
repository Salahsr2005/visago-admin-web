import fs from 'fs';

const p = '/Users/salah/Desktop/Real_World_Projects/VisaGo/visago-admin-portal-main/src/pages/BlogPage.tsx';
let content = fs.readFileSync(p, 'utf8');

const regex = /\/\/ ─── 3\. POSTS MANAGER[\s\S]*?export default BlogPage;/m;

const replacement = `// ─── 3. POSTS MANAGER ───
const emptyPost = { title: '', slug: '', categoryId: '', content: '', coverImage: '', tagIds: [] };

const PostsManager = () => {
   const [posts, setPosts] = useState<any[]>([]);
   const [loading, setLoading] = useState(true);
   const [showForm, setShowForm] = useState(false);
   const [editing, setEditing] = useState<any | null>(null);
   const [form, setForm] = useState<any>(emptyPost);
   const [saving, setSaving] = useState(false);

   useEffect(() => { load(); }, []);
   const load = async () => {
      setLoading(true);
      try { const data = await api.get('/blogs/posts'); setPosts(Array.isArray(data) ? data : data?.data || []); }
      catch { setPosts([]); } finally { setLoading(false); }
   };

   const openCreate = () => { setEditing(null); setForm(emptyPost); setShowForm(true); };
   const openEdit = (p: any) => { setEditing(p); setForm({ ...p }); setShowForm(true); };

   const handleSave = async () => {
      setSaving(true);
      try {
         if (editing) await api.patch(\`/blogs/posts/\${getId(editing)}\`, form);
         else await api.post('/blogs/posts', form);
         showClayToast('success', 'تم الحفظ بنجاح');
         setShowForm(false); load();
      } catch (err: any) { showClayToast('error', err?.message || 'Error occurred'); }
      finally { setSaving(false); }
   };

   const handleDelete = async (p: any) => {
      if (!confirm('تأكيد الحذف؟')) return;
      try {
         await api.delete(\`/blogs/posts/\${getId(p)}\`);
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
                     <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase text-left">التاريخ</th>
                     <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase text-left">إجراءات</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-[#EDEBE9]">
                  {posts.length === 0 && <tr><td colSpan={4} className="py-6 text-center text-[12px] text-[#A19F9D]">لا توجد تدوينات.</td></tr>}
                  {posts.map(p => (
                     <tr key={getId(p)} className="hover:bg-[#F8F8F8] transition-colors">
                        <td className="py-2 px-4">{p.coverImage ? <img src={p.coverImage} className="w-8 h-8 object-cover rounded-[2px] border border-[#E1DFDD]" alt="" /> : <div className="w-8 h-8 bg-[#F3F2F1] rounded-[2px] border border-[#E1DFDD] flex items-center justify-center"><ImageIcon size={14} className="text-[#A19F9D]" /></div>}</td>
                        <td className="py-2 px-4 text-[12px] font-bold text-[#323130]">{p.title}</td>
                        <td className="py-2 px-4 text-[11px] text-[#605E5C] text-left">{new Date(p.createdAt || new Date()).toLocaleDateString('ar-DZ')}</td>
                        <td className="py-2 px-4 text-left">
                           <div className="flex items-center justify-end gap-2">
                              <button onClick={() => openEdit(p)} className="text-[#0078D4] hover:text-[#005A9E]"><PencilSimple size={14} /></button>
                              <button onClick={() => handleDelete(p)} className="text-[#A4262C] hover:text-[#791818]"><Trash size={14} /></button>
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
            <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] shadow-lg w-full max-w-[600px]">
               <div className="h-[48px] bg-[#F8F8F8] border-b border-[#E1DFDD] flex items-center justify-between px-4">
                  <h2 className="text-[14px] font-bold text-[#323130]">{editing ? 'تعديل تدونية' : 'تدوينة جديدة'}</h2>
                  <button onClick={() => setShowForm(false)} className="text-[#605E5C] hover:text-[#A4262C]"><XCircle size={16} /></button>
               </div>
               <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
                  <div className="space-y-1">
                     <label className="text-[12px] font-bold text-[#605E5C]">العنوان</label>
                     <input className="w-full px-3 py-1.5 text-[13px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.title} onChange={e => { const v = e.target.value; setForm(p => ({ ...p, title: v, ...(!editing ? { slug: v.toLowerCase().replace(/\\s+/g, '-').replace(/[^a-z0-9-]/gi, '') } : {})})); }} />
                  </div>
                  <div className="space-y-1">
                     <label className="text-[12px] font-bold text-[#605E5C]">المعرف (Slug)</label>
                     <input className="w-full px-3 py-1.5 text-[13px] font-mono border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.slug} onChange={e => setForm(p => ({ ...p, slug: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                     <label className="text-[12px] font-bold text-[#605E5C]">المحتوى</label>
                     <textarea rows={5} className="w-full px-3 py-1.5 text-[13px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} />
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

const CommentsManager = () => {
   return (
      <div className="flex items-center justify-center h-48 border border-[#E1DFDD] bg-[#FFFFFF] rounded-[2px]">
         <div className="text-[12px] font-semibold text-[#A19F9D]">وحدة التعليقات قيد التطوير والصيانة الإدارية...</div>
      </div>
   );
};

export default BlogPage;
`

content = content.replace(regex, replacement);
fs.writeFileSync(p, content, 'utf8');
console.log('done')

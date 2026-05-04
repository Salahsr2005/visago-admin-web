import React, { useEffect, useState, useMemo } from 'react';
import {
  Receipt, CheckCircle, XCircle, FileText, MagnifyingGlass
} from '@phosphor-icons/react';
import { api } from '@/lib/api';
import { showClayToast } from '@/components/clay/ClayToast';
import { cn, getAbsoluteImageUrl } from '@/lib/utils';

// --- Arabic Dictionaries ---
const statusLabels: Record<string, string> = { pending: 'قيد المعالجة', verified: 'مُعتمد (مُحقق)', rejected: 'مرفوض' };
const statusColors: Record<string, string> = { pending: '#0078D4', verified: '#107C10', rejected: '#A4262C' };
const statusBg: Record<string, string> = { pending: '#E1DFDD', verified: '#DFF6DD', rejected: '#FDE7E9' };

const ReceiptsPage: React.FC = () => {
  const [receipts, setReceipts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any | null>(null);
  const [rejectModal, setRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => { loadReceipts(); }, []);

  const loadReceipts = async () => {
    try {
      const data = await api.get('/receipt').catch(() => []);
      setReceipts(Array.isArray(data) ? data : data?.data || []);
    } catch { setReceipts([]); }
    finally { setLoading(false); }
  };

  const filtered = useMemo(() => {
    let list = [...receipts];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(r =>
        (r.id || r._id || '').toLowerCase().includes(q) ||
        (r.applicationId || '').toLowerCase().includes(q) ||
        (r.application?.refCode || '').toLowerCase().includes(q) ||
        (r.status || '').toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    return list;
  }, [receipts, search]);

  const handleVerify = async (r: any) => {
    const id = r.id || r._id;
    setActionLoading(id);
    try {
      await api.patch(`/receipt/${id}`, { status: 'verified' });
      showClayToast('success', 'تم اعتماد الإيصال بنجاح');
      loadReceipts();
      if (selected && (selected.id || selected._id) === id) setSelected(null);
    } catch (err: any) { showClayToast('error', err.message); }
    finally { setActionLoading(''); }
  };

  const handleReject = async () => {
    if (!selected) return;
    const id = selected.id || selected._id;
    setActionLoading(id);
    try {
      await api.patch(`/receipt/${id}`, { status: 'rejected', rejectionReason });
      showClayToast('success', 'تم رفض وتسجيل سبب الإيصال');
      setRejectModal(false);
      setRejectionReason('');
      loadReceipts();
      setSelected(null);
    } catch (err: any) { showClayToast('error', err.message); }
    finally { setActionLoading(''); }
  };

  const stats = useMemo(() => {
     const totalRev = receipts.filter(r => r.status === 'verified').reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
     const pendingCnt = receipts.filter(r => r.status === 'pending').length;
     const verifiedCnt = receipts.filter(r => r.status === 'verified').length;
     return { totalRev, pendingCnt, verifiedCnt };
  }, [receipts]);

  // --- DETAIL VIEW (Financial Detail) ---
  if (selected && !rejectModal) {
    const dId = selected.id || selected._id;

    return (
      <div className="space-y-4 animate-in fade-in duration-300">
         {/* Top Action Bar */}
         <div className="flex items-center justify-between pb-2 border-b border-[#E1DFDD]">
            <div className="flex items-center gap-4">
               <button onClick={() => setSelected(null)} className="text-[12px] font-semibold text-[#0078D4] hover:underline">العودة للدفتر المالي</button>
               <span className="text-[#E1DFDD]">|</span>
               <div className="space-y-0.5">
                  <h2 className="text-[18px] font-semibold text-[#323130] leading-tight flex items-center gap-2">
                     تفاصيل الإيصال: <span className="font-mono text-[#0078D4] pr-2">{dId.slice(-8)}</span>
                  </h2>
               </div>
            </div>
            <div className="flex items-center gap-2">
               {selected.status === 'pending' && (
                  <>
                    <button onClick={() => handleVerify(selected)} disabled={actionLoading === dId} className="px-4 py-1.5 bg-[#107C10] border border-[#107C10] rounded-[2px] text-[12px] font-semibold text-white hover:bg-[#0B5A0B] transition-colors flex items-center gap-1">اعتماد مالي</button>
                    <button onClick={() => setRejectModal(true)} disabled={actionLoading === dId} className="px-4 py-1.5 bg-[#FFFFFF] border border-[#A4262C] rounded-[2px] text-[12px] font-semibold text-[#A4262C] hover:bg-[#FDE7E9] transition-colors flex items-center gap-1">رفض السند</button>
                  </>
               )}
            </div>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1 space-y-4">
               <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] p-4 shadow-sm">
                  <p className="text-[11px] text-[#605E5C] uppercase font-semibold mb-1">المبلغ المسجل</p>
                  <p className="text-[24px] font-semibold text-[#323130] leading-none">{selected.amount ? Number(selected.amount).toLocaleString('ar-DZ') : '—'} <span className="text-[12px] text-[#605E5C] font-normal">DZD</span></p>
               </div>
               <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] p-4 shadow-sm">
                  <p className="text-[11px] text-[#605E5C] uppercase font-semibold mb-1">الوضعية المحاسبية</p>
                  <div className="mt-2">
                     <span className={cn("inline-flex items-center justify-center px-2 py-0.5 text-[11px] font-bold rounded-[2px]", "bg-[var(--bg)] text-[var(--text)]")} style={{ '--bg': statusBg[selected.status], '--text': statusColors[selected.status] } as any}>
                        {statusLabels[selected.status] || selected.status}
                     </span>
                  </div>
               </div>
               <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] p-4 shadow-sm">
                  <p className="text-[11px] text-[#605E5C] uppercase font-semibold mb-1">تاريخ العملية</p>
                  <p className="text-[14px] font-semibold text-[#323130] leading-none">{new Date(selected.createdAt).toLocaleString('ar-DZ')}</p>
               </div>
            </div>

            <div className="md:col-span-2">
               <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] shadow-sm flex flex-col h-full">
                  <div className="px-4 py-3 border-b border-[#E1DFDD] bg-[#F8F8F8] flex items-center justify-between">
                     <h3 className="text-[13px] font-semibold text-[#323130] flex items-center gap-2"><FileText size={16}/> بيانات السند التفصيلية</h3>
                  </div>
                  <div className="p-4 grid grid-cols-2 gap-x-8 gap-y-4">
                     <div className="col-span-2">
                        <div className="text-[11px] text-[#605E5C] uppercase font-semibold mb-1">مرجع الطلب المرتبط</div>
                        <div className="text-[13px] font-mono text-[#0078D4] font-bold">{selected.applicationId || selected.application?.refCode || 'بدون إحالة'}</div>
                     </div>
                     {selected.imageUrl ? (
                        <div className="col-span-2 pt-4 border-t border-[#EDEBE9]">
                           <div className="text-[11px] text-[#605E5C] uppercase font-semibold mb-2 flex items-center justify-between">
                              <span>المرفق الضوئي للإيصال</span>
                              <a href={getAbsoluteImageUrl(selected.imageUrl)} target="_blank" rel="noreferrer" className="text-[#0078D4] hover:underline">تحميل</a>
                           </div>
                           <div className="border border-[#E1DFDD] rounded-[2px] overflow-hidden bg-[#F3F2F1] flex items-center justify-center min-h-[200px]">
                              <img src={getAbsoluteImageUrl(selected.imageUrl)} alt="وصل الدفع" className="max-w-full h-auto max-h-[400px] object-contain" />
                           </div>
                        </div>
                     ) : (
                        <div className="col-span-2 pt-4 text-[12px] text-[#A19F9D] italic border-t border-[#EDEBE9]">لا يتوفر مرفق ضوئي لهذا السند.</div>
                     )}
                     {selected.rejectionReason && (
                        <div className="col-span-2 pt-4 border-t border-[#EDEBE9]">
                           <div className="text-[11px] text-[#A4262C] uppercase font-semibold mb-1">سبب الرفض المسجل</div>
                           <div className="text-[13px] text-[#323130] bg-[#FDE7E9] p-3 rounded-[2px] border border-[#A4262C]/20">{selected.rejectionReason}</div>
                        </div>
                     )}
                  </div>
               </div>
            </div>
         </div>
      </div>
    );
  }

  // --- REJECT MODAL ---
  if (rejectModal && selected) {
     return (
        <div className="space-y-4 animate-in fade-in duration-300">
           <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] shadow-sm max-w-[500px] mx-auto mt-10">
              <div className="h-[48px] bg-[#FDE7E9] border-b border-[#A4262C]/20 flex items-center justify-between px-4 shrink-0">
                 <h2 className="text-[14px] font-bold text-[#A4262C] flex items-center gap-2"><XCircle weight="fill" size={16}/> تسجيل سبب الرفض</h2>
              </div>
              <div className="p-6 space-y-4">
                 <div>
                    <label className="text-[12px] font-semibold text-[#323130] block mb-1">سبب الرفض المحاسبي/الإداري</label>
                    <textarea 
                       className="w-full px-3 py-2 text-[13px] border border-[#CCCCCC] rounded-[2px] focus:border-[#0078D4] outline-none min-h-[100px]" 
                       placeholder="أدخل مبرر الرفض الواضح لإرساله للمستخدم..." 
                       value={rejectionReason} 
                       onChange={e => setRejectionReason(e.target.value)} 
                    />
                 </div>
              </div>
              <div className="p-4 border-t border-[#E1DFDD] bg-[#F8F8F8] flex justify-end gap-2">
                 <button onClick={() => { setRejectModal(false); setRejectionReason(''); }} className="px-4 py-1.5 bg-[#FFFFFF] border border-[#CCCCCC] rounded-[2px] text-[12px] font-semibold text-[#323130] hover:bg-[#F3F2F1] transition-colors">إلغاء</button>
                 <button 
                   onClick={handleReject} 
                   disabled={actionLoading !== '' || !rejectionReason.trim()}
                   className="px-4 py-1.5 bg-[#A4262C] border border-[#A4262C] rounded-[2px] text-[12px] font-semibold text-white hover:bg-[#791818] transition-colors disabled:bg-[#A19F9D] disabled:border-[#A19F9D]"
                 >
                   تأكيد الرفض
                 </button>
              </div>
           </div>
        </div>
     );
  }

  // --- LISTING VIEW OVERHAUL (Financial Ledger) ---
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      
      {/* Top Action Bar */}
      <div className="flex items-center justify-between pb-2 border-b border-[#E1DFDD]">
         <div className="space-y-1">
            <h2 className="text-[20px] font-semibold text-[#323130] leading-tight">الدفتر المالي (الإيصالات)</h2>
            <p className="text-[12px] text-[#605E5C]">معاينة وتدقيق الحوالات المالية للطلبات</p>
         </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
         <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] p-3 shadow-sm border-r-2 border-r-[#0078D4] flex justify-between items-center">
            <div>
               <p className="text-[10px] uppercase font-bold text-[#605E5C] mb-1">في انتظار التدقيق</p>
               <p className="text-[18px] font-semibold text-[#323130] leading-none">{stats.pendingCnt}</p>
            </div>
            <Receipt size={24} weight="duotone" className="text-[#0078D4]" />
         </div>
         <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] p-3 shadow-sm border-r-2 border-r-[#107C10] flex justify-between items-center">
            <div>
               <p className="text-[10px] uppercase font-bold text-[#605E5C] mb-1">تم التحصيل</p>
               <p className="text-[18px] font-semibold text-[#323130] leading-none">{stats.verifiedCnt}</p>
            </div>
            <CheckCircle size={24} weight="duotone" className="text-[#107C10]" />
         </div>
         <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] p-3 shadow-sm border-r-2 border-r-[#107C10] flex justify-between items-center">
            <div>
               <p className="text-[10px] uppercase font-bold text-[#605E5C] mb-1">إجمالي الإيرادات المؤكدة</p>
               <p className="text-[18px] font-semibold text-[#323130] leading-none">{stats.totalRev.toLocaleString('ar-DZ')} DZD</p>
            </div>
         </div>
      </div>

      <div className="flex items-center gap-4 border-b border-[#E1DFDD] mb-4 pb-2">
         <div className="relative">
           <MagnifyingGlass size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-[#A19F9D]" />
           <input 
             type="text" 
             placeholder="بحث برقم المرجع أو الإيصال..." 
             className="pr-8 pl-3 py-1.5 text-[12px] w-[300px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4] bg-[#FFFFFF] font-medium"
             value={search} onChange={e => setSearch(e.target.value)}
           />
         </div>
      </div>

      {loading ? (
         <div className="flex items-center justify-center h-48 text-[#A19F9D] text-[12px] font-semibold">جاري سحب الدفتر...</div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E1DFDD] rounded-[2px] shadow-sm overflow-hidden">
           <table className="w-full text-right" dir="rtl">
              <thead className="bg-[#F3F2F1] border-b border-[#E1DFDD]">
                 <tr>
                    <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase tracking-wider w-[120px]">معرف الإيصال</th>
                    <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase tracking-wider">مرجع الطلب</th>
                    <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase tracking-wider w-[180px]">المبلغ المصرح</th>
                    <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase tracking-wider w-[140px]">الوضعية المحاسبية</th>
                    <th className="py-2.5 px-4 text-[11px] font-bold text-[#605E5C] uppercase tracking-wider text-left">التاريخ والتوقيت</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-[#EDEBE9]">
                 {filtered.length === 0 ? (
                    <tr>
                       <td colSpan={5} className="py-8 text-center text-[#A19F9D] text-[12px] font-semibold">تطابق فارغ للدفتر المالي.</td>
                    </tr>
                 ) : filtered.map(r => (
                     <tr key={r.id || r._id} className="hover:bg-[#F8F8F8] cursor-pointer transition-colors group" onClick={() => setSelected(r)}>
                        <td className="py-3 px-4">
                           <span className="text-[11px] font-mono font-semibold text-[#0078D4]">{(r.id || r._id).slice(-8)}</span>
                        </td>
                        <td className="py-3 px-4">
                           <div className="text-[12px] font-semibold text-[#323130]">{r.applicationId || r.application?.refCode || 'تحويل مباشر'}</div>
                        </td>
                        <td className="py-3 px-4">
                           <span className="text-[13px] font-bold text-[#323130]">{r.amount ? Number(r.amount).toLocaleString('ar-DZ') : '—'}</span>
                        </td>
                        <td className="py-3 px-4">
                           <span className={cn("inline-flex items-center justify-center px-2 py-0.5 text-[10px] font-bold rounded-[2px]", "bg-[var(--bg)] text-[var(--text)]")} style={{ '--bg': statusBg[r.status], '--text': statusColors[r.status] } as any}>
                              {statusLabels[r.status] || r.status}
                           </span>
                        </td>
                        <td className="py-3 px-4 text-left">
                           <span className="text-[11px] text-[#605E5C]">{new Date(r.createdAt).toLocaleString('ar-DZ')}</span>
                        </td>
                     </tr>
                 ))}
              </tbody>
           </table>
        </div>
      )}
    </div>
  );
};

export default ReceiptsPage;

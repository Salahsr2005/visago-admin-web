import React, { useEffect, useState, useMemo } from 'react';
import {
  Receipt, CheckCircle, XCircle, FileText, MagnifyingGlass,
  ArrowRight, Clock, CurrencyDollar, TrendUp, TrendDown,
  Funnel, ArrowsClockwise, DownloadSimple, Eye,
  WarningCircle, Info, IdentificationCard, IdentificationBadge,
  CreditCard, Bank, Wallet, Plus, X, Globe, Briefcase,
  DotsThreeVertical, CaretRight, Check
} from '@phosphor-icons/react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { api } from '@/lib/api';
import { showClayToast } from '@/components/clay/ClayToast';
import { cn, getAbsoluteImageUrl } from '@/lib/utils';

// --- Arabic Dictionaries ---
const statusLabels: Record<string, string> = { 
  pending: 'قيد المعالجة', 
  verified: 'مُعتمد (مُحقق)', 
  rejected: 'مرفوض' 
};

const statusColors: Record<string, string> = { 
  pending: '#0078D4', 
  verified: '#107C10', 
  rejected: '#A4262C' 
};

const ReceiptsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'applications' | 'payments' | 'analytics'>('applications');
  const [applications, setApplications] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Selection States
  const [selectedApp, setSelectedApp] = useState<any | null>(null);
  const [appReceipts, setAppReceipts] = useState<any[]>([]);
  
  // Modals
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<any | null>(null);
  const [showManualPaymentForm, setShowManualPaymentForm] = useState(false);
  
  // Form States
  const [paymentForm, setPaymentForm] = useState({ amount: 0, currency: 'DZD', notes: '', applicationId: '', receiptId: '', userId: '' });
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState<string | null>(null);
  
  const [actionLoading, setActionLoading] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => { 
    loadData();
    const interval = setInterval(loadData, 60000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [aData, pData] = await Promise.all([
        api.get('/application').catch(() => []),
        api.payments.getAll().catch(() => [])
      ]);
      setApplications(Array.isArray(aData) ? aData : aData?.data || []);
      setPayments(Array.isArray(pData) ? pData : pData?.data || []);
    } catch { 
      setApplications([]);
      setPayments([]);
    } finally { 
      setLoading(false); 
    }
  };

  const fetchAppReceipts = async (appId: string) => {
    setActionLoading(appId);
    try {
      const data = await api.receipts.getByApplicationId(appId);
      setAppReceipts(Array.isArray(data) ? data : data?.data || []);
    } catch {
      setAppReceipts([]);
    } finally {
      setActionLoading('');
    }
  };

  const openVerificationModal = (r: any) => {
    setActiveReceipt(r);
    setPaymentForm({
      amount: Number(r.amount),
      currency: r.currency || 'DZD',
      notes: `اعتماد الإيصال رقم ${r.id?.slice(-6).toUpperCase() || ''}`,
      applicationId: r.applicationId,
      receiptId: r.id || r._id,
      userId: selectedApp?.userId || selectedApp?.user?.id || selectedApp?.user?._id
    });
    setShowPaymentModal(true);
  };

  const handleConfirmVerification = async () => {
    if (!activeReceipt) return;
    setSaving(true);
    const id = activeReceipt.id || activeReceipt._id;
    try {
      // 1. Verify Receipt
      await api.receipts.verify(id);
      
      // 2. Create Payment
      await api.payments.create(paymentForm);
      
      showClayToast('success', 'تم اعتماد الإيصال وتسجيل العملية المالية بنجاح');
      setShowPaymentModal(false);
      if (selectedApp) fetchAppReceipts(selectedApp.id || selectedApp._id);
      loadData();
    } catch (err: any) {
      showClayToast('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreatePayment = async () => {
    if (!paymentForm.amount) return showClayToast('warning', 'المبلغ مطلوب');
    setSaving(true);
    try {
      // Find user ID from applications if missing in form
      let finalPayload = { ...paymentForm };
      if (!finalPayload.userId && finalPayload.applicationId) {
         const app = applications.find(a => (a.id || a._id) === finalPayload.applicationId || (a.referenceCode || a.refCode) === finalPayload.applicationId);
         if (app) finalPayload.userId = app.userId || app.user?.id || app._id;
      }

      await api.payments.create(finalPayload);
      showClayToast('success', 'تم تسجيل العملية المالية بنجاح');
      setShowManualPaymentForm(false);
      setPaymentForm({ amount: 0, currency: 'DZD', notes: '', applicationId: '', receiptId: '', userId: '' });
      loadData();
    } catch (err: any) {
      showClayToast('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReject = async (r: any) => {
    const reason = rejectionReason || prompt('أدخل سبب رفض الإيصال:');
    if (!reason) return;
    
    const id = r.id || r._id;
    setActionLoading(id);
    try {
      await api.receipts.reject(id, reason);
      showClayToast('success', 'تم رفض الإيصال');
      setShowRejectInput(null);
      setRejectionReason('');
      if (selectedApp) fetchAppReceipts(selectedApp.id || selectedApp._id);
      loadData();
    } catch (err: any) { 
      showClayToast('error', err.message); 
    } finally { 
      setActionLoading(''); 
    }
  };

  const filteredApps = useMemo(() => {
    return applications.filter(a => 
      (a.referenceCode || a.refCode || '').toLowerCase().includes(search.toLowerCase()) ||
      (a.user?.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (a.user?.firstName || '').toLowerCase().includes(search.toLowerCase())
    ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [applications, search]);

  const stats = useMemo(() => {
     const totalRev = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
     const pendingApps = applications.filter(a => a.stage === 'submitted').length;
     
     const trendGroups: Record<string, number> = {};
     payments.slice(-10).forEach(p => {
        const d = new Date(p.createdAt).toISOString().split('T')[0];
        trendGroups[d] = (trendGroups[d] || 0) + Number(p.amount);
     });
     const trendData = Object.entries(trendGroups)
        .map(([date, amount]) => ({ date, amount }))
        .sort((a, b) => a.date.localeCompare(b.date));

     return { totalRev, pendingApps, trendData };
  }, [payments, applications]);

  return (
    <div className="h-[calc(100vh-120px)] flex flex-col gap-6 animate-in fade-in duration-500 overflow-hidden">
      
      {/* Dynamic Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-[#107C10] rounded-lg flex items-center justify-center text-white shadow-lg">
            <Receipt size={28} weight="duotone" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-[24px] font-black text-[#323130] tracking-tight">الإدارة المالية</h1>
            <div className="flex items-center gap-2 text-[12px] text-[#605E5C]">
               <span className="font-bold text-[#107C10]">{stats.totalRev.toLocaleString()} DZD</span>
               <div className="w-1 h-1 bg-[#E1DFDD] rounded-full" />
               <span>{payments.length} عملية مسجلة</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2 bg-[#F3F2F1] p-1 rounded-lg">
          <TabButton active={activeTab === 'applications'} onClick={() => setActiveTab('applications')} icon={<FileText size={18} />} label="التدقيق المالي" />
          <TabButton active={activeTab === 'payments'} onClick={() => setActiveTab('payments')} icon={<Bank size={18} />} label="السجل المركزي" />
          <TabButton active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} icon={<TrendUp size={18} />} label="التحليلات" />
          <div className="w-[1px] h-6 bg-[#E1DFDD] mx-1" />
          <button onClick={loadData} className="p-2 hover:bg-white hover:shadow-sm rounded-md transition-all text-[#605E5C]"><ArrowsClockwise size={18} weight="bold" /></button>
        </div>
      </div>

      {activeTab === 'applications' ? (
        <div className="flex-1 min-h-0 grid grid-cols-12 gap-6">
           {/* Left: Application Sidebar */}
           <div className="col-span-12 lg:col-span-4 flex flex-col bg-white border border-[#E1DFDD] rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-[#E1DFDD] bg-[#FAF9F8] space-y-3">
                 <div className="relative">
                    <MagnifyingGlass className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A19F9D]" size={18} />
                    <input 
                       type="text" 
                       placeholder="بحث بالرقم أو الاسم..."
                       className="w-full h-10 pr-10 pl-4 bg-white border border-[#E1DFDD] rounded-lg text-[13px] font-bold outline-none focus:border-[#107C10] transition-all"
                       value={search}
                       onChange={e => setSearch(e.target.value)}
                    />
                 </div>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-[#F3F2F1]">
                 {filteredApps.length === 0 ? (
                    <div className="p-10 text-center opacity-30 flex flex-col items-center gap-3">
                       <FileText size={48} />
                       <p className="text-[13px] font-black">لا توجد نتائج</p>
                    </div>
                 ) : filteredApps.map(app => (
                    <div 
                       key={app.id || app._id} 
                       onClick={() => { setSelectedApp(app); fetchAppReceipts(app.id || app._id); }}
                       className={cn(
                          "p-4 cursor-pointer transition-all hover:bg-[#F3F9FF] group relative", 
                          selectedApp?.id === app.id && "bg-[#F3F9FF] ring-2 ring-inset ring-[#107C10]"
                       )}
                    >
                       <div className="flex justify-between items-start mb-1">
                          <span className="text-[10px] font-mono font-black text-[#0078D4] bg-[#E3F2FD] px-1.5 py-0.5 rounded">{(app.referenceCode || app.refCode || '').toUpperCase()}</span>
                          <span className="text-[9px] text-[#A19F9D] font-bold">{new Date(app.createdAt).toLocaleDateString('ar-DZ')}</span>
                       </div>
                       <div className="text-[14px] font-black text-[#323130] truncate">{app.user?.firstName} {app.user?.lastName}</div>
                       <div className="flex items-center justify-between mt-2">
                          <span className="text-[11px] font-bold text-[#605E5C] flex items-center gap-1"><Globe size={14}/> {app._service?.name || 'تأشيرة'}</span>
                          <CaretRight size={14} className={cn("text-[#A19F9D] transition-transform", selectedApp?.id === app.id && "rotate-180 text-[#107C10]")} />
                       </div>
                    </div>
                 ))}
              </div>
           </div>

           {/* Right: Receipt Workflow Area */}
           <div className="col-span-12 lg:col-span-8 flex flex-col bg-white border border-[#E1DFDD] rounded-xl shadow-sm overflow-hidden">
              {!selectedApp ? (
                 <div className="flex-1 flex flex-col items-center justify-center text-center p-10 opacity-30 gap-4">
                    <div className="w-24 h-24 bg-[#F3F2F1] rounded-full flex items-center justify-center"><CreditCard size={48} /></div>
                    <div className="max-w-xs">
                       <h3 className="text-[18px] font-black text-[#323130]">نظام التدقيق المركزي</h3>
                       <p className="text-[13px] font-bold mt-1">اختر ملفاً من القائمة الجانبية للبدء في مراجعة الإيصالات وربطها بالدفعات الرسمية.</p>
                    </div>
                 </div>
              ) : (
                 <>
                    <div className="px-6 py-4 bg-[#FAF9F8] border-b border-[#E1DFDD] flex items-center justify-between shrink-0">
                       <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-white border border-[#E1DFDD] rounded-full flex items-center justify-center text-[#107C10] shadow-sm"><Receipt size={18} weight="bold"/></div>
                          <h3 className="text-[14px] font-black text-[#323130]">إيصالات الملف: <span className="text-[#0078D4]">{selectedApp.referenceCode}</span></h3>
                       </div>
                       <div className="flex items-center gap-4">
                          <div className="flex flex-col items-end">
                             <span className="text-[12px] font-black text-[#323130]">{selectedApp.user?.firstName} {selectedApp.user?.lastName}</span>
                             <span className="text-[10px] font-bold text-[#A19F9D]">{selectedApp.user?.email}</span>
                          </div>
                       </div>
                    </div>
                    <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-[#F8F9FA]">
                       {actionLoading === selectedApp.id ? (
                          <div className="h-full flex items-center justify-center"><ArrowsClockwise size={32} className="animate-spin text-[#0078D4]" /></div>
                       ) : appReceipts.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-center opacity-50 gap-3">
                             <WarningCircle size={48} />
                             <p className="text-[14px] font-black">لا توجد إيصالات مرفوعة لهذا الطلب</p>
                          </div>
                       ) : appReceipts.map(r => (
                          <div key={r.id || r._id} className="bg-white border border-[#E1DFDD] rounded-xl overflow-hidden shadow-md group hover:ring-2 hover:ring-[#107C10]/20 transition-all">
                             <div className="grid grid-cols-1 lg:grid-cols-12">
                                {/* Preview Side */}
                                <div className="lg:col-span-5 bg-[#252423] aspect-[4/3] lg:aspect-auto flex items-center justify-center relative group/img">
                                   {r.fileUrl ? (
                                      <>
                                         <img src={getAbsoluteImageUrl(r.fileUrl)} alt="Receipt" className="max-w-full max-h-full object-contain" />
                                         <button 
                                            onClick={() => window.open(getAbsoluteImageUrl(r.fileUrl), '_blank')}
                                            className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white gap-2 text-[13px] font-black"
                                         >
                                            <Eye size={20} /> تكبير المستند
                                         </button>
                                      </>
                                   ) : <WarningCircle size={40} className="text-white/20" />}
                                </div>
                                {/* Content Side */}
                                <div className="lg:col-span-7 p-6 flex flex-col">
                                   <div className="flex justify-between items-start mb-6">
                                      <div className="space-y-1">
                                         <p className="text-[10px] font-black text-[#A19F9D] uppercase tracking-widest">المبلغ المصرح به</p>
                                         <div className="flex items-baseline gap-2">
                                            <span className="text-[28px] font-black text-[#323130] leading-none">{Number(r.amount).toLocaleString()}</span>
                                            <span className="text-[14px] font-black text-[#107C10] uppercase">DZD</span>
                                         </div>
                                      </div>
                                      <div className={cn(
                                         "px-3 py-1 rounded-full text-[10px] font-black border",
                                         r.status === 'verified' ? "bg-[#DFF6DD] text-[#107C10] border-[#107C10]/20" : 
                                         r.status === 'rejected' ? "bg-[#FDE7E9] text-[#A4262C] border-[#A4262C]/20" : 
                                         "bg-[#FFF4CE] text-[#D83B01] border-[#D83B01]/20"
                                      )}>
                                         {statusLabels[r.status]}
                                      </div>
                                   </div>

                                   <div className="space-y-4 flex-1">
                                      <div className="flex items-center gap-3 p-3 bg-[#F8F9FA] rounded-lg">
                                         <Clock size={18} className="text-[#A19F9D]" />
                                         <div className="flex flex-col">
                                            <span className="text-[10px] font-black text-[#A19F9D]">تاريخ الرفع</span>
                                            <span className="text-[12px] font-bold text-[#323130]">{new Date(r.createdAt).toLocaleString('ar-DZ')}</span>
                                         </div>
                                      </div>
                                      {r.rejectionReason && (
                                         <div className="p-3 bg-[#FDE7E9] rounded-lg border border-[#A4262C]/10 flex gap-2">
                                            <Info size={18} className="text-[#A4262C] shrink-0" />
                                            <div className="flex flex-col">
                                               <span className="text-[10px] font-black text-[#A4262C]">ملاحظة الرفض</span>
                                               <span className="text-[12px] font-medium text-[#323130]">{r.rejectionReason}</span>
                                            </div>
                                         </div>
                                      )}
                                   </div>

                                   <div className="mt-8 flex items-center gap-3">
                                      <button 
                                         onClick={() => openVerificationModal(r)}
                                         className={cn(
                                            "flex-1 h-11 rounded-lg text-[13px] font-black transition-all shadow-md flex items-center justify-center gap-2",
                                            r.status === 'verified' ? "bg-white border-2 border-[#107C10] text-[#107C10] hover:bg-[#DFF6DD]" : "bg-[#107C10] text-white hover:bg-[#0B5A0B]"
                                         )}
                                      >
                                         <CheckCircle size={20} weight="fill" /> {r.status === 'verified' ? 'تعديل الاعتماد' : 'اعتماد وربط مالي'}
                                      </button>
                                      <button 
                                         onClick={() => setShowRejectInput(r.id || r._id)}
                                         className={cn(
                                            "h-11 px-4 rounded-lg text-[13px] font-black transition-all border-2",
                                            r.status === 'rejected' ? "bg-[#FDE7E9] border-[#A4262C] text-[#A4262C]" : "bg-white border-[#E1DFDD] text-[#A4262C] hover:bg-[#FDE7E9]"
                                         )}
                                      >
                                         <XCircle size={20} weight="fill" />
                                      </button>
                                   </div>
                                   
                                   {showRejectInput === (r.id || r._id) && (
                                      <div className="mt-4 p-4 border-2 border-[#A4262C]/20 rounded-xl bg-[#FDFDFD] space-y-3 animate-in slide-in-from-top-2">
                                         <p className="text-[11px] font-black text-[#A4262C]">يرجى توضيح سبب الرفض للمستخدم:</p>
                                         <textarea 
                                            className="w-full h-20 p-3 text-[13px] border border-[#E1DFDD] rounded-md outline-none focus:border-[#A4262C] resize-none"
                                            value={rejectionReason}
                                            onChange={e => setRejectionReason(e.target.value)}
                                            placeholder="مثال: الصورة غير واضحة، المبلغ غير مطابق..."
                                         />
                                         <div className="flex justify-end gap-2">
                                            <button onClick={() => setShowRejectInput(null)} className="px-3 py-1.5 text-[11px] font-black text-[#605E5C]">إلغاء</button>
                                            <button onClick={() => handleReject(r)} className="px-4 py-1.5 bg-[#A4262C] text-white rounded-md text-[11px] font-black">تأكيد الرفض</button>
                                         </div>
                                      </div>
                                   )}
                                </div>
                             </div>
                          </div>
                       ))}
                    </div>
                 </>
              )}
           </div>
        </div>
      ) : activeTab === 'payments' ? (
         <div className="flex-1 bg-white border border-[#E1DFDD] rounded-xl shadow-sm overflow-hidden flex flex-col">
            <div className="px-8 py-5 bg-[#FAF9F8] border-b border-[#E1DFDD] flex items-center justify-between shrink-0">
               <div className="flex items-center gap-4">
                  <h3 className="text-[16px] font-black text-[#323130] flex items-center gap-2"><Bank size={20} className="text-[#0078D4]" /> سجل العمليات المركزية</h3>
                  <button onClick={() => setShowManualPaymentForm(true)} className="px-4 py-1.5 bg-[#107C10] text-white rounded-lg text-[12px] font-black hover:bg-[#0B5A0B] shadow-sm flex items-center gap-2">
                     <Plus size={16} weight="bold" /> إضافة قيد يدوي
                  </button>
               </div>
               <button className="flex items-center gap-2 px-4 py-2 bg-white border border-[#E1DFDD] rounded-lg text-[12px] font-black text-[#605E5C] hover:bg-[#F3F2F1] transition-all">
                  <DownloadSimple size={16} /> تصدير PDF
               </button>
            </div>
            <div className="flex-1 overflow-auto custom-scrollbar">
               <table className="w-full text-right" dir="rtl">
                  <thead className="bg-white border-b-2 border-[#F3F2F1] sticky top-0 z-10">
                     <tr>
                        <th className="px-8 py-4 text-[11px] font-black text-[#A19F9D] uppercase tracking-widest">معرف الطلب</th>
                        <th className="px-8 py-4 text-[11px] font-black text-[#A19F9D] uppercase tracking-widest">القيمة</th>
                        <th className="px-8 py-4 text-[11px] font-black text-[#A19F9D] uppercase tracking-widest">البيان والخدمة</th>
                        <th className="px-8 py-4 text-[11px] font-black text-[#A19F9D] uppercase tracking-widest">بواسطة</th>
                        <th className="px-8 py-4 text-[11px] font-black text-[#A19F9D] uppercase tracking-widest text-left">تاريخ القيد</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F2F1]">
                     {payments.length === 0 ? (
                        <tr><td colSpan={5} className="py-20 text-center opacity-30"><Bank size={64} className="mx-auto mb-4" /><p className="font-black">لا توجد عمليات</p></td></tr>
                     ) : payments.map(p => (
                        <tr key={p.id || p._id} className="hover:bg-[#F3F9FF]/50 transition-colors group">
                           <td className="px-8 py-5">
                              <div className="flex items-center gap-2">
                                 <span className="w-2 h-2 rounded-full bg-[#107C10]" />
                                 <span className="font-mono text-[12px] font-black text-[#0078D4] group-hover:underline">{(p.application?.referenceCode || '—').toUpperCase()}</span>
                              </div>
                           </td>
                           <td className="px-8 py-5">
                              <div className="flex items-center gap-2">
                                 <span className="text-[16px] font-black text-[#323130]">{Number(p.amount).toLocaleString()}</span>
                                 <span className="text-[11px] font-black text-[#107C10]">{p.currency || 'DZD'}</span>
                              </div>
                           </td>
                           <td className="px-8 py-5">
                              <div className="flex flex-col">
                                 <span className="text-[13px] font-black text-[#323130]">{p.application?.destination?.country || '—'}</span>
                                 <span className="text-[10px] font-bold text-[#605E5C]">{p.application?.destination?.serviceType?.name || '—'}</span>
                              </div>
                           </td>
                           <td className="px-8 py-5">
                              <div className="flex items-center gap-2">
                                 <div className="w-6 h-6 rounded-full bg-[#EDEBE9] flex items-center justify-center text-[10px] font-black text-[#323130]">{p.verifiedBy?.email?.[0].toUpperCase()}</div>
                                 <span className="text-[11px] font-bold text-[#605E5C]">{p.verifiedBy?.email || 'System'}</span>
                              </div>
                           </td>
                           <td className="px-8 py-5 text-left text-[11px] font-bold text-[#A19F9D]">
                              {new Date(p.createdAt).toLocaleDateString('ar-DZ')}
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </div>
      ) : (
         <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-8 animate-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white border border-[#E1DFDD] rounded-xl p-8 shadow-sm flex flex-col items-center justify-center text-center">
               <div className="w-20 h-20 bg-[#DFF6DD] text-[#107C10] rounded-full flex items-center justify-center mb-6 shadow-inner"><TrendUp size={40} weight="bold" /></div>
               <h3 className="text-[20px] font-black text-[#323130] mb-2">تحصيل الإيرادات</h3>
               <div className="text-[42px] font-black text-[#107C10]">{stats.totalRev.toLocaleString()} <span className="text-[16px]">DZD</span></div>
               <p className="text-[13px] text-[#605E5C] mt-4 max-w-sm">إجمالي المبالغ التي تم اعتمادها وربطها بملفات الطلبات الرسمية في النظام.</p>
            </div>
            <div className="bg-white border border-[#E1DFDD] rounded-xl p-8 shadow-sm flex flex-col">
               <h3 className="text-[16px] font-black text-[#323130] mb-6 border-b pb-4">نشاط التحصيل المالي</h3>
               <div className="flex-1 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                     <AreaChart data={stats.trendData}>
                        <defs>
                           <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#107C10" stopOpacity={0.1}/>
                              <stop offset="95%" stopColor="#107C10" stopOpacity={0}/>
                           </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDEBE9" />
                        <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#A19F9D' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#A19F9D' }} />
                        <RechartsTooltip />
                        <Area type="monotone" dataKey="amount" stroke="#107C10" strokeWidth={3} fillOpacity={1} fill="url(#colorAmt)" />
                     </AreaChart>
                  </ResponsiveContainer>
               </div>
            </div>
         </div>
      )}

      {/* MODAL: Receipt Verification & Payment Assignment */}
      {showPaymentModal && activeReceipt && (
         <div className="fixed inset-0 bg-[#252423]/70 backdrop-blur-md z-[200] flex items-center justify-center p-4">
            <div className="bg-white border border-[#E1DFDD] rounded-2xl shadow-2xl w-full max-w-[900px] max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
               <div className="p-6 border-b border-[#E1DFDD] bg-[#FAF9F8] flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-4">
                     <div className="w-10 h-10 bg-[#107C10] rounded-lg flex items-center justify-center text-white"><Check size={24} weight="bold" /></div>
                     <div>
                        <h2 className="text-[18px] font-black text-[#323130]">تأكيد العملية المالية</h2>
                        <p className="text-[12px] font-bold text-[#605E5C]">ربط إيصال دفع بملف الطلب رقم {(selectedApp?.referenceCode || '').toUpperCase()}</p>
                     </div>
                  </div>
                  <button onClick={() => setShowPaymentModal(false)} className="w-10 h-10 rounded-full hover:bg-[#F3F2F1] flex items-center justify-center transition-all text-[#A19F9D]"><X size={24} weight="bold"/></button>
               </div>
               
               <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-2">
                  {/* Left: Document View */}
                  <div className="bg-[#252423] flex items-center justify-center p-4">
                     <img src={getAbsoluteImageUrl(activeReceipt.fileUrl)} alt="Receipt" className="max-w-full max-h-full object-contain shadow-2xl rounded-sm" />
                  </div>
                  
                  {/* Right: Payment Details Form */}
                  <div className="p-8 overflow-y-auto custom-scrollbar flex flex-col gap-6">
                     <div className="p-4 bg-[#F3F9FF] border border-[#0078D4]/10 rounded-xl space-y-1">
                        <span className="text-[11px] font-black text-[#0078D4] uppercase tracking-wider">البيانات المصرح بها من المستخدم</span>
                        <div className="flex items-center gap-2">
                           <span className="text-[24px] font-black text-[#323130]">{Number(activeReceipt.amount).toLocaleString()}</span>
                           <span className="text-[14px] font-black text-[#107C10]">DZD</span>
                        </div>
                     </div>

                     <div className="space-y-6">
                        <div className="grid grid-cols-1 gap-6">
                           <div className="space-y-1.5">
                              <label className="text-[12px] font-black text-[#323130]">القيمة النهائية للتحصيل *</label>
                              <div className="relative">
                                 <CurrencyDollar size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A19F9D]" />
                                 <input 
                                    type="number" 
                                    className="w-full h-12 px-5 pl-12 bg-[#F8F9FA] border-2 border-[#E1DFDD] rounded-xl text-[18px] font-black outline-none focus:border-[#107C10] transition-all"
                                    value={paymentForm.amount}
                                    onChange={e => setPaymentForm({...paymentForm, amount: Number(e.target.value)})}
                                 />
                              </div>
                              <p className="text-[10px] font-bold text-[#A19F9D]">يمكنك تعديل المبلغ إذا كان المدفوع فعلياً يختلف عما صرح به المستخدم.</p>
                           </div>
                           
                           <div className="space-y-1.5">
                              <label className="text-[12px] font-black text-[#323130]">ملاحظات المحاسبة</label>
                              <textarea 
                                 className="w-full h-24 p-4 bg-[#F8F9FA] border-2 border-[#E1DFDD] rounded-xl text-[14px] outline-none focus:border-[#107C10] resize-none"
                                 placeholder="أضف أي ملاحظات تظهر في السجل المالي..."
                                 value={paymentForm.notes}
                                 onChange={e => setPaymentForm({...paymentForm, notes: e.target.value})}
                              />
                           </div>
                        </div>

                        <div className="p-4 bg-[#FAF9F8] border border-[#E1DFDD] rounded-xl flex items-start gap-3">
                           <WarningCircle size={20} className="text-[#D83B01] shrink-0" />
                           <p className="text-[11px] font-medium text-[#605E5C] leading-relaxed">
                              عند النقر على "تأكيد وتفعيل"، سيتم تغيير حالة الإيصال إلى **مُعتمد** وسيتم إنشاء قيد دفع رسمي مرتبط بهذا الملف.
                           </p>
                        </div>
                     </div>

                     <div className="mt-auto flex items-center gap-3">
                        <button onClick={() => setShowPaymentModal(false)} className="flex-1 h-12 rounded-xl bg-white border-2 border-[#E1DFDD] text-[14px] font-black text-[#605E5C] hover:bg-[#F3F2F1] transition-all">إلغاء</button>
                        <button 
                           onClick={handleConfirmVerification}
                           disabled={saving}
                           className="flex-[2] h-12 rounded-xl bg-[#107C10] text-white text-[14px] font-black hover:bg-[#0B5A0B] shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-50"
                        >
                           {saving ? 'جاري المعالجة...' : 'تأكيد وتفعيل الدفع'}
                        </button>
                     </div>
                  </div>
               </div>
            </div>
         </div>
      )}

      {/* Manual Payment Modal */}
      {showManualPaymentForm && (
         <div className="fixed inset-0 bg-[#252423]/70 backdrop-blur-md z-[200] flex items-center justify-center p-4">
            <div className="bg-white border border-[#E1DFDD] rounded-2xl shadow-2xl w-full max-w-[500px] overflow-hidden animate-in zoom-in-95 duration-300">
               <div className="p-6 border-b border-[#E1DFDD] bg-[#FAF9F8] flex items-center justify-between shrink-0">
                  <h2 className="text-[18px] font-black text-[#323130] flex items-center gap-2"><Plus size={20} weight="bold" /> إضافة قيد يدوي</h2>
                  <button onClick={() => setShowManualPaymentForm(false)} className="text-[#A19F9D] hover:text-[#323130]"><X size={24} weight="bold"/></button>
               </div>
               <div className="p-8 space-y-6">
                  <div className="space-y-1.5">
                     <label className="text-[12px] font-black text-[#323130]">المبلغ المالي</label>
                     <input type="number" className="w-full h-12 px-5 bg-[#F8F9FA] border-2 border-[#E1DFDD] rounded-xl text-[16px] font-black outline-none focus:border-[#107C10]" value={paymentForm.amount} onChange={e => setPaymentForm({...paymentForm, amount: Number(e.target.value)})} />
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-[12px] font-black text-[#323130]">رقم مرجع الطلب</label>
                     <input type="text" className="w-full h-12 px-5 bg-[#F8F9FA] border-2 border-[#E1DFDD] rounded-xl text-[14px] font-mono font-bold outline-none focus:border-[#0078D4]" value={paymentForm.applicationId} onChange={e => setPaymentForm({...paymentForm, applicationId: e.target.value})} />
                  </div>
                  <div className="space-y-1.5">
                     <label className="text-[12px] font-black text-[#323130]">ملاحظات</label>
                     <textarea className="w-full h-24 p-4 bg-[#F8F9FA] border-2 border-[#E1DFDD] rounded-xl text-[14px] outline-none focus:border-[#107C10] resize-none" value={paymentForm.notes} onChange={e => setPaymentForm({...paymentForm, notes: e.target.value})} />
                  </div>
                  <div className="flex gap-3">
                     <button onClick={() => setShowManualPaymentForm(false)} className="flex-1 h-12 rounded-xl bg-[#F3F2F1] text-[14px] font-black text-[#605E5C]">إلغاء</button>
                     <button onClick={() => { setShowManualPaymentForm(false); handleCreatePayment(); }} className="flex-[2] h-12 rounded-xl bg-[#107C10] text-white text-[14px] font-black shadow-lg">حفظ القيد</button>
                  </div>
               </div>
            </div>
         </div>
      )}
    </div>
  );
};

const TabButton = ({ active, onClick, icon, label }: any) => (
  <button 
    onClick={onClick}
    className={cn(
      "px-4 py-2 flex items-center gap-2 text-[13px] font-black rounded-md transition-all",
      active ? "bg-white text-[#107C10] shadow-md scale-105" : "text-[#605E5C] hover:text-[#323130]"
    )}
  >
    {icon} {label}
  </button>
);

const StatCard = ({ label, value, unit = '', icon, color, bgColor, sub }: any) => (
  <div className="bg-white border border-[#E1DFDD] rounded-xl p-5 shadow-sm hover:shadow-md transition-all group overflow-hidden relative">
    <div className="absolute top-0 right-0 w-1 h-full" style={{ backgroundColor: color }} />
    <div className="flex items-center justify-between mb-3">
       <span className="text-[10px] font-black text-[#A19F9D] uppercase tracking-widest">{label}</span>
       <div className="w-10 h-10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform" style={{ backgroundColor: bgColor, color }}>
          {icon}
       </div>
    </div>
    <div className="flex items-baseline gap-1.5 mb-2">
       <span className="text-[24px] font-black text-[#323130]">{typeof value === 'number' ? value.toLocaleString() : value}{unit}</span>
       {unit === '' && <span className="text-[12px] font-black text-[#A19F9D]">DZD</span>}
    </div>
    <span className="text-[10px] font-bold text-[#605E5C]">{sub}</span>
  </div>
);

export default ReceiptsPage;

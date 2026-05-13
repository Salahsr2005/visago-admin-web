import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  FileText, CheckCircle, Trash, Eye, MapPin, 
  AddressBook, Receipt, ShieldCheck, List, Kanban, CircleDashed, Check,
  Funnel, CalendarBlank, ArrowsClockwise, MagnifyingGlass,
  ChartLine, ChartPie, User, Clock, WarningCircle,
  DownloadSimple, DotsThreeVertical, ArrowRight, XCircle,
  FilePdf, IdentificationCard, IdentificationBadge, Briefcase, Globe, CurrencyDollar
} from '@phosphor-icons/react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';
import { api, BASE_URL } from '@/lib/api';
import { showClayToast } from '@/components/clay/ClayToast';
import { cn, getAbsoluteImageUrl } from '@/lib/utils';

const COLORS = ['#0078D4', '#107C10', '#D83B01', '#5C2D91', '#FFB900', '#00B7C3', '#E3008C', '#004578'];

const STAGES: Record<string, { label: string, color: string, bg: string }> = {
  submitted: { label: 'تم التقديم', color: '#0078D4', bg: '#E3F2FD' },
  reviewing: { label: 'قيد المراجعة', color: '#5C2D91', bg: '#F2F0F9' },
  missing_docs: { label: 'وثائق ناقصة', color: '#D83B01', bg: '#FFF4CE' },
  approved: { label: 'تمت الموافقة', color: '#107C10', bg: '#DFF6DD' },
  rejected: { label: 'مرفوض', color: '#A4262C', bg: '#FDE7E9' }
};

const buildDisplayName = (user: any): string => {
  if (!user) return '';
  const first = user.firstName || '';
  const last = user.lastName || '';
  const full = `${first} ${last}`.trim();
  return full || user.email || '';
};

const ApplicationsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'list' | 'kanban' | 'analytics'>('list');
  const [applications, setApplications] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [destinations, setDestinations] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any | null>(null);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [effectiveConfig, setEffectiveConfig] = useState<any>(null);
  const [wilayaName, setWilayaName] = useState<string>('');
  const [actionLoading, setActionLoading] = useState('');
  const [filters, setFilters] = useState({ status: '', serviceId: '', destinationId: '', startDate: '', endDate: '' });

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [appData, svcData, destData, statData] = await Promise.all([
        api.get('/application'),
        api.get('/service').catch(() => []),
        api.get('/destination').catch(() => []),
        api.statistics.applications().catch(() => null)
      ]);
      
      const appList = Array.isArray(appData) ? appData : appData?.data || [];
      const svcList = Array.isArray(svcData) ? svcData : svcData?.data || [];
      const destList = Array.isArray(destData) ? destData : destData?.data || [];
      
      setServices(svcList);
      setDestinations(destList);
      if (statData) setStats(statData.data || statData);

      const enriched = appList.map((app: any) => {
        const currentStage = app.stage || app.status || 'submitted';
        const dest = app.destination || destList.find((d: any) => (d.id || d._id) === app.destinationId);
        const svc = dest?.serviceType || app.serviceType || app.service || svcList.find((s: any) => (s.id || s._id) === (app.serviceTypeId || app.serviceId || dest?.serviceTypeId));
        const user = app.user;
        return {
          ...app,
          stage: currentStage,
          _service: svc,
          _destination: dest,
          _user: user ? { ...user, displayName: buildDisplayName(user) } : null,
        };
      });
      setApplications(enriched);
    } catch (err: any) {
      showClayToast('error', 'فشل تحميل البيانات: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // Periodic polling for real-time updates (every 30s)
  useEffect(() => {
    const interval = setInterval(loadAll, 30000);
    return () => clearInterval(interval);
  }, [loadAll]);

  const handleExport = () => {
    try {
      const headers = ['Reference', 'Stage', 'Amount', 'Currency', 'User', 'Email', 'Destination', 'Service', 'Date'];
      const rows = filtered.map(app => [
        app.referenceCode || app.refCode || app.id || app._id,
        STAGES[app.stage]?.label || app.stage,
        app.feeAmount || 0,
        app.feeCurrency || 'DZD',
        app._user?.displayName || '',
        app._user?.email || '',
        app._destination?.country || '',
        app._service?.name || '',
        new Date(app.createdAt).toLocaleString('ar-DZ')
      ]);

      const csvContent = "\uFEFF" + [headers, ...rows].map(e => e.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `applications_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showClayToast('success', 'تم تصدير القائمة بنجاح');
    } catch (err: any) {
      showClayToast('error', 'فشل التصدير: ' + err.message);
    }
  };

  const filtered = useMemo(() => {
    let list = [...applications];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(a =>
        (a.referenceCode || a.refCode || '').toLowerCase().includes(q) ||
        (a._destination?.country || '').toLowerCase().includes(q) ||
        (a._service?.name || '').toLowerCase().includes(q) ||
        (a._user?.email || '').toLowerCase().includes(q) ||
        (a._user?.displayName || '').toLowerCase().includes(q)
      );
    }
    if (filters.status) list = list.filter(a => a.stage === filters.status);
    if (filters.serviceId) list = list.filter(a => (a.serviceTypeId || a.serviceId) === filters.serviceId);
    if (filters.destinationId) list = list.filter(a => a.destinationId === filters.destinationId);
    
    list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    return list;
  }, [applications, search, filters]);

  const viewDetail = async (app: any) => {
    const id = app.id || app._id;
    setEffectiveConfig(null);
    setWilayaName('');
    try {
      const [fullApp, rcpts] = await Promise.all([
        api.get(`/application/${id}`).catch(() => app),
        api.get(`/receipt/application/${id}`).catch(() => []),
      ]);
      const detail = { ...app, ...(fullApp || {}) };
      if (!detail._destination) detail._destination = detail.destination || destinations.find((d: any) => (d.id || d._id) === detail.destinationId);
      if (!detail._service) detail._service = detail._destination?.serviceType || detail.serviceType || detail.service || services.find((s: any) => (s.id || s._id) === (detail.serviceTypeId || detail.serviceId || detail._destination?.serviceTypeId));
      
      const u = detail.user;
      detail._user = u ? { ...u, displayName: buildDisplayName(u) } : null;

      setSelected(detail);
      setReceipts(Array.isArray(rcpts) ? rcpts : rcpts?.data || []);

      const destId = detail._destination?.id || detail._destination?._id || detail.destinationId;
      if (destId) api.get(`/destination/${destId}/effective-config`).then(setEffectiveConfig).catch(() => {});
      if (u?.wilayaId) api.get(`/wilaya/${u.wilayaId}`).then(w => setWilayaName(w?.name || w?.arabicName || '')).catch(() => {});
    } catch {
      setSelected(app);
      setReceipts([]);
    }
  };

  const handleVerifyReceipt = async (r: any) => {
    const id = r.id || r._id;
    setActionLoading(id);
    try {
      await api.receipts.verify(id);
      
      // Auto-create payment
      try {
        await api.payments.create({
          amount: Number(r.amount),
          currency: r.currency || 'DZD',
          receiptId: id,
          applicationId: selected.id || selected._id,
          userId: selected.userId || selected.user?.id || selected.user?._id,
          notes: `تم الاعتماد والربط تلقائياً من صفحة الطلب ${selected.referenceCode || ''}`,
        });
      } catch(pErr) { console.error(pErr); }

      showClayToast('success', 'تم اعتماد الإيصال بنجاح');
      
      // Refresh receipts for this application
      const rcpts = await api.receipts.getByApplicationId(selected.id || selected._id).catch(() => []);
      setReceipts(Array.isArray(rcpts) ? rcpts : rcpts?.data || []);
    } catch (err: any) { showClayToast('error', err.message); }
    finally { setActionLoading(''); }
  };

  const handleRejectReceipt = async (r: any) => {
    const reason = prompt('أدخل سبب رفض الإيصال:');
    if (!reason) return;
    
    const id = r.id || r._id;
    setActionLoading(id);
    try {
      await api.receipts.reject(id, reason);
      showClayToast('success', 'تم رفض الإيصال');
      
      // Refresh receipts for this application
      const rcpts = await api.receipts.getByApplicationId(selected.id || selected._id).catch(() => []);
      setReceipts(Array.isArray(rcpts) ? rcpts : rcpts?.data || []);
    } catch (err: any) { showClayToast('error', err.message); }
    finally { setActionLoading(''); }
  };

  const handleStatusUpdate = async (app: any, newStage: string) => {
    const id = app.id || app._id;
    setActionLoading(id);
    try {
       if(newStage === 'approved') await api.patch(`/application/${id}/approve`);
       else if(newStage === 'rejected') await api.patch(`/application/${id}/reject`);
       else await api.put(`/application/${id}`, { stage: newStage, status: newStage });
       
       showClayToast('success', 'تم تحديث حالة الطلب بنجاح');
       loadAll();
       if (selected && (selected.id || selected._id) === id) {
         setSelected(prev => ({ ...prev, stage: newStage, status: newStage }));
       }
    } catch (err: any) { showClayToast('error', err.message); }
    finally { setActionLoading(''); }
  };

  const statusPieData = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.keys(STAGES).forEach(k => counts[k] = 0);
    applications.forEach(a => { if (counts[a.stage] !== undefined) counts[a.stage]++; });
    return Object.entries(counts).map(([k, v]) => ({ name: STAGES[k].label, value: v, color: STAGES[k].color })).filter(d => d.value > 0);
  }, [applications]);

  const serviceData = useMemo(() => {
    const counts: Record<string, number> = {};
    applications.forEach(a => {
      const name = a._service?.name || 'أخرى';
      counts[name] = (counts[name] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value], i) => ({ name, value, fill: COLORS[i % COLORS.length] })).sort((a, b) => b.value - a.value);
  }, [applications]);

  if (selected) {
    const rConfig = effectiveConfig || selected._destination || {};
    const dId = selected.id || selected._id;
    const currentStage = STAGES[selected.stage] || STAGES.submitted;

    return (
      <div className="fixed inset-0 bg-[#252423]/60 backdrop-blur-sm z-[100] flex justify-end">
        <div className="w-full max-w-[1000px] bg-[#FAFAFA] h-full shadow-2xl animate-in slide-in-from-left duration-400 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="h-[80px] bg-white border-b border-[#E1DFDD] flex items-center justify-between px-10 shrink-0">
             <div className="flex items-center gap-5">
                <button onClick={() => setSelected(null)} className="w-12 h-12 flex items-center justify-center rounded-full hover:bg-[#F3F2F1] transition-all text-[#323130]"><ArrowRight size={24} weight="bold" /></button>
                <div className="flex flex-col">
                   <h2 className="text-[20px] font-black text-[#323130] tracking-tight">إدارة الملف الرقمي</h2>
                   <div className="flex items-center gap-3">
                      <span className="text-[12px] font-mono font-black text-[#0078D4] bg-[#E3F2FD] px-2 py-0.5 rounded">{selected.referenceCode || selected.refCode || dId}</span>
                      <div className="h-3 w-[1px] bg-[#E1DFDD]" />
                      <span className="text-[11px] font-bold text-[#A19F9D] flex items-center gap-1"><CalendarBlank size={14}/> {new Date(selected.createdAt).toLocaleDateString('ar-DZ')}</span>
                   </div>
                </div>
             </div>
             <div className="flex items-center gap-4">
                {selected.stage !== 'approved' && selected.stage !== 'rejected' && (
                   <div className="flex items-center gap-2 bg-[#F3F2F1] p-1 rounded-[6px]">
                      <button onClick={() => handleStatusUpdate(selected, 'reviewing')} className={cn("px-4 py-2 rounded-[4px] text-[12px] font-black transition-all", selected.stage === 'reviewing' ? "bg-white shadow-sm text-[#5C2D91]" : "text-[#605E5C] hover:text-[#323130]")}>مراجعة</button>
                      <button onClick={() => handleStatusUpdate(selected, 'missing_docs')} className={cn("px-4 py-2 rounded-[4px] text-[12px] font-black transition-all", selected.stage === 'missing_docs' ? "bg-white shadow-sm text-[#D83B01]" : "text-[#605E5C] hover:text-[#323130]")}>نقص وثائق</button>
                   </div>
                )}
                <div className="h-8 w-[1px] bg-[#E1DFDD]" />
                <div className="flex items-center gap-2">
                   {selected.stage !== 'rejected' && (
                      <button onClick={() => handleStatusUpdate(selected, 'rejected')} disabled={!!actionLoading} className="px-6 py-2.5 border-2 border-[#A4262C] text-[#A4262C] rounded-[4px] text-[13px] font-black hover:bg-[#FDE7E9] transition-all">رفض نهائي</button>
                   )}
                   {selected.stage !== 'approved' && (
                      <button onClick={() => handleStatusUpdate(selected, 'approved')} disabled={!!actionLoading} className="px-8 py-2.5 bg-[#107C10] text-white rounded-[4px] text-[13px] font-black hover:bg-[#0B5A0B] transition-all shadow-xl hover:-translate-y-0.5 active:translate-y-0">اعتماد الملف</button>
                   )}
                </div>
             </div>
          </div>

          <div className="flex-1 overflow-y-auto p-10 custom-scrollbar space-y-10 bg-[#FDFDFD]">
             {/* Status Ribbon */}
             <div className="flex items-center justify-between bg-white border-2 border-[#E1DFDD] rounded-[8px] p-6 shadow-sm">
                <div className="flex items-center gap-6">
                   <div className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-inner" style={{ backgroundColor: currentStage.bg, color: currentStage.color }}>
                      {selected.stage === 'approved' ? <CheckCircle size={36} weight="fill" /> : selected.stage === 'rejected' ? <XCircle size={36} weight="fill" /> : <Clock size={36} weight="fill" />}
                   </div>
                   <div className="space-y-1">
                      <p className="text-[12px] font-black text-[#A19F9D] uppercase tracking-widest">المرحلة الحالية</p>
                      <h3 className="text-[24px] font-black" style={{ color: currentStage.color }}>{currentStage.label}</h3>
                   </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                   <span className="text-[11px] font-black text-[#605E5C]">تاريخ آخر تحديث</span>
                   <span className="text-[14px] font-black text-[#323130]">{new Date(selected.updatedAt || selected.createdAt).toLocaleString('ar-DZ')}</span>
                </div>
             </div>

             <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* Profile Section (4 cols) */}
                <div className="lg:col-span-4 space-y-8">
                   <div className="bg-white border-2 border-[#E1DFDD] rounded-[8px] p-8 shadow-sm text-center relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-full h-1 bg-[#0078D4]" />
                      <div className="w-24 h-24 bg-[#FAF9F8] text-[#0078D4] rounded-full mx-auto flex items-center justify-center text-[36px] font-black mb-6 shadow-lg border-4 border-white group-hover:scale-105 transition-transform">
                         {selected._user?.displayName?.[0] || 'U'}
                      </div>
                      <h3 className="text-[22px] font-black text-[#323130] mb-2">{selected._user?.displayName}</h3>
                      <p className="text-[13px] text-[#605E5C] font-bold mb-8">{selected._user?.email}</p>
                      
                      <div className="space-y-5 text-right bg-[#FAF9F8] p-5 rounded-lg border border-[#EDEBE9]">
                         <div className="flex justify-between items-center">
                            <span className="text-[11px] font-black text-[#A19F9D] uppercase">الهاتف</span>
                            <span className="text-[13px] font-black text-[#323130]">{selected._user?.phoneNumber || '—'}</span>
                         </div>
                         <div className="flex justify-between items-center">
                            <span className="text-[11px] font-black text-[#A19F9D] uppercase">الولاية</span>
                            <span className="text-[13px] font-black text-[#323130]">{wilayaName || '—'}</span>
                         </div>
                         <div className="flex justify-between items-center">
                            <span className="text-[11px] font-black text-[#A19F9D] uppercase">رقم الملف</span>
                            <span className="text-[13px] font-mono font-black text-[#0078D4]">{dId.slice(-6).toUpperCase()}</span>
                         </div>
                      </div>
                   </div>

                   <div className="bg-white border-2 border-[#E1DFDD] rounded-[8px] p-8 shadow-sm">
                      <h4 className="text-[14px] font-black text-[#323130] mb-8 flex items-center gap-3 border-b-2 pb-4 tracking-tight"><ArrowsClockwise size={20} className="text-[#0078D4]" /> الجدول الزمني</h4>
                      <div className="relative border-r-2 border-[#F3F2F1] pr-8 space-y-10">
                         <TimelineItem active title="تقديم الطلب بنجاح" date={new Date(selected.createdAt).toLocaleString('ar-DZ')} />
                         <TimelineItem active={selected.stage !== 'submitted'} title="المراجعة والتدقيق" date={selected.stage !== 'submitted' ? (new Date(selected.updatedAt || Date.now()).toLocaleString('ar-DZ')) : 'قيد الانتظار...'} />
                         <TimelineItem active={selected.stage === 'approved' || selected.stage === 'rejected'} title="قرار اللجنة النهائي" status={currentStage.label} date={selected.stage === 'approved' || selected.stage === 'rejected' ? new Date(selected.updatedAt).toLocaleString('ar-DZ') : '...'} />
                      </div>
                   </div>
                </div>

                {/* Details Section (8 cols) */}
                <div className="lg:col-span-8 space-y-8">
                   <div className="bg-white border-2 border-[#E1DFDD] rounded-[8px] overflow-hidden shadow-sm">
                      <div className="px-8 py-5 bg-[#FAF9F8] border-b-2 border-[#E1DFDD] flex items-center justify-between">
                         <h4 className="text-[15px] font-black text-[#323130] flex items-center gap-3"><MapPin size={22} className="text-[#107C10]" /> بيانات الوجهة والخدمة</h4>
                         <span className="px-4 py-1.5 bg-white border-2 border-[#0078D4]/20 rounded-full text-[12px] font-black text-[#0078D4] shadow-sm">{selected._service?.name}</span>
                      </div>
                      <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-10">
                         <DataPoint label="دولة الوجهة" value={selected._destination?.country} icon={<Globe size={18} weight="bold" />} />
                         <DataPoint label="رسوم الملف" value={`${Number(selected.feeAmount || rConfig.feeAmount || 0).toLocaleString()} ${selected.feeCurrency || rConfig.feeCurrency || 'DZD'}`} icon={<CurrencyDollar size={18} weight="bold" />} />
                         <DataPoint label="مدة المعالجة" value={`${rConfig.daysMin || 5}-${rConfig.daysMax || 15} يوم عمل`} icon={<Clock size={18} weight="bold" />} />
                      </div>
                   </div>

                   <div className="bg-white border-2 border-[#E1DFDD] rounded-[8px] overflow-hidden shadow-sm">
                      <div className="px-8 py-5 bg-[#FAF9F8] border-b-2 border-[#E1DFDD] flex items-center justify-between">
                         <h4 className="text-[15px] font-black text-[#323130] flex items-center gap-3"><IdentificationCard size={22} className="text-[#5C2D91]" /> ملف الوثائق الرقمي</h4>
                         <div className="flex gap-2">
                            <button className="p-2 bg-white border rounded hover:bg-[#F3F2F1]"><DownloadSimple size={18}/></button>
                            <button className="p-2 bg-white border rounded hover:bg-[#F3F2F1]"><ArrowsClockwise size={18}/></button>
                         </div>
                      </div>
                      <div className="p-8">
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {(rConfig.requiredDocs?.documents || []).length > 0 ? rConfig.requiredDocs.documents.map((doc: any, i: number) => {
                               const uploadedDoc = (selected.documents || []).find((d: any) => d.name === doc.name || d.documentType === doc.name);
                               return (
                                 <div key={i} className="flex items-center justify-between p-5 bg-white border-2 border-[#EDEBE9] rounded-[8px] hover:border-[#0078D4] transition-all group shadow-sm">
                                    <div className="flex items-center gap-4">
                                       <div className="w-12 h-12 bg-[#FAF9F8] rounded-[6px] border flex items-center justify-center text-[#605E5C] group-hover:bg-[#E3F2FD] group-hover:text-[#0078D4] transition-colors">
                                          {doc.name.toLowerCase().includes('passport') ? <IdentificationBadge size={28} /> : <FilePdf size={28} />}
                                       </div>
                                       <div className="flex flex-col">
                                          <span className="text-[14px] font-black text-[#323130]">{doc.name}</span>
                                          <div className="flex items-center gap-2">
                                             <span className={cn("text-[10px] font-black uppercase", doc.required ? "text-[#A4262C]" : "text-[#A19F9D]")}>
                                                {doc.required ? 'إلزامي' : 'اختياري'}
                                             </span>
                                             <div className="w-1 h-1 bg-[#EDEBE9] rounded-full" />
                                             <span className={cn("text-[10px] font-bold", uploadedDoc ? "text-[#107C10]" : "text-[#D83B01]")}>
                                                {uploadedDoc ? 'تم الرفع' : 'غير متوفر'}
                                             </span>
                                          </div>
                                       </div>
                                    </div>
                                    {uploadedDoc && (
                                       <button 
                                          onClick={() => window.open(uploadedDoc.url || `${BASE_URL}/uploads/${uploadedDoc.path}`, '_blank')}
                                          className="bg-[#0078D4] text-white px-4 py-2 rounded-[4px] text-[11px] font-black hover:bg-[#005A9E] shadow-lg opacity-0 group-hover:opacity-100 transition-all active:scale-95"
                                       >
                                          عرض المستند
                                       </button>
                                    )}
                                 </div>
                               );
                            }) : (
                               <div className="col-span-2 p-12 text-center border-2 border-dashed border-[#E1DFDD] rounded-[8px] bg-[#FAF9F8]">
                                  <WarningCircle size={48} className="mx-auto mb-4 text-[#A19F9D] opacity-30" />
                                  <p className="text-[14px] font-black text-[#605E5C]">لا توجد متطلبات وثائقية محددة لهذا الطلب</p>
                               </div>
                            )}
                         </div>
                      </div>
                   </div>

                   {receipts.length > 0 && (
                      <div className="bg-white border-2 border-[#E1DFDD] rounded-[8px] overflow-hidden shadow-sm">
                         <div className="px-8 py-5 bg-[#FAF9F8] border-b-2 border-[#E1DFDD]">
                            <h4 className="text-[15px] font-black text-[#323130] flex items-center gap-3"><Receipt size={22} className="text-[#D83B01]" /> العمليات المالية (المدفوعات)</h4>
                         </div>
                         <div className="p-8 space-y-5">
                            {receipts.map(r => (
                               <div key={r.id || r._id} className={cn(
                                  "flex items-center justify-between p-6 rounded-[8px] transition-colors border-2",
                                  r.status === 'verified' ? "bg-[#DFF6DD]/30 border-[#107C10]/10" : 
                                  r.status === 'rejected' ? "bg-[#FDE7E9]/30 border-[#A4262C]/10" : 
                                  "bg-[#F3F9FF]/30 border-[#0078D4]/10"
                               )}>
                                  <div className="flex items-center gap-6">
                                     <div className={cn(
                                        "w-14 h-14 bg-white border-2 flex items-center justify-center rounded-xl shadow-sm",
                                        r.status === 'verified' ? "border-[#107C10]/20" : "border-[#0078D4]/20"
                                     )}><Receipt size={32} className={r.status === 'verified' ? "text-[#107C10]" : "text-[#0078D4]"} /></div>
                                     <div className="flex flex-col">
                                        <div className="flex items-center gap-3">
                                           <span className="text-[20px] font-black text-[#323130]">{Number(r.amount).toLocaleString()}</span>
                                           <span className="text-[12px] font-black text-[#107C10] uppercase tracking-widest">{r.currency || 'DZD'}</span>
                                           {r.status === 'pending' && (
                                              <span className="px-2 py-0.5 bg-[#FFF4CE] text-[#D83B01] text-[10px] font-black rounded-full">قيد التدقيق</span>
                                           )}
                                        </div>
                                        <div className="flex items-center gap-2 text-[11px] font-bold text-[#605E5C]">
                                           <Clock size={14}/> {new Date(r.createdAt).toLocaleString('ar-DZ')}
                                           <div className="h-3 w-[1px] bg-[#E1DFDD] mx-1" />
                                           <span className="font-mono">{(r.id || r._id).slice(-8).toUpperCase()}</span>
                                        </div>
                                     </div>
                                  </div>
                                  <div className="flex flex-col items-end gap-2">
                                     {r.status === 'pending' ? (
                                        <div className="flex items-center gap-2">
                                           <button 
                                              onClick={() => handleRejectReceipt(r)}
                                              disabled={!!actionLoading}
                                              className="px-4 py-1.5 border-2 border-[#A4262C] text-[#A4262C] rounded-[4px] text-[11px] font-black hover:bg-[#FDE7E9]"
                                           >
                                              رفض
                                           </button>
                                           <button 
                                              onClick={() => handleVerifyReceipt(r)}
                                              disabled={!!actionLoading}
                                              className="px-4 py-1.5 bg-[#107C10] text-white rounded-[4px] text-[11px] font-black hover:bg-[#0B5A0B] shadow-lg"
                                           >
                                              اعتماد
                                           </button>
                                        </div>
                                     ) : r.status === 'verified' ? (
                                        <span className="px-4 py-1.5 bg-[#DFF6DD] text-[#107C10] border border-[#107C10]/20 rounded-full text-[11px] font-black shadow-sm flex items-center gap-2">
                                           <CheckCircle size={14} weight="bold"/> عملية مؤكدة
                                        </span>
                                     ) : (
                                        <span className="px-4 py-1.5 bg-[#FDE7E9] text-[#A4262C] border border-[#A4262C]/20 rounded-full text-[11px] font-black shadow-sm flex items-center gap-2">
                                           <XCircle size={14} weight="bold"/> مرفوضة
                                        </span>
                                     )}
                                     <button 
                                        onClick={() => window.open(getAbsoluteImageUrl(r.fileUrl), '_blank')}
                                        className="text-[11px] font-black text-[#0078D4] hover:underline"
                                     >
                                        عرض الإيصال
                                     </button>
                                  </div>
                               </div>
                            ))}
                         </div>
                      </div>
                   )}
                </div>
             </div>
          </div>
          
          <div className="h-[20px] bg-white shrink-0 border-t border-[#E1DFDD]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#E1DFDD]">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-[#0078D4] rounded-[4px] flex items-center justify-center text-white shadow-lg rotate-2">
            <FileText size={32} weight="duotone" />
          </div>
          <div className="space-y-1">
            <h1 className="text-[28px] font-black text-[#323130] tracking-tight">نظام إدارة الطلبات</h1>
            <p className="text-[13px] text-[#605E5C] font-medium">معالجة تأشيرات، مراجعة ملفات، وتقارير أداء</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="bg-[#EDEBE9] p-1 rounded-[4px] flex">
            <button onClick={() => setActiveTab('list')} className={cn("px-4 py-1.5 text-[12px] font-bold transition-all rounded-[3px]", activeTab === 'list' ? "bg-white text-[#0078D4] shadow-sm" : "text-[#605E5C] hover:text-[#323130]")}>
              <div className="flex items-center gap-2"><List size={16} /> السجل</div>
            </button>
            <button onClick={() => setActiveTab('kanban')} className={cn("px-4 py-1.5 text-[12px] font-bold transition-all rounded-[3px]", activeTab === 'kanban' ? "bg-white text-[#0078D4] shadow-sm" : "text-[#605E5C] hover:text-[#323130]")}>
              <div className="flex items-center gap-2"><Kanban size={16} /> المسارات</div>
            </button>
            <button onClick={() => setActiveTab('analytics')} className={cn("px-4 py-1.5 text-[12px] font-bold transition-all rounded-[3px]", activeTab === 'analytics' ? "bg-white text-[#0078D4] shadow-sm" : "text-[#605E5C] hover:text-[#323130]")}>
              <div className="flex items-center gap-2"><ChartLine size={16} /> التحليل</div>
            </button>
          </div>
          <div className="h-8 w-[1px] bg-[#E1DFDD] mx-1" />
          <button onClick={loadAll} className="p-2.5 bg-white border border-[#E1DFDD] rounded-[4px] text-[#605E5C] hover:bg-[#F3F2F1] transition-all"><ArrowsClockwise size={18} weight="bold" /></button>
        </div>
      </div>

      {/* KPI Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
         <MetricCard label="إجمالي الملفات" value={applications.length} icon={<FileText size={20} />} color="#323130" sub={`+${applications.filter(a => new Date(a.createdAt).toDateString() === new Date().toDateString()).length} اليوم`} />
         <MetricCard label="بانتظار المراجعة" value={applications.filter(a => a.stage === 'submitted').length} icon={<CircleDashed size={20} />} color="#0078D4" sub="يتطلب انتباه" accent />
         <MetricCard label="تمت الموافقة" value={applications.filter(a => a.stage === 'approved').length} icon={<CheckCircle size={20} />} color="#107C10" sub={`${Math.round((applications.filter(a => a.stage === 'approved').length / (applications.length || 1)) * 100)}% معدل القبول`} />
         <MetricCard label="وثائق ناقصة" value={applications.filter(a => a.stage === 'missing_docs').length} icon={<WarningCircle size={20} />} color="#D83B01" sub="تتطلب متابعة" />
      </div>

      {activeTab === 'analytics' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in slide-in-from-bottom-4 duration-500">
           <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-6 shadow-sm h-[400px]">
              <h3 className="text-[15px] font-black text-[#323130] mb-6 border-b pb-4">توزيع حالات الطلبات</h3>
              <div className="h-[280px]" dir="ltr">
                 <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                       <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="value" nameKey="name">
                          {statusPieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                       </Pie>
                       <RechartsTooltip />
                       <Legend verticalAlign="bottom" height={36}/>
                    </PieChart>
                 </ResponsiveContainer>
              </div>
           </div>

           <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-6 shadow-sm h-[400px]">
              <h3 className="text-[15px] font-black text-[#323130] mb-6 border-b pb-4">أكثر الخدمات طلباً</h3>
              <div className="h-[280px]" dir="ltr">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={serviceData} layout="vertical">
                       <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E1DFDD" />
                       <XAxis type="number" axisLine={false} tickLine={false} />
                       <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} width={100} tick={{ fontSize: 11, fontWeight: 600 }} />
                       <RechartsTooltip />
                       <Bar dataKey="value" name="العدد" radius={[0, 4, 4, 0]}>
                          {serviceData.map((entry, index) => <Cell key={index} fill={entry.fill} />)}
                       </Bar>
                    </BarChart>
                 </ResponsiveContainer>
              </div>
           </div>
        </div>
      ) : activeTab === 'kanban' ? (
        <div className="flex gap-6 h-[72vh] overflow-x-auto pb-4 custom-scrollbar animate-in fade-in duration-500">
           {Object.keys(STAGES).map(stageKey => (
              <div key={stageKey} className="flex-1 min-w-[340px] bg-[#F8F9FA] rounded-[10px] flex flex-col border-2 border-[#E1DFDD] shadow-sm">
                 <div className="p-5 bg-white border-b-2 border-[#E1DFDD] flex items-center justify-between rounded-t-[10px]">
                    <div className="flex items-center gap-3">
                       <div className="w-3 h-3 rounded-full" style={{ backgroundColor: STAGES[stageKey].color }} />
                       <h3 className="text-[14px] font-black text-[#323130] uppercase tracking-wider">{STAGES[stageKey].label}</h3>
                    </div>
                    <span className="text-[11px] font-black bg-[#F3F2F1] text-[#605E5C] px-3 py-1 rounded-full border">
                       {filtered.filter(a => a.stage === stageKey).length}
                    </span>
                 </div>
                 <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                    {filtered.filter(a => a.stage === stageKey).map(app => (
                       <div key={app.id || app._id} onClick={() => viewDetail(app)} 
                          className="bg-white p-5 rounded-[8px] shadow-sm border border-[#E1DFDD] hover:border-[#0078D4] hover:shadow-md cursor-pointer transition-all group relative overflow-hidden">
                          <div className="absolute top-0 right-0 w-1 h-full" style={{ backgroundColor: STAGES[stageKey].color }} />
                          <div className="flex justify-between items-start mb-4">
                             <span className="text-[10px] font-mono font-black text-[#0078D4] bg-[#E3F2FD] px-2 py-0.5 rounded">{app.referenceCode || app.refCode || 'NO_REF'}</span>
                             <div className="text-[10px] font-bold text-[#A19F9D] flex items-center gap-1"><Clock size={12}/> {new Date(app.createdAt).toLocaleDateString('ar-DZ')}</div>
                          </div>
                          <div className="text-[15px] font-black text-[#323130] mb-4 group-hover:text-[#0078D4] transition-colors">{app._user?.displayName}</div>
                          <div className="space-y-2 mb-4 bg-[#FAF9F8] p-3 rounded-lg border border-[#EDEBE9]">
                             <div className="flex items-center gap-2 text-[12px] text-[#323130] font-black">
                                <Globe size={16} className="text-[#107C10]" /> {app._destination?.country}
                             </div>
                             <div className="flex items-center gap-2 text-[11px] text-[#605E5C] font-bold">
                                <Briefcase size={16} className="text-[#0078D4]" /> {app._service?.name}
                             </div>
                          </div>
                          <div className="flex items-center justify-between">
                             <div className="flex -space-x-2 rtl:space-x-reverse">
                                <div className="w-8 h-8 rounded-full border-2 border-white bg-[#0078D4] text-white flex items-center justify-center text-[10px] font-black shadow-sm">{app._user?.displayName?.[0]}</div>
                                {app.feeAmount > 0 && <div className="w-8 h-8 rounded-full border-2 border-white bg-[#107C10] text-white flex items-center justify-center shadow-sm"><CurrencyDollar size={16}/></div>}
                                {app.hasReceipt && <div className="w-8 h-8 rounded-full border-2 border-white bg-[#D83B01] text-white flex items-center justify-center shadow-sm animate-pulse" title="إيصال دفع متاح"><Receipt size={16}/></div>}
                             </div>
                             <button className="p-2 text-[#A19F9D] hover:text-[#0078D4] hover:bg-[#F3F2F1] rounded-full transition-all opacity-0 group-hover:opacity-100"><Eye size={18} weight="bold"/></button>
                          </div>
                       </div>
                    ))}
                    {filtered.filter(a => a.stage === stageKey).length === 0 && (
                       <div className="h-32 border-2 border-dashed border-[#E1DFDD] rounded-lg flex items-center justify-center text-[12px] font-bold text-[#A19F9D] opacity-50">
                          لا توجد طلبات هنا
                       </div>
                    )}
                 </div>
              </div>
           ))}
        </div>
      ) : (
        <div className="space-y-4 animate-in slide-in-from-bottom-4 duration-500">
           {/* Enhanced Filter Bar */}
           <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-4 shadow-sm flex flex-wrap items-center gap-4">
              <div className="relative flex-1 min-w-[240px]">
                 <MagnifyingGlass className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A19F9D]" size={16} />
                 <input type="text" placeholder="بحث بالاسم، الكود، أو الوجهة..." 
                   className="w-full h-10 pr-10 pl-4 bg-[#F8F8F8] border border-[#E1DFDD] rounded-[4px] text-[12px] font-bold outline-none focus:border-[#0078D4]"
                   value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <select className="h-10 px-4 bg-[#F8F8F8] border border-[#E1DFDD] rounded-[4px] text-[12px] font-bold outline-none"
                value={filters.status} onChange={e => setFilters({...filters, status: e.target.value})}>
                <option value="">كل المراحل</option>
                {Object.entries(STAGES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
              <select className="h-10 px-4 bg-[#F8F8F8] border border-[#E1DFDD] rounded-[4px] text-[12px] font-bold outline-none"
                value={filters.serviceId} onChange={e => setFilters({...filters, serviceId: e.target.value})}>
                <option value="">كل الخدمات</option>
                {services.map(s => <option key={s.id || s._id} value={s.id || s._id}>{s.name}</option>)}
              </select>
              <button onClick={() => setFilters({status:'', serviceId:'', destinationId:'', startDate:'', endDate:''})} className="text-[11px] font-bold text-[#A4262C] hover:underline">مسح</button>
           </div>

           {/* Table View */}
           <div className="bg-white border border-[#E1DFDD] rounded-[4px] shadow-sm overflow-hidden">
              <table className="w-full text-right">
                 <thead>
                    <tr className="bg-[#FAF9F8] border-b border-[#E1DFDD]">
                       <th className="px-6 py-4 text-[11px] font-black text-[#323130] uppercase tracking-widest">معرف الطلب</th>
                       <th className="px-6 py-4 text-[11px] font-black text-[#323130] uppercase tracking-widest">مقدم الطلب</th>
                       <th className="px-6 py-4 text-[11px] font-black text-[#323130] uppercase tracking-widest">التفاصيل</th>
                       <th className="px-6 py-4 text-[11px] font-black text-[#323130] uppercase tracking-widest">حالة الملف</th>
                       <th className="px-6 py-4 text-[11px] font-black text-[#323130] uppercase tracking-widest text-left">تاريخ التقديم</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-[#EDEBE9]">
                    {filtered.map(app => (
                       <tr key={app.id || app._id} onClick={() => viewDetail(app)} className="hover:bg-[#F3F9FF] transition-all cursor-pointer group">
                          <td className="px-6 py-5">
                             <span className="text-[12px] font-mono font-black text-[#0078D4] bg-[#E3F2FD] px-3 py-1 rounded-[4px] border border-[#0078D4]/10 shadow-sm">{app.referenceCode || app.refCode || (app.id || app._id).slice(-8).toUpperCase()}</span>
                          </td>
                          <td className="px-6 py-5">
                             <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full bg-[#FAF9F8] border-2 border-[#E1DFDD] flex items-center justify-center text-[14px] font-black text-[#0078D4] shadow-inner group-hover:scale-110 transition-transform">{app._user?.displayName?.[0]}</div>
                                <div className="flex flex-col">
                                   <span className="text-[14px] font-black text-[#323130] group-hover:text-[#0078D4] transition-colors">{app._user?.displayName}</span>
                                   <span className="text-[11px] text-[#A19F9D] font-medium">{app._user?.email}</span>
                                </div>
                             </div>
                          </td>
                          <td className="px-6 py-5">
                             <div className="flex flex-col gap-1.5">
                                <div className="flex items-center gap-2 text-[13px] font-black text-[#323130]">
                                   <Globe size={16} className="text-[#107C10]" /> {app._destination?.country}
                                </div>
                                <div className="flex items-center gap-2 text-[11px] text-[#605E5C] font-bold">
                                   <Briefcase size={16} className="text-[#0078D4]" /> {app._service?.name}
                                </div>
                             </div>
                          </td>
                          <td className="px-6 py-5">
                             <div className="flex items-center gap-3">
                                <div className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: STAGES[app.stage]?.color || STAGES.submitted.color }} />
                                <span className={cn("text-[11px] font-black px-3 py-1 rounded-full border shadow-sm transition-all", 
                                   app.stage === 'approved' ? "bg-[#DFF6DD] text-[#107C10] border-[#107C10]/20" : 
                                   app.stage === 'rejected' ? "bg-[#FDE7E9] text-[#A4262C] border-[#A4262C]/20" : 
                                   app.stage === 'missing_docs' ? "bg-[#FFF4CE] text-[#D83B01] border-[#D83B01]/20" :
                                   "bg-white text-[#605E5C] border-[#E1DFDD]"
                                )}>{STAGES[app.stage]?.label || STAGES.submitted.label}</span>
                             </div>
                          </td>
                          <td className="px-6 py-5 text-left">
                             <div className="flex flex-col items-end">
                                <span className="text-[12px] font-black text-[#323130]">{new Date(app.createdAt).toLocaleDateString('ar-DZ')}</span>
                                <span className="text-[10px] text-[#A19F9D] font-bold tracking-tighter uppercase">{new Date(app.createdAt).toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })}</span>
                             </div>
                          </td>
                       </tr>
                    ))}
                 </tbody>
              </table>
              <div className="px-6 py-4 bg-[#FAF9F8] border-t border-[#E1DFDD] flex items-center justify-between">
                 <span className="text-[12px] font-bold text-[#605E5C]">عرض {filtered.length} من أصل {applications.length} طلب</span>
                 <button onClick={handleExport} className="text-[11px] font-black text-[#0078D4] flex items-center gap-2 hover:underline"><DownloadSimple size={14}/> تصدير القائمة (Excel)</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

/* ─── Sub-components ─── */

const MetricCard = ({ label, value, icon, color, sub, accent }: any) => (
  <div className={cn("bg-white border border-[#E1DFDD] rounded-[4px] p-5 shadow-sm relative overflow-hidden group", accent && "border-r-[4px] border-r-[#0078D4]")}>
     <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] font-black text-[#605E5C] uppercase tracking-widest">{label}</span>
        <div className="text-[#A19F9D] group-hover:text-[#0078D4] transition-colors">{icon}</div>
     </div>
     <div className="text-[28px] font-black text-[#323130] leading-none mb-3" style={{ color }}>{value}</div>
     <div className="text-[10px] font-bold text-[#A19F9D] border-t border-[#F3F2F1] pt-2">{sub}</div>
  </div>
);

const TimelineItem = ({ active, title, date, status }: any) => (
  <div className="relative pr-6">
     <div className={cn("absolute right-[-21px] top-0 w-4 h-4 rounded-full border-4 border-white transition-colors shadow-sm", active ? "bg-[#107C10]" : "bg-[#EDEBE9]")} />
     <div className="flex flex-col">
        <span className={cn("text-[13px] font-black", active ? "text-[#323130]" : "text-[#A19F9D]")}>{title}</span>
        {status && <span className="text-[10px] font-black text-[#0078D4] uppercase">{status}</span>}
        <span className="text-[10px] text-[#605E5C] font-medium">{date}</span>
     </div>
  </div>
);

const DataPoint = ({ label, value, icon }: any) => (
  <div className="space-y-1">
     <div className="flex items-center gap-1.5 text-[10px] uppercase font-black text-[#A19F9D]">
        {icon} {label}
     </div>
     <p className="text-[13px] font-black text-[#323130]">{value || '—'}</p>
  </div>
);

export default ApplicationsPage;

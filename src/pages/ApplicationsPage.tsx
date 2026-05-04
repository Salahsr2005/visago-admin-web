import React, { useEffect, useState, useMemo } from 'react';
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
import { api } from '@/lib/api';
import { showClayToast } from '@/components/clay/ClayToast';
import { cn } from '@/lib/utils';

const COLORS = ['#0078D4', '#107C10', '#D83B01', '#5C2D91', '#FFB900', '#00B7C3', '#E3008C', '#004578'];
const STATUS_LABELS: Record<string, string> = { pending: 'قيد المراجعة', approved: 'تمت الموافقة', rejected: 'مرفوض' };
const STATUS_COLORS: Record<string, string> = { pending: '#0078D4', approved: '#107C10', rejected: '#A4262C' };
const STATUS_BG: Record<string, string> = { pending: '#E1DFDD', approved: '#DFF6DD', rejected: '#FDE7E9' };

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

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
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
        const dest = app.destination || destList.find((d: any) => (d.id || d._id) === app.destinationId);
        const svc = dest?.serviceType || app.serviceType || app.service || svcList.find((s: any) => (s.id || s._id) === (app.serviceTypeId || app.serviceId || dest?.serviceTypeId));
        const user = app.user;
        return {
          ...app,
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
  };

  const filtered = useMemo(() => {
    let list = [...applications];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(a =>
        (a.refCode || a.referenceCode || '').toLowerCase().includes(q) ||
        (a._destination?.country || '').toLowerCase().includes(q) ||
        (a._service?.name || '').toLowerCase().includes(q) ||
        (a._user?.email || '').toLowerCase().includes(q) ||
        (a._user?.displayName || '').toLowerCase().includes(q)
      );
    }
    if (filters.status) list = list.filter(a => a.status === filters.status);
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

  const handleStatusUpdate = async (app: any, newStatus: string) => {
    const id = app.id || app._id;
    setActionLoading(id);
    try {
       if(newStatus === 'approved') await api.patch(`/application/${id}/approve`);
       else if(newStatus === 'rejected') await api.patch(`/application/${id}/reject`);
       else await api.put(`/application/${id}`, { status: newStatus });
       
       showClayToast('success', 'تم تحديث حالة الطلب بنجاح');
       loadAll();
       if (selected && (selected.id || selected._id) === id) {
         setSelected(prev => ({ ...prev, status: newStatus }));
       }
    } catch (err: any) { showClayToast('error', err.message); }
    finally { setActionLoading(''); }
  };

  // Analytics Data Preparation
  const statusPieData = useMemo(() => {
    const counts: Record<string, number> = { pending: 0, approved: 0, rejected: 0 };
    applications.forEach(a => { if (counts[a.status] !== undefined) counts[a.status]++; });
    return Object.entries(counts).map(([k, v]) => ({ name: STATUS_LABELS[k], value: v, color: STATUS_COLORS[k] })).filter(d => d.value > 0);
  }, [applications]);

  const serviceData = useMemo(() => {
    const counts: Record<string, number> = {};
    applications.forEach(a => {
      const name = a._service?.name || 'أخرى';
      counts[name] = (counts[name] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value], i) => ({ name, value, fill: COLORS[i % COLORS.length] })).sort((a, b) => b.value - a.value);
  }, [applications]);

  /* ─── DETAIL VIEW MODAL ─── */
  if (selected) {
    const rConfig = effectiveConfig || selected._destination || {};
    const dId = selected.id || selected._id;
    return (
      <div className="fixed inset-0 bg-[#252423]/60 backdrop-blur-sm z-[100] flex justify-end">
        <div className="w-full max-w-[900px] bg-[#FAFAFA] h-full shadow-2xl animate-in slide-in-from-left duration-300 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="h-[70px] bg-white border-b border-[#E1DFDD] flex items-center justify-between px-8 shrink-0">
             <div className="flex items-center gap-4">
                <button onClick={() => setSelected(null)} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F3F2F1] transition-all"><ArrowRight size={20} /></button>
                <div className="h-8 w-[1px] bg-[#E1DFDD]" />
                <div className="flex flex-col">
                   <h2 className="text-[18px] font-black text-[#323130] leading-tight">تفاصيل الملف الرقمي</h2>
                   <span className="text-[11px] font-mono font-bold text-[#0078D4]">{selected.refCode || dId}</span>
                </div>
             </div>
             <div className="flex items-center gap-3">
                {selected.status === 'pending' && (
                   <>
                      <button onClick={() => handleStatusUpdate(selected, 'rejected')} disabled={!!actionLoading} className="px-6 py-2 border border-[#A4262C] text-[#A4262C] rounded-[4px] text-[12px] font-black hover:bg-[#FDE7E9] transition-all">رفض الطلب</button>
                      <button onClick={() => handleStatusUpdate(selected, 'approved')} disabled={!!actionLoading} className="px-6 py-2 bg-[#107C10] text-white rounded-[4px] text-[12px] font-black hover:bg-[#0B5A0B] transition-all shadow-lg">الموافقة النهائية</button>
                   </>
                )}
                {selected.status !== 'pending' && (
                   <span className={cn("px-4 py-2 text-[12px] font-black rounded-[4px]", 
                      selected.status === 'approved' ? "bg-[#DFF6DD] text-[#107C10]" : "bg-[#FDE7E9] text-[#A4262C]"
                   )}>{STATUS_LABELS[selected.status]}</span>
                )}
             </div>
          </div>

          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left: User Profile & Timeline */}
                <div className="space-y-6">
                   <div className="bg-white border border-[#E1DFDD] rounded-[8px] p-6 shadow-sm text-center">
                      <div className="w-20 h-20 bg-[#0078D4] text-white rounded-full mx-auto flex items-center justify-center text-[32px] font-black mb-4 shadow-xl border-4 border-white">
                         {selected._user?.displayName?.[0] || 'U'}
                      </div>
                      <h3 className="text-[18px] font-black text-[#323130] mb-1">{selected._user?.displayName}</h3>
                      <p className="text-[12px] text-[#605E5C] font-medium">{selected._user?.email}</p>
                      <div className="mt-6 pt-6 border-t border-[#F3F2F1] grid grid-cols-2 gap-4">
                         <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-[#A19F9D]">رقم الهاتف</span>
                            <p className="text-[12px] font-bold text-[#323130]">{selected._user?.phoneNumber || '—'}</p>
                         </div>
                         <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-[#A19F9D]">الولاية</span>
                            <p className="text-[12px] font-bold text-[#323130]">{wilayaName || '—'}</p>
                         </div>
                      </div>
                   </div>

                   <div className="bg-white border border-[#E1DFDD] rounded-[8px] p-6 shadow-sm">
                      <h4 className="text-[13px] font-black text-[#323130] mb-6 flex items-center gap-2 border-b pb-3 uppercase tracking-wider"><Clock size={18} className="text-[#0078D4]" /> تتبع الحالة</h4>
                      <div className="relative border-r-2 border-[#F3F2F1] pr-6 space-y-8">
                         <TimelineItem active title="تسجيل الطلب" date={new Date(selected.createdAt).toLocaleString('ar-DZ')} />
                         <TimelineItem active={selected.status !== 'pending'} title="المراجعة التقنية" date={selected.updatedAt ? new Date(selected.updatedAt).toLocaleString('ar-DZ') : '...'} />
                         <TimelineItem active={selected.status !== 'pending'} title="القرار النهائي" status={STATUS_LABELS[selected.status]} />
                      </div>
                   </div>
                </div>

                {/* Right: Service Details & Documents */}
                <div className="lg:col-span-2 space-y-6">
                   <div className="bg-white border border-[#E1DFDD] rounded-[8px] overflow-hidden shadow-sm">
                      <div className="px-6 py-4 bg-[#F8F8F8] border-b border-[#E1DFDD] flex items-center justify-between">
                         <h4 className="text-[14px] font-black text-[#323130] flex items-center gap-2"><MapPin size={18} className="text-[#107C10]" /> بيانات الخدمة والوجهة</h4>
                         <span className="px-3 py-1 bg-white border border-[#E1DFDD] rounded-full text-[11px] font-bold text-[#605E5C]">{selected._service?.name}</span>
                      </div>
                      <div className="p-6 grid grid-cols-2 md:grid-cols-3 gap-6">
                         <DataPoint label="الوجهة" value={selected._destination?.country} icon={<Globe size={14} />} />
                         <DataPoint label="الرسوم" value={`${Number(rConfig.feeAmount || 0).toLocaleString()} ${rConfig.feeCurrency || 'DZD'}`} icon={<CurrencyDollar size={14} />} />
                         <DataPoint label="المدة" value={`${rConfig.daysMin || 1}-${rConfig.daysMax || 30} يوم`} icon={<Clock size={14} />} />
                      </div>
                   </div>

                   <div className="bg-white border border-[#E1DFDD] rounded-[8px] overflow-hidden shadow-sm">
                      <div className="px-6 py-4 bg-[#F8F8F8] border-b border-[#E1DFDD]">
                         <h4 className="text-[14px] font-black text-[#323130] flex items-center gap-2"><IdentificationCard size={18} className="text-[#0078D4]" /> الوثائق والمرفقات</h4>
                      </div>
                      <div className="p-6">
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {Object.entries(rConfig.requiredDocs || {}).map(([name, isRequired]) => (
                               <div key={name} className="flex items-center justify-between p-4 bg-[#F9FAFB] border border-[#EDEBE9] rounded-[6px] hover:border-[#0078D4] transition-all group">
                                  <div className="flex items-center gap-3">
                                     <div className="w-10 h-10 bg-white rounded-[4px] border flex items-center justify-center text-[#605E5C] group-hover:text-[#0078D4]">
                                        {name.toLowerCase().includes('passport') ? <IdentificationBadge size={24} /> : <FilePdf size={24} />}
                                     </div>
                                     <div className="flex flex-col">
                                        <span className="text-[13px] font-black text-[#323130]">{name}</span>
                                        <span className={cn("text-[10px] font-bold uppercase", isRequired ? "text-[#A4262C]" : "text-[#A19F9D]")}>
                                           {isRequired ? 'إلزامي' : 'اختياري'}
                                        </span>
                                     </div>
                                  </div>
                                  <button className="text-[11px] font-black text-[#0078D4] hover:underline flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                     <Eye size={14} /> عرض
                                  </button>
                               </div>
                            ))}
                         </div>
                      </div>
                   </div>

                   {receipts.length > 0 && (
                      <div className="bg-white border border-[#E1DFDD] rounded-[8px] overflow-hidden shadow-sm">
                         <div className="px-6 py-4 bg-[#F8F8F8] border-b border-[#E1DFDD]">
                            <h4 className="text-[14px] font-black text-[#323130] flex items-center gap-2"><Receipt size={18} className="text-[#D83B01]" /> إيصالات الدفع الرقمية</h4>
                         </div>
                         <div className="p-6 space-y-4">
                            {receipts.map(r => (
                               <div key={r.id || r._id} className="flex items-center justify-between p-4 border border-[#EDEBE9] rounded-[6px] hover:bg-[#F3F9FF]">
                                  <div className="flex items-center gap-4">
                                     <div className="w-12 h-12 bg-white border flex items-center justify-center rounded-[4px]"><Receipt size={24} className="text-[#107C10]" /></div>
                                     <div className="flex flex-col">
                                        <span className="text-[14px] font-black text-[#323130]">{Number(r.amount).toLocaleString()} {r.currency || 'DZD'}</span>
                                        <span className="text-[11px] text-[#605E5C] font-mono">{r.transactionReference || 'No Ref'}</span>
                                     </div>
                                  </div>
                                  <span className="px-3 py-1 bg-[#DFF6DD] text-[#107C10] rounded-full text-[10px] font-black">مُثبت</span>
                               </div>
                            ))}
                         </div>
                      </div>
                   )}
                </div>
             </div>
          </div>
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
         <MetricCard label="بانتظار المراجعة" value={applications.filter(a => a.status === 'pending').length} icon={<CircleDashed size={20} />} color="#0078D4" sub="يتطلب انتباه" accent />
         <MetricCard label="تمت الموافقة" value={applications.filter(a => a.status === 'approved').length} icon={<CheckCircle size={20} />} color="#107C10" sub={`${Math.round((applications.filter(a => a.status === 'approved').length / (applications.length || 1)) * 100)}% معدل القبول`} />
         <MetricCard label="ملفات مرفوضة" value={applications.filter(a => a.status === 'rejected').length} icon={<XCircle size={20} />} color="#A4262C" sub="تتطلب إعادة تقديم" />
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
        <div className="flex gap-4 h-[70vh] overflow-x-auto pb-4 custom-scrollbar animate-in fade-in duration-500">
           {['pending', 'approved', 'rejected'].map(status => (
              <div key={status} className="flex-1 min-w-[320px] bg-[#F3F2F1] rounded-[6px] flex flex-col border border-[#E1DFDD]">
                 <div className="p-4 bg-white border-b border-[#E1DFDD] flex items-center justify-between rounded-t-[6px]">
                    <div className="flex items-center gap-2">
                       <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[status] }} />
                       <h3 className="text-[13px] font-black text-[#323130] uppercase tracking-wide">{STATUS_LABELS[status]}</h3>
                    </div>
                    <span className="text-[10px] font-black bg-[#F3F2F1] text-[#605E5C] px-2 py-0.5 rounded-[2px]">
                       {filtered.filter(a => a.status === status).length}
                    </span>
                 </div>
                 <div className="flex-1 overflow-y-auto p-3 space-y-3">
                    {filtered.filter(a => a.status === status).map(app => (
                       <div key={app.id || app._id} onClick={() => viewDetail(app)} 
                          className="bg-white p-4 rounded-[4px] shadow-sm border border-[#E1DFDD] hover:border-[#0078D4] cursor-pointer transition-all group border-r-4"
                          style={{ borderRightColor: STATUS_COLORS[status] }}>
                          <div className="flex justify-between items-start mb-2">
                             <span className="text-[10px] font-mono font-bold text-[#A19F9D]">{app.refCode || 'No Ref'}</span>
                             <DotsThreeVertical size={16} className="text-[#A19F9D]" />
                          </div>
                          <div className="text-[14px] font-black text-[#323130] mb-3">{app._user?.displayName}</div>
                          <div className="space-y-1.5">
                             <div className="flex items-center gap-1.5 text-[11px] text-[#605E5C] font-bold">
                                <MapPin size={14} className="text-[#107C10]" /> {app._destination?.country}
                             </div>
                             <div className="flex items-center gap-1.5 text-[11px] text-[#605E5C] font-bold">
                                <Briefcase size={14} className="text-[#0078D4]" /> {app._service?.name}
                             </div>
                          </div>
                          <div className="mt-4 pt-3 border-t border-[#F3F2F1] flex items-center justify-between">
                             <span className="text-[10px] font-bold text-[#A19F9D]">{new Date(app.createdAt).toLocaleDateString('ar-DZ')}</span>
                             <div className="w-6 h-6 rounded-full bg-[#EDEBE9] flex items-center justify-center text-[10px] font-black text-[#323130]">{app._user?.displayName?.[0]}</div>
                          </div>
                       </div>
                    ))}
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
                <option value="">كل الحالات</option>
                {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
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
                          <td className="px-6 py-4">
                             <span className="text-[11px] font-mono font-black text-[#0078D4] bg-[#E3F2FD] px-2 py-1 rounded-[2px]">{app.refCode || (app.id || app._id).slice(-8).toUpperCase()}</span>
                          </td>
                          <td className="px-6 py-4">
                             <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-[#F3F2F1] border border-[#E1DFDD] flex items-center justify-center text-[13px] font-black text-[#323130]">{app._user?.displayName?.[0]}</div>
                                <div className="flex flex-col">
                                   <span className="text-[13px] font-black text-[#323130]">{app._user?.displayName}</span>
                                   <span className="text-[10px] text-[#A19F9D]">{app._user?.email}</span>
                                </div>
                             </div>
                          </td>
                          <td className="px-6 py-4">
                             <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#323130]">
                                   <MapPin size={14} className="text-[#107C10]" /> {app._destination?.country}
                                </div>
                                <div className="flex items-center gap-1.5 text-[11px] text-[#605E5C]">
                                   <ShieldCheck size={14} className="text-[#0078D4]" /> {app._service?.name}
                                </div>
                             </div>
                          </td>
                          <td className="px-6 py-4">
                             <div className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[app.status] }} />
                                <span className={cn("text-[10px] font-black px-2 py-0.5 rounded-[2px]", 
                                   app.status === 'approved' ? "bg-[#DFF6DD] text-[#107C10]" : 
                                   app.status === 'pending' ? "bg-[#E3F2FD] text-[#0078D4]" : "bg-[#FDE7E9] text-[#A4262C]"
                                )}>{STATUS_LABELS[app.status]}</span>
                             </div>
                          </td>
                          <td className="px-6 py-4 text-left">
                             <span className="text-[11px] font-bold text-[#605E5C]">{new Date(app.createdAt).toLocaleDateString('ar-DZ')}</span>
                          </td>
                       </tr>
                    ))}
                 </tbody>
              </table>
              <div className="px-6 py-4 bg-[#FAF9F8] border-t border-[#E1DFDD] flex items-center justify-between">
                 <span className="text-[12px] font-bold text-[#605E5C]">عرض {filtered.length} من أصل {applications.length} طلب</span>
                 <button className="text-[11px] font-black text-[#0078D4] flex items-center gap-2 hover:underline"><DownloadSimple size={14}/> تصدير القائمة (Excel)</button>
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

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Plus, PencilSimple, Trash, ChartLineUp,
  MapPin, MagnifyingGlass, Funnel, XCircle,
  Rows, SquaresFour, CaretCircleRight, Info, CheckCircle, Warning,
  Coins, Calendar, ListChecks, UploadSimple, Image as ImageIcon,
  ClockAfternoon, ListNumbers, Globe, CurrencyDollar, TrendUp,
  CheckSquare, Path, Clock, Briefcase, FileText
} from '@phosphor-icons/react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, 
  ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell,
  BarChart, Bar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';
import { cn, compressImage, getAbsoluteImageUrl } from '@/lib/utils';
import { api } from '@/lib/api';
import { showClayToast } from '@/components/clay/ClayToast';

interface Destination {
  id?: string; 
  _id?: string; 
  country: string; 
  serviceTypeId?: string;
  receiptTriggerMode?: string; 
  feeAmount?: number; 
  feeCurrency?: string; 
  feeNotes?: string;
  daysMin?: number; 
  daysMax?: number; 
  uploadEnabled?: boolean;
  imageUrl?: string; 
  image?: string;
  icon?: string;
  requiredDocs?: Record<string, boolean>; 
  timelineMilestones?: Record<string, string>;
  serviceType?: any;
}

const emptyDest: Destination = {
  country: '', serviceTypeId: '', receiptTriggerMode: 'after_approval',
  feeAmount: 0, feeCurrency: 'DZD', feeNotes: '', daysMin: 1, daysMax: 30,
  uploadEnabled: true, timelineMilestones: {}, requiredDocs: {}
};

const getId = (d: any) => d?._id || d?.id || '';
const COLORS = ['#0078D4', '#107C10', '#A4262C', '#FFB900', '#5C2D91', '#00B7C3', '#E3008C'];

const DestinationsPage: React.FC = () => {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [effectiveConfigs, setEffectiveConfigs] = useState<Map<string, any>>(new Map());
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Destination | null>(null);
  const [form, setForm] = useState<Destination>(emptyDest);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [detailDest, setDetailDest] = useState<Destination | null>(null);

  // Builder States
  const [docList, setDocList] = useState<{name: string, required: boolean}[]>([]);
  const [milestoneList, setMilestoneList] = useState<{key: string, value: string}[]>([]);
  const [newDocName, setNewDocName] = useState('');
  const [newMilestoneKey, setNewMilestoneKey] = useState('');
  const [newMilestoneVal, setNewMilestoneVal] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [destRes, svcRes, appRes] = await Promise.all([
        api.get('/destination'),
        api.get('/service'),
        api.get('/application').catch(() => [])
      ]);
      const svcList = Array.isArray(svcRes) ? svcRes : svcRes?.data || [];
      const destList = Array.isArray(destRes) ? destRes : destRes?.data || [];
      const appList = Array.isArray(appRes) ? appRes : appRes?.data || [];
      
      setServices(svcList);
      setApplications(appList);
      
      const enriched = destList.map((d: any) => ({
        ...d,
        serviceType: d.serviceType || svcList.find((s: any) => getId(s) === (d.serviceTypeId || getId(d.serviceType || {})))
      }));
      setDestinations(enriched);
      
      const configs = new Map<string, any>();
      // We'll fetch configs as needed or lazily to keep things productive
      setEffectiveConfigs(configs);
    } catch (err: any) {
      showClayToast('error', 'فشل تحميل البيانات الجغرافية');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const fetchEffective = async (d: Destination) => {
    if (effectiveConfigs.has(getId(d))) return;
    try {
      const cfg = await api.get(`/destination/${getId(d)}/effective-config`);
      setEffectiveConfigs(prev => new Map(prev).set(getId(d), cfg));
    } catch (e) {}
  };

  const openCreate = () => { 
    setEditing(null); 
    setForm(emptyDest); 
    setDocList([]);
    setMilestoneList([]);
    setSelectedFile(null); 
    setPreviewUrl(null); 
    setShowForm(true); 
  };
  
  const openEdit = (d: Destination) => { 
    setEditing(d); 
    setForm({ ...d, serviceTypeId: d.serviceTypeId || getId(d.serviceType || {}) }); 
    setDocList(Object.entries(d.requiredDocs || {}).map(([name, required]) => ({ name, required })));
    setMilestoneList(Object.entries(d.timelineMilestones || {}).map(([key, value]) => ({ key, value: value as string })));
    setSelectedFile(null); 
    setPreviewUrl(d.imageUrl || d.image || d.icon || null); 
    setShowForm(true); 
  };

  const addDoc = () => {
    if (!newDocName.trim()) return;
    setDocList([...docList, { name: newDocName.trim(), required: true }]);
    setNewDocName('');
  };

  const addMilestone = () => {
    if (!newMilestoneKey.trim() || !newMilestoneVal.trim()) return;
    setMilestoneList([...milestoneList, { key: newMilestoneKey.trim(), value: newMilestoneVal.trim() }]);
    setNewMilestoneKey('');
    setNewMilestoneVal('');
  };

  const handleSave = async () => {
    if (!form.country.trim() || !form.serviceTypeId) {
      showClayToast('warning', 'يرجى اختيار الدولة وفئة الخدمة.');
      return;
    }

    setSaving(true);
    try {
      const id = getId(editing);
      const formData = new FormData();
      
      const appendNested = (fd: FormData, key: string, obj: any) => {
        if (obj && typeof obj === 'object') {
           Object.entries(obj).forEach(([k, v]) => {
              if (Array.isArray(v)) {
                 v.forEach((item, i) => fd.append(`${key}[${k}][${i}]`, String(item)));
              } else {
                 fd.append(`${key}[${k}]`, String(v));
              }
           });
        }
      };

      formData.append('country', form.country);
      formData.append('serviceType', form.serviceTypeId);
      formData.append('receiptTriggerMode', form.receiptTriggerMode || 'after_approval');
      formData.append('feeAmount', String(form.feeAmount || 0));
      formData.append('feeCurrency', form.feeCurrency || 'DZD');
      formData.append('feeNotes', form.feeNotes || '');
      formData.append('daysMin', String(form.daysMin || 1));
      formData.append('daysMax', String(form.daysMax || 30));
      formData.append('uploadEnabled', String(form.uploadEnabled));

      const docsObj: Record<string, boolean> = {};
      docList.forEach(d => { docsObj[d.name] = d.required; });
      appendNested(formData, 'requiredDocs', docsObj);

      const milestonesObj: Record<string, string> = {};
      milestoneList.forEach(m => { milestonesObj[m.key] = m.value; });
      appendNested(formData, 'timelineMilestones', milestonesObj);

      if (selectedFile) {
        const compressed = await compressImage(selectedFile, 800, 450, 0.7);
        formData.append('image', compressed, 'destination.jpg');
      }

      if (id) {
        await api.upload(`/destination/${id}`, formData, 'PUT');
      } else {
        await api.upload('/destination', formData, 'POST');
      }

      showClayToast('success', id ? 'تم تحديث الوجهة بنجاح' : 'تم إضافة الوجهة بنجاح');
      setShowForm(false);
      loadData();
    } catch (err: any) {
      showClayToast('error', err.message || 'فشل حفظ الوجهة');
    } finally {
      setSaving(false);
    }
  };

  const deleteDest = async (d: Destination) => {
    if (!window.confirm('حذف الوجهة سيؤدي لإزالة كافة التخصيصات الجغرافية. هل أنت متأكد؟')) return;
    try {
      await api.delete(`/destination/${getId(d)}`);
      showClayToast('success', 'تم الحذف');
      if (detailDest && getId(detailDest) === getId(d)) setDetailDest(null);
      loadData();
    } catch (err: any) {
      showClayToast('error', 'فشل الحذف');
    }
  };

  const toggleUpload = async (d: Destination) => {
    try {
      await api.patch(`/destination/${getId(d)}/toggle-upload`);
      showClayToast('success', 'تم تغيير حالة الإيداع');
      loadData();
    } catch (err: any) {
      showClayToast('error', 'فشل التغيير');
    }
  };

  const getDestinationStats = (d: Destination) => {
    const dId = getId(d);
    const destApps = applications.filter(a => a.destinationId === dId || (a.destination && getId(a.destination) === dId));
    const approved = destApps.filter(a => a.status === 'approved').length;
    const rate = destApps.length ? Math.round((approved / destApps.length) * 100) : 0;
    const revenue = destApps.reduce((acc, a) => acc + (a.totalAmount || 0), 0);

    return {
      total: destApps.length,
      approved,
      rate,
      revenue,
      apps: destApps,
      radarData: [
        { subject: 'سرعة المعالجة', A: 85, fullMark: 100 },
        { subject: 'معدل القبول', A: rate, fullMark: 100 },
        { subject: 'اكتمال الوثائق', A: 90, fullMark: 100 },
        { subject: 'حجم الإيرادات', A: Math.min(100, (revenue / 100000) * 100), fullMark: 100 },
        { subject: 'رضا العملاء', A: 95, fullMark: 100 }
      ]
    };
  };

  const dashboardMetrics = useMemo(() => {
    const totalRevenueDZD = applications.reduce((acc, a) => acc + (a.totalAmount || 0), 0);
    const avgRate = applications.length ? Math.round((applications.filter(a => a.status === 'approved').length / applications.length) * 100) : 0;
    return { totalRevenueDZD, avgRate, totalApps: applications.length };
  }, [applications]);

  const filteredDestinations = useMemo(() => {
    let res = [...destinations];
    if (search) {
      const q = search.toLowerCase();
      res = res.filter(d => d.country.toLowerCase().includes(q) || d.serviceType?.name?.toLowerCase().includes(q));
    }
    if (serviceFilter) {
      res = res.filter(d => d.serviceTypeId === serviceFilter || getId(d.serviceType || {}) === serviceFilter);
    }
    return res;
  }, [destinations, search, serviceFilter]);

  if (detailDest) {
    const stats = getDestinationStats(detailDest);
    fetchEffective(detailDest);
    const config = effectiveConfigs.get(getId(detailDest));
    const statusData = [
      { name: 'مقبول', value: stats.approved },
      { name: 'مرفوض', value: stats.apps.filter(a => a.status === 'rejected').length },
      { name: 'قيد المراجعة', value: stats.apps.filter(a => a.status === 'pending').length },
    ].filter(d => d.value > 0);

    return (
      <div className="space-y-8 animate-in fade-in slide-in-from-left duration-500 pb-20">
        <div className="flex items-center justify-between border-b pb-6 border-[#E1DFDD]">
           <div className="flex items-center gap-4">
              <button onClick={() => setDetailDest(null)} className="p-2 hover:bg-[#F3F2F1] rounded-full transition-colors text-[#0078D4]"><Globe size={32} weight="fill" /></button>
              <div>
                 <h2 className="text-[32px] font-black text-[#323130] leading-none mb-2">{detailDest.country}</h2>
                 <p className="text-[13px] text-[#605E5C] font-black flex items-center gap-2 bg-[#FAF9F8] px-3 py-1 border rounded-[2px] w-fit">
                    <Briefcase size={16}/> {detailDest.serviceType?.name || 'فئة غير معرفة'}
                 </p>
              </div>
           </div>
           <div className="flex gap-3">
              <button onClick={() => openEdit(detailDest)} className="px-8 py-3 bg-white border border-[#CCCCCC] rounded-[2px] text-[14px] font-black hover:bg-[#F3F2F1] shadow-xl flex items-center gap-2 transition-all active:scale-95"><PencilSimple size={20}/> تعديل الإعدادات</button>
           </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
           <div className="lg:col-span-1 border border-[#E1DFDD] rounded-[4px] bg-white shadow-2xl overflow-hidden self-start sticky top-4">
              {(detailDest.imageUrl || detailDest.image || detailDest.icon) ? (
                 <img src={getAbsoluteImageUrl(detailDest.imageUrl || detailDest.image || detailDest.icon)} className="w-full h-56 object-cover border-b" />
              ) : (
                 <div className="w-full h-56 bg-[#FAF9F8] flex items-center justify-center text-[#A19F9D]"><Globe size={64} opacity={0.1}/></div>
              )}
              <div className="p-8 space-y-8">
                 <div>
                    <label className="text-[10px] font-black text-[#A19F9D] uppercase tracking-[2px] block mb-2">الرسوم التشغيلية</label>
                    <p className="text-[36px] font-black text-[#107C10] leading-none flex items-baseline gap-2">
                       {(config?.feeAmount || detailDest.feeAmount)?.toLocaleString()} 
                       <span className="text-[14px] font-bold text-[#605E5C]">{config?.feeCurrency || detailDest.feeCurrency}</span>
                    </p>
                 </div>
                 <div className="bg-[#FAF9F8] p-5 rounded-[4px] border-r-4 border-[#0078D4] shadow-inner">
                    <p className="text-[12px] font-black text-[#323130] mb-2 flex items-center gap-2"><Info size={16}/> ملاحظات التحصيل</p>
                    <p className="text-[12px] text-[#605E5C] leading-relaxed italic">{detailDest.feeNotes || 'لا توجد استثناءات مالية لهذه الوجهة.'}</p>
                 </div>
                 <div className="pt-6 border-t border-[#EDEBE9]">
                    <div className="flex items-center justify-between">
                       <span className="text-[13px] font-black text-[#323130]">نظام الإيداع</span>
                       <div className={cn("px-4 py-1 rounded-[2px] text-[10px] font-black uppercase tracking-widest", detailDest.uploadEnabled ? "bg-[#DFF6DD] text-[#107C10]" : "bg-[#FDE7E9] text-[#A4262C]")}>{detailDest.uploadEnabled ? 'رقمي بالكامل' : 'ورقي تقليدي'}</div>
                    </div>
                 </div>
              </div>
           </div>

           <div className="lg:col-span-3 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 <div className="bg-white border p-6 rounded-[4px] shadow-sm flex flex-col items-center group hover:border-[#0078D4] transition-colors">
                    <p className="text-[40px] font-black text-[#0078D4] leading-none mb-2">{stats.total}</p>
                    <p className="text-[11px] font-black text-[#605E5C] uppercase tracking-[2px]">إجمالي الملفات</p>
                 </div>
                 <div className="bg-white border p-6 rounded-[4px] shadow-sm flex flex-col items-center border-b-4 border-b-[#107C10]">
                    <p className="text-[40px] font-black text-[#107C10] leading-none mb-2">{stats.rate}%</p>
                    <p className="text-[11px] font-black text-[#605E5C] uppercase tracking-[2px]">نسبة القبول</p>
                 </div>
                 <div className="bg-white border p-6 rounded-[4px] shadow-sm flex flex-col items-center">
                    <p className="text-[40px] font-black text-[#323130] leading-none mb-2">{detailDest.daysMax}</p>
                    <p className="text-[11px] font-black text-[#605E5C] uppercase tracking-[2px]">أقصى مدة (يوم)</p>
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="bg-white border rounded-[4px] p-6 shadow-sm">
                    <h3 className="text-[16px] font-black text-[#323130] mb-6 flex items-center gap-2 border-b pb-4"><FileText size={22} className="text-[#5C2D91]" /> المتطلبات الوثائقية</h3>
                    <div className="space-y-3">
                       {Object.entries(config?.requiredDocs || detailDest.requiredDocs || {}).length > 0 ? (
                          Object.entries(config?.requiredDocs || detailDest.requiredDocs || {}).map(([key, val]) => (
                             <div key={key} className="flex items-center justify-between p-4 bg-[#FAF9F8] border border-[#EDEBE9] rounded-[4px] hover:bg-white hover:border-[#0078D4]/30 transition-all">
                                <span className="text-[14px] font-bold text-[#323130]">{key}</span>
                                <span className={cn("px-3 py-1 rounded-[2px] text-[10px] font-black uppercase", val ? "bg-[#DFF6DD] text-[#107C10]" : "bg-[#F3F2F1] text-[#605E5C]")}>{val ? 'إلزامي' : 'اختياري'}</span>
                             </div>
                          ))
                       ) : <p className="text-[13px] text-[#A19F9D] text-center p-8">تعتمد هذه الوجهة المتطلبات القياسية للفئة</p>}
                    </div>
                 </div>
                 <div className="bg-white border rounded-[4px] p-6 shadow-sm">
                    <h3 className="text-[16px] font-black text-[#323130] mb-6 flex items-center gap-2 border-b pb-4"><Path size={22} className="text-[#E3008C]" /> المسار التشغيلي المعتمد</h3>
                    <div className="space-y-6 pt-2">
                       {Object.entries(config?.timelineMilestones || detailDest.timelineMilestones || {}).length > 0 ? (
                          Object.entries(config?.timelineMilestones || detailDest.timelineMilestones || {}).map(([key, val], i) => (
                             <div key={key} className="flex items-start gap-4 relative">
                                <div className="w-8 h-8 rounded-full bg-[#E3008C] text-white flex items-center justify-center text-[12px] font-black shadow-lg border-2 border-white z-10">{i + 1}</div>
                                {i < Object.entries(config?.timelineMilestones || detailDest.timelineMilestones || {}).length - 1 && <div className="absolute top-8 right-4 w-0.5 h-10 bg-[#EDEBE9]" />}
                                <div className="flex-1">
                                   <p className="text-[14px] font-bold text-[#323130]">{key}</p>
                                   <p className="text-[12px] text-[#605E5C] mt-0.5">{val as string}</p>
                                </div>
                             </div>
                          ))
                       ) : <p className="text-[13px] text-[#A19F9D] text-center p-8">لا يوجد مسار مخصص لهذه الوجهة</p>}
                    </div>
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-[400px]">
                 <div className="bg-white border rounded-[4px] p-6 shadow-sm flex flex-col">
                    <h3 className="text-[16px] font-black text-[#323130] mb-4 flex items-center gap-2"><ChartLineUp size={22} className="text-[#0078D4]" /> مصفوفة الكفاءة التشغيلية</h3>
                    <div className="flex-1 w-full" dir="ltr">
                       <ResponsiveContainer width="100%" height="100%">
                          <RadarChart cx="50%" cy="50%" outerRadius="80%" data={stats.radarData}>
                             <PolarGrid stroke="#EDEBE9" />
                             <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#605E5C', fontWeight: 'bold' }} />
                             <PolarRadiusAxis angle={30} domain={[0, 100]} axisLine={false} tick={false} />
                             <Radar name="Performance" dataKey="A" stroke="#0078D4" fill="#0078D4" fillOpacity={0.5} />
                          </RadarChart>
                       </ResponsiveContainer>
                    </div>
                 </div>
                 <div className="bg-white border rounded-[4px] p-6 shadow-sm flex flex-col">
                    <h3 className="text-[16px] font-black text-[#323130] mb-4 flex items-center gap-2"><Funnel size={22} className="text-[#107C10]" /> تحليل تدفق الطلبات</h3>
                    <div className="flex-1 w-full" dir="ltr">
                       <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                             <Pie data={statusData} cx="50%" cy="50%" innerRadius={70} outerRadius={110} paddingAngle={5} dataKey="value" stroke="none">
                                {statusData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                             </Pie>
                             <RechartsTooltip contentStyle={{ borderRadius: '4px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                          </PieChart>
                       </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[10px] font-black mt-4" dir="rtl">
                       {statusData.map((d, i) => <div key={i} className="flex items-center gap-1.5 bg-[#FAF9F8] p-2 border rounded-[2px]"><div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} /> {d.name}</div>)}
                    </div>
                 </div>
              </div>
           </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      <div className="flex items-center justify-between border-b pb-6 border-[#E1DFDD]">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 bg-[#0078D4] rounded-[4px] flex items-center justify-center text-white shadow-2xl -rotate-2 hover:rotate-0 transition-transform"><Globe size={36} weight="duotone" /></div>
          <div>
            <h1 className="text-[36px] font-black text-[#323130] tracking-tight">الوجهات والربحية</h1>
            <p className="text-[15px] text-[#605E5C] font-medium mt-1">تكوين المتطلبات الجغرافية وتحليل مؤشرات النجاح الإقليمية</p>
          </div>
        </div>
        <button onClick={openCreate} className="px-10 py-3.5 bg-[#0078D4] text-white rounded-[2px] text-[15px] font-black flex items-center gap-3 shadow-2xl hover:bg-[#005A9E] transition-all transform hover:-translate-y-1 active:translate-y-0"><Plus weight="bold" size={20} /> إضافة وجهة جغرافية</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white border border-[#E1DFDD] p-6 rounded-[4px] shadow-sm flex items-center gap-6 border-r-8 border-r-[#0078D4]">
           <div className="w-14 h-14 bg-[#0078D4]/10 rounded-full flex items-center justify-center text-[#0078D4]"><CurrencyDollar size={28}/></div>
           <div><p className="text-[11px] font-bold text-[#A19F9D] uppercase tracking-[3px] mb-1">إيرادات الوجهات</p><p className="text-[32px] font-black text-[#323130]">{dashboardMetrics.totalRevenueDZD.toLocaleString()} <span className="text-[14px] font-normal">DZD</span></p></div>
        </div>
        <div className="bg-white border border-[#E1DFDD] p-6 rounded-[4px] shadow-sm flex items-center gap-6 border-r-8 border-r-[#107C10]">
           <div className="w-14 h-14 bg-[#107C10]/10 rounded-full flex items-center justify-center text-[#107C10]"><CheckCircle size={28}/></div>
           <div><p className="text-[11px] font-bold text-[#A19F9D] uppercase tracking-[3px] mb-1">متوسط القبول العالمي</p><p className="text-[32px] font-black text-[#323130]">{dashboardMetrics.avgRate}%</p></div>
        </div>
        <div className="bg-white border border-[#E1DFDD] p-6 rounded-[4px] shadow-sm flex items-center gap-6 border-r-8 border-r-[#FFB900]">
           <div className="w-14 h-14 bg-[#FFB900]/10 rounded-full flex items-center justify-center text-[#FFB900]"><TrendUp size={28}/></div>
           <div><p className="text-[11px] font-bold text-[#A19F9D] uppercase tracking-[3px] mb-1">إجمالي المعاملات</p><p className="text-[32px] font-black text-[#323130]">{dashboardMetrics.totalApps}</p></div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-6 bg-[#FAF9F8] p-6 border border-[#E1DFDD] rounded-[4px] shadow-inner">
        <div className="flex flex-wrap items-center gap-6 flex-1">
          <div className="relative flex-1 max-w-[450px]">
            <MagnifyingGlass size={22} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A19F9D]" />
            <input className="pr-12 pl-4 py-3.5 text-[15px] w-full border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4] bg-white shadow-sm transition-all" placeholder="البحث في الدول والفئات..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="px-6 py-3.5 text-[15px] border border-[#CCCCCC] rounded-[2px] outline-none bg-white font-black min-w-[250px] shadow-sm focus:border-[#0078D4]" value={serviceFilter} onChange={e => setServiceFilter(e.target.value)}>
             <option value="">جميع فئات الخدمات</option>
             {services.map(s => <option key={getId(s)} value={getId(s)}>{s.name}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-3">
            <button onClick={() => setViewMode('table')} className={cn("p-3 rounded-[2px] border transition-all shadow-sm", viewMode === 'table' ? "bg-[#0078D4] text-white border-[#0078D4]" : "bg-white text-[#605E5C] hover:bg-gray-100")}><Rows size={24}/></button>
            <button onClick={() => setViewMode('cards')} className={cn("p-3 rounded-[2px] border transition-all shadow-sm", viewMode === 'cards' ? "bg-[#0078D4] text-white border-[#0078D4]" : "bg-white text-[#605E5C] hover:bg-gray-100")}><SquaresFour size={24}/></button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center h-96 gap-6">
           <div className="w-20 h-20 border-8 border-[#0078D4] border-t-transparent rounded-full animate-spin" />
           <p className="text-[18px] text-[#605E5C] font-black animate-pulse tracking-[4px] uppercase">جاري استرجاع البيانات الجغرافية...</p>
        </div>
      ) : filteredDestinations.length === 0 ? (
        <div className="bg-white border-4 border-dashed border-[#E1DFDD] rounded-[8px] p-24 flex flex-col items-center text-center">
           <Globe size={80} className="text-[#A19F9D] mb-6 opacity-20" />
           <h3 className="text-[24px] font-black text-[#323130]">لا توجد وجهات مسجلة</h3>
           <p className="text-[16px] text-[#605E5C] mt-2 max-w-md">ابدأ بإضافة وجهات جديدة لربطها بفئات الخدمات وتفعيل استقبال الطلبات.</p>
           <button onClick={openCreate} className="mt-8 px-10 py-3 bg-[#0078D4] text-white font-black rounded-[2px] shadow-xl hover:bg-[#005A9E] transition-all">إضافة أول وجهة</button>
        </div>
      ) : (
        <>
          {viewMode === 'table' ? (
            <div className="bg-white border border-[#E1DFDD] shadow-2xl rounded-[4px] overflow-hidden overflow-x-auto">
              <table className="w-full text-right" dir="rtl">
                <thead className="bg-[#FAF9F8] border-b-4 border-[#E1DFDD]">
                  <tr className="text-[12px] font-black text-[#605E5C] uppercase tracking-[2px]">
                    <th className="p-6">الدولة والوجهة</th>
                    <th className="p-6">فئة الخدمة</th>
                    <th className="p-6 text-center">الإيرادات</th>
                    <th className="p-6 text-center">القبول</th>
                    <th className="p-6">رسوم الوجهة</th>
                    <th className="p-6 text-center">نوع الإيداع</th>
                    <th className="p-6 text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-[#EDEBE9]">
                  {filteredDestinations.map(d => {
                    const stats = getDestinationStats(d);
                    return (
                      <tr key={getId(d)} onClick={() => setDetailDest(d)} className="group hover:bg-[#F3F9FF] cursor-pointer transition-colors relative">
                        <td className="p-6">
                           <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-[#FAF9F8] border rounded-[2px] flex items-center justify-center text-[#0078D4] shadow-sm overflow-hidden group-hover:scale-110 transition-transform">
                                 {(d.imageUrl || d.image || d.icon) ? <img src={getAbsoluteImageUrl(d.imageUrl || d.image || d.icon)} className="w-full h-full object-cover" /> : <Globe size={24} weight="fill"/>}
                              </div>
                              <p className="text-[18px] font-black text-[#323130]">{d.country}</p>
                           </div>
                        </td>
                        <td className="p-6">
                           <span className="text-[14px] font-bold text-[#605E5C] bg-[#FAF9F8] px-3 py-1 border rounded-[2px]">{d.serviceType?.name || '—'}</span>
                        </td>
                        <td className="p-6 text-center">
                           <p className="text-[16px] font-black text-[#107C10]">{stats.revenue.toLocaleString()} <span className="text-[10px]">DZD</span></p>
                        </td>
                        <td className="p-6 text-center">
                           <div className="flex flex-col items-center gap-1.5">
                              <span className="text-[14px] font-black text-[#323130]">{stats.rate}%</span>
                              <div className="w-20 h-1.5 bg-[#EDEBE9] rounded-full overflow-hidden"><div className={cn("h-full", stats.rate > 70 ? "bg-[#107C10]" : stats.rate > 40 ? "bg-[#FFB900]" : "bg-[#A4262C]")} style={{ width: `${stats.rate}%` }} /></div>
                           </div>
                        </td>
                        <td className="p-5">
                           <p className="text-[15px] font-black text-[#323130]">{d.feeAmount?.toLocaleString()} <span className="text-[11px]">{d.feeCurrency}</span></p>
                           <p className="text-[10px] text-[#A19F9D] truncate max-w-[120px]">{d.feeNotes}</p>
                        </td>
                        <td className="p-6 text-center">
                           <button onClick={(e) => { e.stopPropagation(); toggleUpload(d); }} className={cn("px-4 py-1 rounded-[2px] text-[10px] font-black uppercase tracking-widest transition-all", d.uploadEnabled ? "bg-[#DFF6DD] text-[#107C10] border border-[#107C10]/20" : "bg-[#FDE7E9] text-[#A4262C] border border-[#A4262C]/20")}>
                              {d.uploadEnabled ? 'رقمي' : 'ورقي'}
                           </button>
                        </td>
                        <td className="p-6 text-center">
                           <div className="flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={(e) => { e.stopPropagation(); openEdit(d); }} className="p-2.5 text-[#0078D4] hover:bg-[#0078D4]/10 rounded-full transition-colors"><PencilSimple size={22} weight="bold"/></button>
                              <button onClick={(e) => { e.stopPropagation(); deleteDest(d); }} className="p-2.5 text-[#A4262C] hover:bg-[#A4262C]/10 rounded-full transition-colors"><Trash size={22} weight="bold"/></button>
                           </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-8">
               {filteredDestinations.map(d => {
                 const stats = getDestinationStats(d);
                 return (
                   <div key={getId(d)} onClick={() => setDetailDest(d)} className="bg-white border-2 border-[#E1DFDD] rounded-[4px] p-6 hover:shadow-2xl hover:border-[#0078D4]/50 transition-all group relative overflow-hidden cursor-pointer flex flex-col">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-[#FAF9F8] rounded-bl-full -mr-16 -mt-16 group-hover:bg-[#0078D4]/5 transition-colors" />
                      <div className="relative z-10 flex-1">
                         <div className="flex justify-between items-start mb-6">
                            <div className="w-16 h-16 rounded-[4px] border-2 border-white shadow-xl overflow-hidden transform group-hover:rotate-6 transition-transform">
                               {(d.imageUrl || d.image || d.icon) ? <img src={getAbsoluteImageUrl(d.imageUrl || d.image || d.icon)} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-[#0078D4] flex items-center justify-center text-white"><Globe size={28}/></div>}
                            </div>
                            <div className="bg-white px-3 py-1 border-2 border-[#107C10]/20 rounded-[2px] shadow-sm">
                               <p className="text-[18px] font-black text-[#107C10]">{stats.revenue.toLocaleString()} <span className="text-[10px]">DZD</span></p>
                            </div>
                         </div>
                         <h3 className="text-[24px] font-black text-[#323130] leading-none mb-2">{d.country}</h3>
                         <p className="text-[13px] font-bold text-[#605E5C] mb-8 flex items-center gap-2"><Briefcase size={16}/> {d.serviceType?.name}</p>
                         
                         <div className="grid grid-cols-2 gap-4 border-t-2 border-[#EDEBE9] pt-6 mb-8">
                            <div className="text-center"><p className="text-[20px] font-black text-[#323130]">{stats.total}</p><p className="text-[10px] font-black uppercase text-[#A19F9D]">ملفات</p></div>
                            <div className="text-center border-r-2 border-[#EDEBE9]"><p className="text-[20px] font-black text-[#107C10]">{stats.rate}%</p><p className="text-[10px] font-black uppercase text-[#A19F9D]">نجاح</p></div>
                         </div>
                      </div>
                      <div className="flex gap-2">
                         <button onClick={(e) => { e.stopPropagation(); openEdit(d); }} className="flex-1 bg-[#0078D4] text-white py-3 rounded-[2px] text-[13px] font-black hover:bg-[#005A9E] shadow-lg transition-all active:scale-95">تعديل الإعدادات</button>
                         <button onClick={(e) => { e.stopPropagation(); toggleUpload(d); }} className={cn("px-4 rounded-[2px] transition-all border-2", d.uploadEnabled ? "bg-[#DFF6DD] text-[#107C10] border-[#107C10]/20" : "bg-[#FDE7E9] text-[#A4262C] border-[#A4262C]/20")}>
                            <UploadSimple size={20} weight="bold"/>
                         </button>
                      </div>
                   </div>
                 );
               })}
            </div>
          )}
        </>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex items-center justify-center p-4 overflow-y-auto">
           <div className="bg-white border-4 border-white rounded-[4px] shadow-2xl w-full max-w-[1000px] my-auto animate-in zoom-in-95 duration-300 overflow-hidden">
              <div className="h-[80px] border-b-2 border-[#E1DFDD] flex items-center justify-between px-10 bg-[#FAF9F8]">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-[#0078D4] rounded-[2px] flex items-center justify-center text-white shadow-lg"><Globe size={28} weight="fill" /></div>
                    <h2 className="text-[24px] font-black text-[#323130] tracking-tight">{editing ? 'تعديل تخصيصات الوجهة' : 'إضافة وجهة جديدة للنظام'}</h2>
                 </div>
                 <button onClick={() => setShowForm(false)} className="p-2 text-[#605E5C] hover:text-[#A4262C] transition-colors"><XCircle size={36} weight="fill" /></button>
              </div>

              <div className="p-10 max-h-[calc(100vh-180px)] overflow-y-auto custom-scrollbar">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    {/* Left: Identity & Settings */}
                    <div className="space-y-10">
                       <div className="space-y-6">
                          <h4 className="text-[12px] font-black text-[#0078D4] uppercase tracking-[4px] border-b-2 pb-3">الهوية الجغرافية</h4>
                          <div className="flex gap-8 items-start">
                             <div className="w-40 h-40 bg-[#FAF9F8] border-4 border-dashed border-[#EDEBE9] rounded-[4px] relative flex flex-col items-center justify-center group hover:border-[#0078D4] transition-all overflow-hidden shrink-0 shadow-inner">
                                {previewUrl ? <img src={previewUrl} className="w-full h-full object-cover" /> : <div className="text-center opacity-30"><ImageIcon size={48}/><p className="text-[10px] font-black mt-2 uppercase tracking-widest">صورة الوجهة</p></div>}
                                <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={e => { const f = e.target.files?.[0]; if(f){ setSelectedFile(f); setPreviewUrl(URL.createObjectURL(f)); } }} accept="image/*" />
                             </div>
                             <div className="flex-1 space-y-6">
                                <div className="space-y-2">
                                   <label className="text-[13px] font-black text-[#323130]">اسم الدولة <span className="text-red-500">*</span></label>
                                   <input className="w-full px-5 py-3 text-[16px] border-2 border-[#EDEBE9] rounded-[2px] focus:border-[#0078D4] outline-none transition-all font-black shadow-sm" value={form.country} onChange={e => setForm({...form, country: e.target.value})} placeholder="مثلاً: المملكة المتحدة" />
                                </div>
                                <div className="space-y-2">
                                   <label className="text-[13px] font-black text-[#323130]">فئة الخدمة المرتبطة <span className="text-red-500">*</span></label>
                                   <select className="w-full px-5 py-3 text-[15px] border-2 border-[#EDEBE9] rounded-[2px] focus:border-[#0078D4] outline-none transition-all font-bold bg-[#FAF9F8]" value={form.serviceTypeId} onChange={e => setForm({...form, serviceTypeId: e.target.value})}>
                                      <option value="">اختر الفئة الرئيسية...</option>
                                      {services.map(s => <option key={getId(s)} value={getId(s)}>{s.name}</option>)}
                                   </select>
                                </div>
                             </div>
                          </div>
                       </div>

                       <div className="space-y-6">
                          <h4 className="text-[12px] font-black text-[#107C10] uppercase tracking-[4px] border-b-2 pb-3">المعايير التشغيلية والمالية</h4>
                          <div className="grid grid-cols-2 gap-6">
                             <div className="space-y-2">
                                <label className="text-[13px] font-black text-[#323130]">رسوم الوجهة</label>
                                <div className="relative">
                                   <input type="number" className="w-full px-5 py-3 text-[15px] border-2 border-[#EDEBE9] rounded-[2px] focus:border-[#0078D4] outline-none font-black shadow-sm" value={form.feeAmount} onChange={e => setForm({...form, feeAmount: Number(e.target.value)})} />
                                   <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[12px] font-black text-[#A19F9D] uppercase tracking-widest">{form.feeCurrency}</span>
                                </div>
                             </div>
                             <div className="space-y-2">
                                <label className="text-[13px] font-black text-[#323130]">نظام الإيصال</label>
                                <select className="w-full px-5 py-3 text-[14px] border-2 border-[#EDEBE9] rounded-[2px] focus:border-[#0078D4] outline-none font-bold bg-white" value={form.receiptTriggerMode} onChange={e => setForm({...form, receiptTriggerMode: e.target.value})}>
                                   <option value="after_approval">بعد الموافقة النهائية</option>
                                   <option value="after_docs">بعد مراجعة المستندات</option>
                                </select>
                             </div>
                          </div>
                          <div className="space-y-2">
                             <label className="text-[13px] font-black text-[#323130]">ملاحظات الرسوم الإقليمية</label>
                             <textarea className="w-full px-5 py-3 text-[13px] border-2 border-[#EDEBE9] rounded-[2px] focus:border-[#0078D4] outline-none min-h-[100px] resize-none leading-relaxed" value={form.feeNotes} onChange={e => setForm({...form, feeNotes: e.target.value})} placeholder="تفاصيل إضافية حول الرسوم المحلية أو طرق الدفع..." />
                          </div>
                          <div className="grid grid-cols-2 gap-6">
                             <div className="space-y-2">
                                <label className="text-[13px] font-black text-[#323130]">أدنى مدة (أيام)</label>
                                <input type="number" className="w-full px-5 py-3 text-[15px] border-2 border-[#EDEBE9] rounded-[2px] focus:border-[#0078D4] outline-none text-center font-bold" value={form.daysMin} onChange={e => setForm({...form, daysMin: Number(e.target.value)})} />
                             </div>
                             <div className="space-y-2">
                                <label className="text-[13px] font-black text-[#323130]">أقصى مدة (أيام)</label>
                                <input type="number" className="w-full px-5 py-3 text-[15px] border-2 border-[#EDEBE9] rounded-[2px] focus:border-[#0078D4] outline-none text-center font-bold" value={form.daysMax} onChange={e => setForm({...form, daysMax: Number(e.target.value)})} />
                             </div>
                          </div>
                       </div>
                    </div>

                    {/* Right: Overrides & Builders */}
                    <div className="space-y-10">
                       <div className="space-y-6">
                          <h4 className="text-[12px] font-black text-[#5C2D91] uppercase tracking-[4px] border-b-2 pb-3">تخصيص المستندات (تجاوز الافتراضي)</h4>
                          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-3 custom-scrollbar">
                             {docList.map((doc, i) => (
                                <div key={i} className="flex items-center gap-4 bg-[#FAF9F8] p-4 border-2 border-[#EDEBE9] rounded-[2px] shadow-sm animate-in slide-in-from-right duration-200">
                                   <button onClick={() => setDocList(docList.filter((_, idx) => idx !== i))} className="text-[#A4262C] hover:scale-110 transition-transform"><XCircle size={22} weight="fill"/></button>
                                   <input className="flex-1 bg-transparent text-[14px] font-black border-none outline-none" value={doc.name} onChange={e => {
                                      const next = [...docList];
                                      next[i].name = e.target.value;
                                      setDocList(next);
                                   }} />
                                   <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1 rounded border shadow-sm">
                                      <input type="checkbox" checked={doc.required} onChange={e => {
                                         const next = [...docList];
                                         next[i].required = e.target.checked;
                                         setDocList(next);
                                      }} className="w-5 h-5 rounded text-[#5C2D91]" />
                                      <span className="text-[11px] font-black uppercase text-[#605E5C]">إلزامي</span>
                                   </label>
                                </div>
                             ))}
                          </div>
                          <div className="flex gap-3">
                             <input className="flex-1 px-5 py-3 text-[14px] border-2 border-[#EDEBE9] rounded-[2px] outline-none focus:border-[#5C2D91] shadow-inner" placeholder="اسم المستند الخاص بالوجهة..." value={newDocName} onChange={e => setNewDocName(e.target.value)} onKeyPress={e => e.key === 'Enter' && addDoc()} />
                             <button onClick={addDoc} className="bg-[#5C2D91] text-white px-6 rounded-[2px] hover:bg-[#4a2475] shadow-lg transition-all"><Plus weight="bold" size={24}/></button>
                          </div>
                       </div>

                       <div className="space-y-6">
                          <h4 className="text-[12px] font-black text-[#E3008C] uppercase tracking-[4px] border-b-2 pb-3">المراحل التشغيلية المخصصة</h4>
                          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-3 custom-scrollbar">
                             {milestoneList.map((m, i) => (
                                <div key={i} className="bg-[#FAF9F8] p-5 border-2 border-[#EDEBE9] rounded-[2px] space-y-3 relative group shadow-sm">
                                   <button onClick={() => setMilestoneList(milestoneList.filter((_, idx) => idx !== i))} className="absolute top-4 left-4 text-[#A4262C] opacity-0 group-hover:opacity-100 transition-opacity"><Trash size={20} weight="bold"/></button>
                                   <div className="flex items-center gap-3">
                                      <span className="w-8 h-8 rounded-full bg-[#E3008C] text-white flex items-center justify-center text-[12px] font-black shadow-md">{i+1}</span>
                                      <input className="flex-1 bg-transparent text-[15px] font-black border-none outline-none focus:text-[#E3008C] transition-colors" value={m.key} onChange={e => {
                                         const next = [...milestoneList];
                                         next[i].key = e.target.value;
                                         setMilestoneList(next);
                                      }} placeholder="اسم المرحلة..." />
                                   </div>
                                   <input className="w-full bg-white px-4 py-2 border border-[#EDEBE9] rounded-[2px] text-[13px] outline-none focus:border-[#E3008C]" value={m.value} onChange={e => {
                                      const next = [...milestoneList];
                                      next[i].value = e.target.value;
                                      setMilestoneList(next);
                                   }} placeholder="وصف مقتضب للمرحلة..." />
                                </div>
                             ))}
                          </div>
                          <div className="space-y-3 bg-[#FAF9F8] p-5 border-2 border-dashed border-[#EDEBE9] rounded-[4px]">
                             <input className="w-full px-5 py-2.5 text-[14px] border-2 border-white rounded-[2px] outline-none focus:border-[#E3008C] shadow-sm" placeholder="عنوان المرحلة الجديدة..." value={newMilestoneKey} onChange={e => setNewMilestoneKey(e.target.value)} />
                             <div className="flex gap-3">
                                <input className="flex-1 px-5 py-2.5 text-[13px] border-2 border-white rounded-[2px] outline-none focus:border-[#E3008C] shadow-sm" placeholder="شرح الإجراء المرتبط..." value={newMilestoneVal} onChange={e => setNewMilestoneVal(e.target.value)} onKeyPress={e => e.key === 'Enter' && addMilestone()} />
                                <button onClick={addMilestone} className="bg-[#E3008C] text-white px-8 rounded-[2px] hover:bg-[#b2006e] shadow-lg transition-all"><Plus weight="bold" size={20}/></button>
                             </div>
                          </div>
                       </div>
                    </div>
                 </div>

                 <div className="mt-12 flex items-center justify-between bg-[#F3F9FF] p-8 border-2 border-[#0078D4]/20 rounded-[4px]">
                    <div className="flex items-center gap-6">
                       <div className="w-16 h-16 bg-white rounded-full shadow-xl flex items-center justify-center text-[#0078D4]"><UploadSimple size={36} weight="bold" /></div>
                       <div>
                          <p className="text-[18px] font-black text-[#323130]">تفعيل الإيداع الرقمي</p>
                          <p className="text-[14px] text-[#605E5C] font-medium">عند التفعيل، سيتمكن المتقدمون من رفع كافة المستندات المطلوبة عبر المنصة مباشرة.</p>
                       </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer scale-150 origin-right">
                       <input type="checkbox" className="sr-only peer" checked={form.uploadEnabled} onChange={e => setForm({...form, uploadEnabled: e.target.checked})} />
                       <div className="w-14 h-7 bg-[#CCCCCC] peer-focus:outline-none rounded-full peer peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-[#CCCCCC] after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-[#107C10] shadow-inner"></div>
                    </label>
                 </div>
              </div>

              <div className="p-10 border-t-2 border-[#E1DFDD] flex justify-end gap-6 bg-[#FAF9F8]">
                 <button onClick={() => setShowForm(false)} className="px-10 py-4 text-[16px] font-black text-[#605E5C] hover:text-[#323130] transition-colors">تجاهل التغييرات</button>
                 <button onClick={handleSave} disabled={saving} className="px-16 py-4 bg-[#0078D4] text-white rounded-[2px] text-[16px] font-black shadow-2xl hover:bg-[#005A9E] disabled:opacity-50 flex items-center gap-4 transition-all min-w-[250px] justify-center">
                    {saving ? <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin" /> : <><CheckCircle size={24} weight="bold" /> اعتماد الوجهة</>}
                 </button>
              </div>
           </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #FAF9F8; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #CCCCCC; border-radius: 10px; border: 2px solid #FAF9F8; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #A19F9D; }
      `}</style>
    </div>
  );
};

export default DestinationsPage;

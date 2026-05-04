import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Plus, PencilSimple, Trash, Briefcase, 
  MapPin, ChartBar, Power, MagnifyingGlass, XCircle,
  Rows, SquaresFour, CaretCircleRight, TrendUp, Users, Clock,
  UploadSimple, Funnel, ChartLine, Calendar,
  ListNumbers, CheckSquareOffset, FileText, WarningCircle, Path,
  Trash as TrashIcon, Plus as PlusIcon
} from '@phosphor-icons/react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { api } from '@/lib/api';
import { cn, compressImage, getAbsoluteImageUrl } from '@/lib/utils';
import { showClayToast } from '@/components/clay/ClayToast';

interface Service {
  id?: string;
  _id?: string;
  name: string;
  slug: string;
  description?: string;
  colorHex: string;
  isActive: boolean;
  sortOrder: number;
  icon?: string;
  imageUrl?: string;
  image?: string;
  defaultFeeAmount?: number;
  defaultFeeCurrency?: string;
  defaultFeeNotes?: string;
  defaultDaysMin?: number;
  defaultDaysMax?: number;
  defaultRequiredDocs?: Record<string, boolean>;
  defaultTimeline?: { steps: string[] };
}

const emptyService: Service = {
  name: '', slug: '', colorHex: '#0078D4', isActive: true, sortOrder: 1,
  defaultFeeCurrency: 'DZD', defaultFeeAmount: 0, 
  defaultDaysMin: 1, defaultDaysMax: 30,
  defaultFeeNotes: '',
  description: '',
  defaultRequiredDocs: {},
  defaultTimeline: { steps: [] }
};

const getId = (s: any) => s?._id || s?.id || '';
const COLORS = ['#0078D4', '#107C10', '#A4262C', '#FFB900', '#5C2D91', '#00B7C3', '#E3008C', '#D83B01'];

const ServicesPage: React.FC = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [serviceDestinations, setServiceDestinations] = useState<Map<string, any[]>>(new Map());
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [form, setForm] = useState<Service>(emptyService);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'active' | 'inactive'>('active');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [sortBy, setSortBy] = useState<'sortOrder' | 'revenue' | 'volume' | 'name'>('sortOrder');
  const [detailService, setDetailService] = useState<Service | null>(null);
  
  const [docsList, setDocsList] = useState<Array<{name: string, required: boolean}>>([]);
  const [newDocName, setNewDocName] = useState('');
  const [timelineSteps, setTimelineSteps] = useState<string[]>([]);
  const [newStepName, setNewStepName] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [svcRes, appRes] = await Promise.all([
        api.get('/service'), 
        api.get('/application').catch(() => [])
      ]);
      const svcList = Array.isArray(svcRes) ? svcRes : svcRes?.data || [];
      const appList = Array.isArray(appRes) ? appRes : appRes?.data || [];
      setServices(svcList);
      setApplications(appList);

      const destMap = new Map<string, any[]>();
      await Promise.all(svcList.map(async (s: any) => {
        try {
          const res = await api.get(`/service/${getId(s)}/destinations`);
          destMap.set(getId(s), Array.isArray(res) ? res : res?.data || []);
        } catch (err) {
          destMap.set(getId(s), []);
        }
      }));
      setServiceDestinations(destMap);
    } catch (err: any) {
      showClayToast('error', 'فشل تحميل البيانات');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const openCreate = () => { 
    setEditing(null); 
    setForm(emptyService); 
    setDocsList([]);
    setTimelineSteps([]);
    setSelectedFile(null); 
    setPreviewUrl(null); 
    setShowForm(true); 
  };
  
  const openEdit = (s: Service) => { 
    setEditing(s); 
    setForm({ ...s }); 
    setDocsList(Object.entries(s.defaultRequiredDocs || {}).map(([name, required]) => ({ name, required })));
    setTimelineSteps(s.defaultTimeline?.steps || []);
    setSelectedFile(null); 
    setPreviewUrl(s.icon || s.imageUrl || s.image || null); 
    setShowForm(true); 
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.slug.trim()) {
      showClayToast('warning', 'الاسم والمتغير (Slug) مطلوبة');
      return;
    }

    setSaving(true);
    try {
      const id = getId(editing);
      const formData = new FormData();
      
      formData.append('name', form.name);
      formData.append('slug', form.slug);
      formData.append('description', form.description || '');
      formData.append('colorHex', form.colorHex);
      formData.append('isActive', String(form.isActive));
      formData.append('sortOrder', String(form.sortOrder || 1));
      formData.append('defaultFeeAmount', String(form.defaultFeeAmount || 0));
      formData.append('defaultFeeCurrency', form.defaultFeeCurrency || 'DZD');
      formData.append('defaultFeeNotes', form.defaultFeeNotes || '');
      formData.append('defaultDaysMin', String(form.defaultDaysMin || 1));
      formData.append('defaultDaysMax', String(form.defaultDaysMax || 30));

      const docsObj: Record<string, boolean> = {};
      docsList.forEach(doc => { docsObj[doc.name] = doc.required; });
      
      const appendNested = (obj: any, prefix = '') => {
        if (typeof obj === 'object' && obj !== null && !(obj instanceof File)) {
          Object.keys(obj).forEach(key => {
            const val = obj[key];
            const newPrefix = prefix ? `${prefix}[${key}]` : key;
            if (typeof val === 'object' && val !== null) {
              appendNested(val, newPrefix);
            } else {
              formData.append(newPrefix, String(val));
            }
          });
        }
      };

      appendNested({ defaultRequiredDocs: docsObj });
      
      formData.append('defaultTimeline', JSON.stringify({ steps: timelineSteps }));

      if (selectedFile) {
        const compressed = await compressImage(selectedFile, 400, 400, 0.6);
        formData.append('image', compressed, 'service_icon.jpg');
      }

      if (id) {
        await api.upload(`/service/${id}`, formData, 'PUT');
        if (detailService && getId(detailService) === id) {
          const updated = await api.get(`/service/${id}`);
          setDetailService(updated.data || updated);
        }
      } else {
        await api.upload('/service', formData, 'POST');
      }

      showClayToast('success', id ? 'تم تحديث الخدمة بنجاح' : 'تم إنشاء الخدمة بنجاح');
      setShowForm(false);
      loadData();
    } catch (err: any) {
      console.error('Save error:', err);
      showClayToast('error', err.message || 'فشل الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const deleteService = async (s: Service) => {
    if (!window.confirm('هل أنت متأكد من رغبتك بحذف هذه الخدمة؟')) return;
    try {
      await api.delete(`/service/${getId(s)}`);
      showClayToast('success', 'تم الحذف بنجاح');
      if (detailService && getId(detailService) === getId(s)) setDetailService(null);
      loadData();
    } catch (err: any) {
      showClayToast('error', err.message || 'فشل الحذف');
    }
  };

  const getServiceStats = (svc: Service) => {
    const sId = getId(svc);
    const relatedApps = applications.filter(a => a.serviceTypeId === sId || a.serviceType?.id === sId || a.serviceType?._id === sId);
    const revenue = relatedApps.reduce((acc, a) => acc + (a.totalAmount || 0), 0);
    const conversion = relatedApps.length ? Math.round((relatedApps.filter(a => a.status === 'approved').length / relatedApps.length) * 100) : 0;
    
    const trendData = Array.from({ length: 6 }).map((_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - i));
      const monthStr = date.toLocaleDateString('ar-DZ', { month: 'short' });
      return { name: monthStr, apps: relatedApps.filter(a => {
        const appDate = new Date(a.createdAt);
        return appDate.getMonth() === date.getMonth() && appDate.getFullYear() === date.getFullYear();
      }).length };
    });

    return { appCount: relatedApps.length, revenue, conversion, trendData, destCount: serviceDestinations.get(sId)?.length || 0 };
  };

  const summaryStats = useMemo(() => {
    const totalRev = applications.reduce((acc, a) => acc + (a.totalAmount || 0), 0);
    const topSvc = [...services].sort((a,b) => getServiceStats(b).appCount - getServiceStats(a).appCount)[0];
    return { totalRev, topSvc, approved: applications.filter(a => a.status === 'approved').length };
  }, [services, applications]);

  const filteredServices = useMemo(() => {
    let res = services.filter(s => activeTab === 'active' ? s.isActive : !s.isActive);
    if (search) {
      const q = search.toLowerCase();
      res = res.filter(s => s.name.toLowerCase().includes(q) || (s.description || '').toLowerCase().includes(q));
    }
    res.sort((a, b) => {
      if (sortBy === 'revenue') return getServiceStats(b).revenue - getServiceStats(a).revenue;
      if (sortBy === 'volume') return getServiceStats(b).appCount - getServiceStats(a).appCount;
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'ar');
      return (a.sortOrder || 0) - (b.sortOrder || 0);
    });
    return res;
  }, [services, search, activeTab, sortBy, applications]);

  if (detailService && !showForm) {
    const stats = getServiceStats(detailService);
    const statusData = [
      { name: 'مقبول', value: applications.filter(a => (a.serviceTypeId === getId(detailService)) && a.status === 'approved').length },
      { name: 'قيد المعالجة', value: applications.filter(a => (a.serviceTypeId === getId(detailService)) && a.status === 'pending').length },
      { name: 'مرفوض', value: applications.filter(a => (a.serviceTypeId === getId(detailService)) && a.status === 'rejected').length },
    ].filter(d => d.value > 0);
    const docs = detailService.defaultRequiredDocs || {};
    const timeline = detailService.defaultTimeline?.steps || [];

    return (
      <div className="space-y-6 animate-in fade-in duration-500 pb-20">
        <div className="flex items-center justify-between border-b pb-6 border-[#E1DFDD]">
          <div className="flex items-center gap-4">
            <button onClick={() => setDetailService(null)} className="p-2 hover:bg-[#F3F2F1] rounded-full text-[#0078D4]"><CaretCircleRight size={32} weight="fill" /></button>
            <div className="w-12 h-12 rounded-[2px] flex items-center justify-center text-white" style={{ backgroundColor: detailService.colorHex }}>
               {detailService.icon || detailService.imageUrl || detailService.image ? <img src={getAbsoluteImageUrl(detailService.icon || detailService.imageUrl || detailService.image)} className="w-full h-full object-cover" /> : <Briefcase size={28} />}
            </div>
            <div>
              <h2 className="text-[28px] font-bold text-[#323130]">{detailService.name}</h2>
              <p className="text-[12px] text-[#605E5C] font-mono mt-1">{detailService.slug}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => openEdit(detailService)} className="px-4 py-2 bg-white border border-[#CCCCCC] rounded-[2px] text-[12px] font-bold flex items-center gap-2 hover:bg-[#F3F2F1]"><PencilSimple size={16}/> تحديث</button>
            <button onClick={() => deleteService(detailService)} className="px-4 py-2 bg-[#A4262C] text-white rounded-[2px] text-[12px] font-bold flex items-center gap-2 hover:bg-[#791818]"><Trash size={16}/> حذف</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 bg-white border border-[#E1DFDD] shadow-sm rounded-[2px] border-r-4 border-r-[#0078D4]">
            <p className="text-[10px] font-bold text-[#605E5C] uppercase">الطلبات</p>
            <p className="text-[28px] font-bold text-[#323130] mt-2">{stats.appCount}</p>
          </div>
          <div className="p-4 bg-white border border-[#E1DFDD] shadow-sm rounded-[2px] border-r-4 border-r-[#107C10]">
            <p className="text-[10px] font-bold text-[#605E5C] uppercase">الإيرادات</p>
            <p className="text-[20px] font-bold text-[#107C10] mt-2">{stats.revenue.toLocaleString()} DZD</p>
          </div>
          <div className="p-4 bg-white border border-[#E1DFDD] shadow-sm rounded-[2px] border-r-4 border-r-[#0078D4]">
            <p className="text-[10px] font-bold text-[#605E5C] uppercase">القبول %</p>
            <p className="text-[28px] font-bold text-[#0078D4] mt-2">{stats.conversion}%</p>
          </div>
          <div className="p-4 bg-white border border-[#E1DFDD] shadow-sm rounded-[2px] border-r-4 border-r-[#FFB900]">
            <p className="text-[10px] font-bold text-[#605E5C] uppercase">الوجهات</p>
            <p className="text-[28px] font-bold text-[#323130] mt-2">{stats.destCount}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white border border-[#E1DFDD] p-4 rounded-[2px] h-[300px]">
            <h3 className="text-[14px] font-bold text-[#323130] mb-4 flex items-center gap-2"><ChartLine className="text-[#0078D4]" /> اتجاه 6 أشهر</h3>
            <div className="flex-1 w-full h-[250px]" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.trendData}>
                  <defs>
                    <linearGradient id="color" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={detailService.colorHex} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={detailService.colorHex} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDEBE9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="apps" stroke={detailService.colorHex} strokeWidth={2} fill="url(#color)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-[#E1DFDD] p-4 rounded-[2px] h-[300px]">
            <h3 className="text-[14px] font-bold text-[#323130] mb-4 flex items-center gap-2"><Funnel className="text-[#107C10]" /> الحالات</h3>
            <div className="flex-1 w-full h-[250px]" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={2} dataKey="value">
                    {statusData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-[#E1DFDD] p-4 rounded-[2px]">
            <h3 className="text-[14px] font-bold text-[#323130] mb-3 flex items-center gap-2"><FileText className="text-[#5C2D91]" /> المستندات المطلوبة</h3>
            <div className="space-y-2">
              {Object.keys(docs).length > 0 ? (
                Object.entries(docs).map(([key, val]) => (
                  <div key={key} className="flex items-center justify-between p-2 bg-[#FAF9F8] rounded-[2px]">
                    <span className="text-[12px] font-bold text-[#323130]">{key}</span>
                    <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-[2px]", val ? "bg-[#107C10] text-white" : "bg-[#FFB900] text-white")}>
                      {val ? 'إلزامي' : 'اختياري'}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-[12px] text-[#A19F9D]">لم يتم تحديد مستندات</p>
              )}
            </div>
          </div>

          <div className="bg-white border border-[#E1DFDD] p-4 rounded-[2px]">
            <h3 className="text-[14px] font-bold text-[#323130] mb-3 flex items-center gap-2"><Path className="text-[#E3008C]" /> مراحل العملية</h3>
            <div className="space-y-2">
              {timeline.length > 0 ? (
                timeline.map((step, i) => (
                  <div key={i} className="flex items-center gap-3 p-2 bg-[#F3F9FF] rounded-[2px]">
                    <div className="w-6 h-6 rounded-full bg-[#0078D4] text-white flex items-center justify-center text-[10px] font-bold">{i + 1}</div>
                    <span className="text-[12px] font-bold text-[#323130]">{step}</span>
                  </div>
                ))
              ) : (
                <p className="text-[12px] text-[#A19F9D]">لم يتم تحديد مراحل</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 relative">
      {!showForm && (
        <>
          <div className="flex items-center justify-between border-b pb-4 border-[#E1DFDD]">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#0078D4] rounded-[2px] flex items-center justify-center text-white shadow-lg"><Briefcase size={28} weight="duotone" /></div>
              <div>
                <h1 className="text-[24px] font-bold text-[#323130]">إدارة الخدمات</h1>
                <p className="text-[13px] text-[#605E5C]">تشكيل الخدمات والمنتجات وتحليل الأداء</p>
              </div>
            </div>
            <button onClick={openCreate} className="px-6 py-2 bg-[#0078D4] text-white rounded-[2px] text-[13px] font-bold flex items-center gap-2 shadow-md hover:bg-[#005A9E] transition-all"><Plus weight="bold" /> خدمة جديدة</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-white border border-[#E1DFDD] rounded-[2px] shadow-sm border-r-4 border-r-[#0078D4]">
              <p className="text-[10px] font-bold text-[#605E5C] uppercase">إجمالي الإيرادات</p>
              <p className="text-[22px] font-bold text-[#323130] mt-2">{summaryStats.totalRev.toLocaleString()} DZD</p>
            </div>
            <div className="p-4 bg-white border border-[#E1DFDD] rounded-[2px] shadow-sm border-r-4 border-r-[#107C10]">
              <p className="text-[10px] font-bold text-[#605E5C] uppercase">الخدمة الأولى</p>
              <p className="text-[22px] font-bold text-[#323130] mt-2 truncate">{summaryStats.topSvc?.name || '—'}</p>
            </div>
            <div className="p-4 bg-white border border-[#E1DFDD] rounded-[2px] shadow-sm border-r-4 border-r-[#FFB900]">
              <p className="text-[10px] font-bold text-[#605E5C] uppercase">النشطة</p>
              <p className="text-[22px] font-bold text-[#323130] mt-2">{services.filter(s => s.isActive).length} / {services.length}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 bg-[#F8F8F8] p-4 border border-[#E1DFDD] rounded-[2px]">
            <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
              <div className="relative w-full md:w-[300px]">
                <MagnifyingGlass size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A19F9D]" />
                <input className="pr-10 pl-4 py-2 text-[14px] w-full border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" placeholder="البحث..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <select className="border border-[#CCCCCC] rounded-[2px] px-3 py-2 text-[13px] outline-none bg-white" value={sortBy} onChange={(e: any) => setSortBy(e.target.value)}>
                <option value="sortOrder">الترتيب</option>
                <option value="revenue">الإيرادات</option>
                <option value="volume">الحجم</option>
                <option value="name">الاسم</option>
              </select>
              <div className="flex bg-[#EDEBE9] p-1 rounded-[2px]">
                <button onClick={() => setActiveTab('active')} className={cn("px-6 py-1.5 text-[13px] font-bold", activeTab === 'active' ? "bg-white text-[#0078D4]" : "text-[#605E5C]")}>النشطة</button>
                <button onClick={() => setActiveTab('inactive')} className={cn("px-6 py-1.5 text-[13px] font-bold", activeTab === 'inactive' ? "bg-white text-[#0078D4]" : "text-[#605E5C]")}>المتوقفة</button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setViewMode('table')} className={cn("p-2 border rounded-[2px]", viewMode === 'table' ? "bg-[#0078D4] text-white" : "bg-white text-[#605E5C]")}><Rows size={20}/></button>
              <button onClick={() => setViewMode('cards')} className={cn("p-2 border rounded-[2px]", viewMode === 'cards' ? "bg-[#0078D4] text-white" : "bg-white text-[#605E5C]")}><SquaresFour size={20}/></button>
            </div>
          </div>

          {loading ? (
            <div className="space-y-4">
              {Array.from({length: 4}).map((_, i) => (
                <div key={i} className="h-[72px] bg-[#F3F2F1] animate-pulse rounded-[2px]" />
              ))}
            </div>
          ) : filteredServices.length === 0 ? (
            <div className="bg-white border border-[#E1DFDD] rounded-[2px] p-12 text-center">
              <Briefcase size={48} className="text-[#A19F9D] mx-auto mb-4" />
              <h3 className="text-[16px] font-bold text-[#323130]">لا توجد خدمات</h3>
              <p className="text-[13px] text-[#605E5C] mt-2">أنشئ خدمة جديدة للبدء</p>
            </div>
          ) : viewMode === 'table' ? (
            <div className="bg-white border border-[#E1DFDD] rounded-[2px] overflow-hidden overflow-x-auto shadow-sm">
              <table className="w-full text-right" dir="rtl">
                <thead className="bg-[#FAF9F8] border-b border-[#E1DFDD]">
                  <tr>
                    <th className="p-4 text-[11px] font-bold text-[#605E5C] uppercase text-center">أيقونة</th>
                    <th className="p-4 text-[11px] font-bold text-[#605E5C] uppercase">الاسم</th>
                    <th className="p-4 text-[11px] font-bold text-[#605E5C] uppercase">الطلبات</th>
                    <th className="p-4 text-[11px] font-bold text-[#605E5C] uppercase">الإيرادات</th>
                    <th className="p-4 text-[11px] font-bold text-[#605E5C] uppercase">الرسوم</th>
                    <th className="p-4 text-[11px] font-bold text-[#605E5C] uppercase">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDEBE9]">
                  {filteredServices.map(s => {
                    const stats = getServiceStats(s);
                    return (
                      <tr key={getId(s)} className="group hover:bg-[#F3F9FF] transition-all">
                        <td className="p-4 flex justify-center cursor-pointer" onClick={() => setDetailService(s)}>
                          <div className="w-10 h-10 rounded-[2px] flex items-center justify-center text-white" style={{ backgroundColor: s.colorHex }}>
                            {s.icon || s.imageUrl || s.image ? <img src={getAbsoluteImageUrl(s.icon || s.imageUrl || s.image)} className="w-full h-full object-cover" /> : <Briefcase size={18} />}
                          </div>
                        </td>
                        <td className="p-4 font-bold text-[14px] cursor-pointer" onClick={() => setDetailService(s)}>{s.name}</td>
                        <td className="p-4 text-[13px] cursor-pointer" onClick={() => setDetailService(s)}>{stats.appCount}</td>
                        <td className="p-4 font-bold text-[#107C10] cursor-pointer" onClick={() => setDetailService(s)}>{stats.revenue.toLocaleString()}</td>
                        <td className="p-4 text-[13px] cursor-pointer" onClick={() => setDetailService(s)}>{s.defaultFeeAmount} {s.defaultFeeCurrency}</td>
                        <td className="p-4 text-[13px]">
                          <div className="flex gap-2">
                            <button onClick={() => openEdit(s)} className="text-[#0078D4] hover:bg-[#E3F2FD] p-1.5 rounded"><PencilSimple size={18} /></button>
                            <button onClick={() => deleteService(s)} className="text-[#A4262C] hover:bg-[#FDE7E9] p-1.5 rounded"><TrashIcon size={18} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredServices.map(s => {
                const stats = getServiceStats(s);
                return (
                  <div key={getId(s)} onClick={() => setDetailService(s)} className="bg-white border border-[#E1DFDD] rounded-[2px] p-5 shadow-sm hover:shadow-lg cursor-pointer transition-all group">
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-12 h-12 rounded-[2px] flex items-center justify-center text-white" style={{ backgroundColor: s.colorHex }}>
                        {s.icon || s.imageUrl || s.image ? <img src={getAbsoluteImageUrl(s.icon || s.imageUrl || s.image)} className="w-full h-full object-cover" /> : <Briefcase size={24} />}
                      </div>
                      <span className="text-[10px] text-[#A19F9D] font-bold"># {s.sortOrder}</span>
                    </div>
                    <h3 className="text-[16px] font-bold text-[#323130] mb-1">{s.name}</h3>
                    <p className="text-[12px] text-[#605E5C] line-clamp-2 mb-3">{s.description || 'بدون وصف'}</p>
                    <div className="grid grid-cols-3 gap-2 py-3 border-t border-[#EDEBE9]">
                      <div className="text-center"><p className="text-[18px] font-bold">{stats.appCount}</p><p className="text-[9px] text-[#605E5C] font-bold">طلبات</p></div>
                      <div className="text-center"><p className="text-[18px] font-bold text-[#0078D4]">{stats.destCount}</p><p className="text-[9px] text-[#605E5C] font-bold">وجهات</p></div>
                      <div className="text-center"><p className="text-[18px] font-bold text-[#107C10]">{stats.conversion}%</p><p className="text-[9px] text-[#605E5C] font-bold">قبول</p></div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-[#EDEBE9] flex items-center justify-between text-[12px]">
                      <span className="font-bold text-[#0078D4]">{s.defaultFeeAmount} {s.defaultFeeCurrency}</span>
                      <div className="flex gap-2">
                        <button onClick={(e) => { e.stopPropagation(); openEdit(s); }} className="text-[#0078D4] hover:bg-[#E3F2FD] p-1.5 rounded"><PencilSimple size={16} /></button>
                        <button onClick={(e) => { e.stopPropagation(); deleteService(s); }} className="text-[#A4262C] hover:bg-[#FDE7E9] p-1.5 rounded"><TrashIcon size={16} /></button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#E1DFDD] rounded-[2px] shadow-2xl w-full max-w-[700px] my-auto animate-in zoom-in-95 duration-300">
            <div className="h-[60px] bg-[#F8F8F8] border-b border-[#E1DFDD] flex items-center justify-between px-6 sticky top-0">
              <h2 className="text-[18px] font-bold text-[#323130]">{editing ? 'تحديث الخدمة' : 'إضافة خدمة جديدة'}</h2>
              <button onClick={() => setShowForm(false)} className="text-[#605E5C] hover:text-[#A4262C]"><XCircle size={24} weight="fill" /></button>
            </div>

            <div className="p-6 space-y-6 max-h-[calc(100vh-160px)] overflow-y-auto">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-shrink-0">
                  <label className="text-[12px] font-bold text-[#323130] block mb-2">الأيقونة</label>
                  <div className="w-32 h-32 bg-[#F3F2F1] border-2 border-dashed border-[#CCCCCC] rounded-[2px] flex items-center justify-center overflow-hidden relative group cursor-pointer">
                    {previewUrl ? <img src={getAbsoluteImageUrl(previewUrl)} className="w-full h-full object-cover" /> : <UploadSimple size={32} className="text-[#A19F9D]" />}
                    <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={e => { const f = e.target.files?.[0]; if(f){ setSelectedFile(f); setPreviewUrl(URL.createObjectURL(f)); } }} accept="image/*" />
                  </div>
                </div>

                <div className="flex-1 space-y-4">
                  <div>
                    <label className="text-[12px] font-bold text-[#323130]">الاسم *</label>
                    <input className="w-full mt-1 px-3 py-2 text-[14px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="تأشيرة الدخول" />
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#323130]">Slug *</label>
                    <input className="w-full mt-1 px-3 py-2 text-[14px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4] font-mono" value={form.slug} onChange={e => setForm({...form, slug: e.target.value})} placeholder="visa-entry" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[12px] font-bold text-[#323130]">اللون</label>
                      <input type="color" className="w-full mt-1 h-10 border rounded-[2px] cursor-pointer" value={form.colorHex} onChange={e => setForm({...form, colorHex: e.target.value})} />
                    </div>
                    <div>
                      <label className="text-[12px] font-bold text-[#323130]">الترتيب</label>
                      <input type="number" className="w-full mt-1 px-3 py-2 text-[14px] border border-[#CCCCCC] rounded-[2px] outline-none" value={form.sortOrder} onChange={e => setForm({...form, sortOrder: Number(e.target.value)})} />
                    </div>
                  </div>
                </div>
              </div>

              <textarea className="w-full px-3 py-2 text-[13px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4] min-h-[80px]" placeholder="وصف الخدمة..." value={form.description} onChange={e => setForm({...form, description: e.target.value})} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#FAF9F8] p-4 rounded-[2px]">
                <div>
                  <label className="text-[12px] font-bold text-[#323130]">الرسوم</label>
                  <input type="number" className="w-full mt-1 px-3 py-2 text-[14px] border border-[#CCCCCC] rounded-[2px]" value={form.defaultFeeAmount} onChange={e => setForm({...form, defaultFeeAmount: Number(e.target.value)})} />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#323130]">العملة</label>
                  <input className="w-full mt-1 px-3 py-2 text-[14px] border border-[#CCCCCC] rounded-[2px]" value={form.defaultFeeCurrency} onChange={e => setForm({...form, defaultFeeCurrency: e.target.value})} />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#323130]">الأيام (من)</label>
                  <input type="number" className="w-full mt-1 px-3 py-2 text-[14px] border border-[#CCCCCC] rounded-[2px]" value={form.defaultDaysMin} onChange={e => setForm({...form, defaultDaysMin: Number(e.target.value)})} />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#323130]">الأيام (إلى)</label>
                  <input type="number" className="w-full mt-1 px-3 py-2 text-[14px] border border-[#CCCCCC] rounded-[2px]" value={form.defaultDaysMax} onChange={e => setForm({...form, defaultDaysMax: Number(e.target.value)})} />
                </div>
              </div>

              <div>
                <label className="text-[12px] font-bold text-[#323130] block mb-2">ملاحظات الرسوم</label>
                <input className="w-full px-3 py-2 text-[13px] border border-[#CCCCCC] rounded-[2px]" placeholder="تدفع قبل المعالجة..." value={form.defaultFeeNotes} onChange={e => setForm({...form, defaultFeeNotes: e.target.value})} />
              </div>

              <div className="space-y-3 border-t pt-4">
                <h3 className="font-bold text-[13px]">المستندات المطلوبة</h3>
                <div className="flex gap-2">
                  <input className="flex-1 px-3 py-2 text-[13px] border border-[#CCCCCC] rounded-[2px]" placeholder="مثال: جواز السفر" value={newDocName} onChange={e => setNewDocName(e.target.value)} />
                  <button onClick={() => { if(newDocName.trim()) { setDocsList([...docsList, {name: newDocName, required: true}]); setNewDocName(''); }}} className="px-4 py-2 bg-[#107C10] text-white rounded-[2px] font-bold"><PlusIcon size={18}/></button>
                </div>
                <div className="space-y-2">
                  {docsList.map((doc, i) => (
                    <div key={i} className="flex items-center justify-between p-2 bg-white border border-[#EDEBE9] rounded-[2px]">
                      <span className="text-[12px] font-bold">{doc.name}</span>
                      <div className="flex items-center gap-2">
                        <button onClick={() => setDocsList(docsList.map((d, idx) => idx === i ? {...d, required: !d.required} : d))} className="text-[11px] font-bold px-2 py-0.5 rounded-[2px]" style={{backgroundColor: doc.required ? '#107C10' : '#FFB900', color: 'white'}}>{doc.required ? 'إلزامي' : 'اختياري'}</button>
                        <button onClick={() => setDocsList(docsList.filter((_, idx) => idx !== i))} className="px-2 py-0.5 text-red-600 hover:bg-red-50 rounded-[2px]"><TrashIcon size={14}/></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 border-t pt-4">
                <h3 className="font-bold text-[13px]">مراحل العملية</h3>
                <div className="flex gap-2">
                  <input className="flex-1 px-3 py-2 text-[13px] border border-[#CCCCCC] rounded-[2px]" placeholder="مثال: المراجعة الأولية" value={newStepName} onChange={e => setNewStepName(e.target.value)} />
                  <button onClick={() => { if(newStepName.trim()) { setTimelineSteps([...timelineSteps, newStepName]); setNewStepName(''); }}} className="px-4 py-2 bg-[#0078D4] text-white rounded-[2px] font-bold"><PlusIcon size={18}/></button>
                </div>
                <div className="space-y-2">
                  {timelineSteps.map((step, i) => (
                    <div key={i} className="flex items-center gap-3 p-2 bg-white border border-[#EDEBE9] rounded-[2px]">
                      <span className="w-6 h-6 rounded-full bg-[#0078D4] text-white flex items-center justify-center text-[11px] font-bold">{i+1}</span>
                      <span className="text-[12px] font-bold flex-1">{step}</span>
                      <button onClick={() => setTimelineSteps(timelineSteps.filter((_, idx) => idx !== i))} className="text-red-600 hover:bg-red-50 rounded-[2px] p-1"><TrashIcon size={14}/></button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-[#F3F9FF] border border-[#0078D4]/30 rounded-[2px]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.isActive} onChange={e => setForm({...form, isActive: e.target.checked})} className="w-4 h-4 accent-[#0078D4]" />
                  <span className="text-[12px] font-bold text-[#323130]">نشطة</span>
                </label>
              </div>
            </div>

            <div className="p-4 bg-[#F8F8F8] border-t border-[#E1DFDD] flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="px-6 py-2 bg-white border border-[#CCCCCC] rounded-[2px] text-[13px] font-bold hover:bg-[#F3F2F1]">إلغاء</button>
              <button onClick={handleSave} disabled={saving} className="px-6 py-2 bg-[#0078D4] text-white rounded-[2px] text-[13px] font-bold hover:bg-[#005A9E] disabled:opacity-50">{saving ? 'جاري الحفظ...' : 'حفظ'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServicesPage;

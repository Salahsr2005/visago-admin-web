import React, { useEffect, useState, useMemo } from 'react';
import {
  Plus, PencilSimple, Trash, CurrencyDollar, ArrowUp, ArrowDown,
  MagnifyingGlass, XCircle, Funnel, CalendarBlank, ArrowsClockwise,
  CaretLeft, CaretRight, ChartPie, Receipt, Wallet,
  TrendUp, TrendDown, ChartLine, DownloadSimple, List,
  Buildings, ProjectorScreen, Info, CheckCircle, WarningCircle
} from '@phosphor-icons/react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  AreaChart, Area, Legend, ComposedChart, Line
} from 'recharts';
import { api } from '@/lib/api';
import { showClayToast } from '@/components/clay/ClayToast';
import { cn } from '@/lib/utils';
import { isSuperAdmin } from '@/lib/auth';

const COLORS = ['#0078D4', '#107C10', '#D83B01', '#5C2D91', '#FFB900', '#00B7C3', '#E3008C', '#004578'];
const CATEGORIES = [
  { value: 'visa_fee', label: 'رسوم التأشيرة', color: '#107C10' },
  { value: 'service_fee', label: 'رسوم الخدمة', color: '#0078D4' },
  { value: 'consultation', label: 'استشارة', color: '#5C2D91' },
  { value: 'office_rent', label: 'إيجار المكتب', color: '#D83B01' },
  { value: 'salary', label: 'رواتب', color: '#A4262C' },
  { value: 'marketing', label: 'تسويق', color: '#FFB900' },
  { value: 'utilities', label: 'مرافق', color: '#00B7C3' },
  { value: 'other', label: 'أخرى', color: '#797775' },
];

const getId = (t: any) => t?._id || t?.id || '';

interface Transaction {
  id?: string; _id?: string; type: string; category: string;
  amount: number; currency: string; notes?: string; date?: string;
  companyId?: string; departmentId?: string; applicationId?: string;
  createdAt?: string; company?: any; department?: any;
}

const emptyTx: Transaction = {
  type: 'income', category: 'visa_fee', amount: 0, currency: 'DZD', notes: '', date: new Date().toISOString().split('T')[0],
};

const TransactionsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'list' | 'analytics'>('list');
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const limit = 20;
  const [filters, setFilters] = useState({ type: '', category: '', startDate: '', endDate: '', companyId: '', departmentId: '' });
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [form, setForm] = useState<Transaction>(emptyTx);
  const [saving, setSaving] = useState(false);
  const [companies, setCompanies] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const superAdmin = isSuperAdmin();

  useEffect(() => { loadData(); }, [page, filters]);
  useEffect(() => { loadMeta(); }, []);

  const loadMeta = async () => {
    try {
      const [cRes, dRes] = await Promise.allSettled([
        api.companies.getAll(), api.departments.getAll()
      ]);
      if (cRes.status === 'fulfilled') setCompanies(Array.isArray(cRes.value) ? cRes.value : cRes.value?.data || []);
      if (dRes.status === 'fulfilled') setDepartments(Array.isArray(dRes.value) ? dRes.value : dRes.value?.data || []);
    } catch {}
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const params: any = { page, limit, ...filters };
      const [txRes, sumRes] = await Promise.allSettled([
        api.transactions.getAll(params),
        api.transactions.getSummary(filters),
      ]);
      if (txRes.status === 'fulfilled') {
        const r = txRes.value;
        setTxs(Array.isArray(r) ? r : r?.data || []);
        setTotalCount(r?.total || r?.meta?.total || (Array.isArray(r) ? r.length : 0));
      }
      if (sumRes.status === 'fulfilled') setSummary(sumRes.value?.data || sumRes.value);
    } catch { showClayToast('error', 'فشل تحميل المعاملات'); }
    finally { setLoading(false); }
  };

  const handleSave = async () => {
    if (!form.amount || form.amount <= 0) { showClayToast('warning', 'المبلغ مطلوب'); return; }
    setSaving(true);
    try {
      const payload = { ...form, amount: Number(form.amount), date: form.date ? new Date(form.date).toISOString() : undefined };
      if (editing) await api.transactions.update(getId(editing), { category: payload.category, amount: payload.amount, notes: payload.notes });
      else await api.transactions.create(payload);
      showClayToast('success', editing ? 'تم التحديث' : 'تم إنشاء المعاملة');
      setShowForm(false); loadData();
    } catch (err: any) { showClayToast('error', err?.message || 'فشل الحفظ'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (t: Transaction) => {
    if (!confirm('تأكيد حذف هذه المعاملة؟')) return;
    try { await api.transactions.delete(getId(t)); showClayToast('success', 'تم الحذف'); loadData(); }
    catch (err: any) { showClayToast('error', err?.message || 'فشل الحذف'); }
  };

  const totalIncome = summary?.totalIncome || 0;
  const totalExpenses = summary?.totalExpenses || 0;
  const netRevenue = summary?.netRevenue || (totalIncome - totalExpenses);
  const margin = totalIncome > 0 ? Math.round((netRevenue / totalIncome) * 100) : 0;

  const catData = useMemo(() => {
    if (!summary?.byCategory) return [];
    return Object.entries(summary.byCategory).map(([k, v]: [string, any], i) => ({
      name: CATEGORIES.find(c => c.value === k)?.label || k,
      value: typeof v === 'number' ? v : v?.total || 0,
      fill: CATEGORIES.find(c => c.value === k)?.color || COLORS[i % COLORS.length],
    })).sort((a, b) => b.value - a.value);
  }, [summary]);

  const deptData = useMemo(() => {
    if (!summary?.byDepartment) return [];
    return Object.entries(summary.byDepartment).map(([k, v]: [string, any], i) => ({
      name: departments.find(d => getId(d) === k)?.name || k,
      amount: typeof v === 'number' ? v : v?.total || 0,
      fill: COLORS[i % COLORS.length]
    })).sort((a, b) => b.amount - a.amount);
  }, [summary, departments]);

  const trendData = useMemo(() => {
    // Grouping by date for the chart
    const groups: Record<string, { date: string; income: number; expense: number }> = {};
    txs.forEach(t => {
      const d = new Date(t.date || t.createdAt || '').toISOString().split('T')[0];
      if (!groups[d]) groups[d] = { date: d, income: 0, expense: 0 };
      if (t.type === 'income') groups[d].income += Number(t.amount);
      else groups[d].expense += Number(t.amount);
    });
    return Object.values(groups).sort((a, b) => a.date.localeCompare(b.date));
  }, [txs]);

  const setDatePreset = (preset: 'today' | 'month' | 'year' | 'all') => {
    const now = new Date();
    let start = '';
    const end = now.toISOString().split('T')[0];
    
    if (preset === 'today') {
      start = end;
    } else if (preset === 'month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      start = firstDay.toISOString().split('T')[0];
    } else if (preset === 'year') {
      const firstDay = new Date(now.getFullYear(), 0, 1);
      start = firstDay.toISOString().split('T')[0];
    }
    
    setFilters(p => ({ ...p, startDate: start, endDate: end }));
    setPage(1);
  };

  const resetFilters = () => {
    setFilters({ type: '', category: '', startDate: '', endDate: '', companyId: '', departmentId: '' });
    setPage(1);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* Dynamic Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#E1DFDD]">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-[#107C10] rounded-[4px] flex items-center justify-center text-white shadow-lg rotate-3 group-hover:rotate-0 transition-transform">
            <Wallet size={32} weight="duotone" />
          </div>
          <div className="space-y-1">
            <h1 className="text-[28px] font-black text-[#323130] tracking-tight">المركز المالي</h1>
            <p className="text-[13px] text-[#605E5C] font-medium">إدارة السيولة، المصاريف، وتحليل الهامش الربحي</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="bg-[#EDEBE9] p-1 rounded-[4px] flex">
            <button 
              onClick={() => setActiveTab('list')}
              className={cn("px-4 py-1.5 text-[12px] font-bold transition-all rounded-[3px]", activeTab === 'list' ? "bg-white text-[#107C10] shadow-sm" : "text-[#605E5C] hover:text-[#323130]")}
            >
              <div className="flex items-center gap-2"><List size={16} /> سجل العمليات</div>
            </button>
            <button 
              onClick={() => setActiveTab('analytics')}
              className={cn("px-4 py-1.5 text-[12px] font-bold transition-all rounded-[3px]", activeTab === 'analytics' ? "bg-white text-[#107C10] shadow-sm" : "text-[#605E5C] hover:text-[#323130]")}
            >
              <div className="flex items-center gap-2"><ChartLine size={16} /> التحليل المالي</div>
            </button>
          </div>
          <div className="h-8 w-[1px] bg-[#E1DFDD] mx-1 hidden md:block" />
          <button onClick={loadData} className="p-2.5 bg-white border border-[#E1DFDD] rounded-[4px] text-[#605E5C] hover:bg-[#F3F2F1] transition-all" title="تحديث">
            <ArrowsClockwise size={18} weight="bold" />
          </button>
          {superAdmin && (
            <button onClick={() => { setEditing(null); setForm({ ...emptyTx, date: new Date().toISOString().split('T')[0] }); setShowForm(true); }} 
              className="px-6 py-2.5 bg-[#107C10] text-white rounded-[4px] text-[13px] font-black flex items-center gap-2 shadow-[0_4px_14px_0_rgba(16,124,16,0.39)] hover:bg-[#0B5A0B] transform hover:-translate-y-0.5 transition-all">
              <Plus size={18} weight="bold" /> معاملة جديدة
            </button>
          )}
        </div>
      </div>

      {/* KPI Section with Growth/Margin indicators */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          label="إجمالي الإيرادات" 
          value={totalIncome} 
          icon={<TrendUp size={20} />} 
          color="#107C10" 
          bgColor="#DFF6DD"
          footer={<span className="text-[10px] font-bold text-[#107C10]">دخل تراكمي للفترة المحددة</span>}
        />
        <StatCard 
          label="إجمالي المصروفات" 
          value={totalExpenses} 
          icon={<TrendDown size={20} />} 
          color="#A4262C" 
          bgColor="#FDE7E9"
          footer={<span className="text-[10px] font-bold text-[#A4262C]">تكاليف تشغيلية وضريبية</span>}
        />
        <StatCard 
          label="صافي الربح" 
          value={netRevenue} 
          icon={<CurrencyDollar size={20} />} 
          color="#0078D4" 
          bgColor="#E3F2FD"
          footer={<span className={cn("text-[10px] font-bold", netRevenue >= 0 ? "text-[#107C10]" : "text-[#A4262C]")}>{netRevenue >= 0 ? 'فائض مالي' : 'عجز مالي'}</span>}
        />
        <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-5 shadow-sm flex flex-col justify-between overflow-hidden relative group">
          <div className="absolute -right-4 -bottom-4 opacity-10 rotate-12 group-hover:rotate-0 transition-transform duration-500">
             <ChartPie size={120} weight="fill" />
          </div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-black text-[#605E5C] uppercase tracking-wider">هامش الربح</span>
            <div className={cn("p-1.5 rounded-[4px]", margin > 20 ? "bg-[#DFF6DD] text-[#107C10]" : "bg-[#FFF4CE] text-[#797775]")}>
              {margin > 20 ? <CheckCircle size={16} weight="fill" /> : <WarningCircle size={16} weight="fill" />}
            </div>
          </div>
          <div className="flex items-end gap-2">
            <span className="text-[32px] font-black text-[#323130] leading-none">{margin}%</span>
          </div>
          <div className="w-full h-1.5 bg-[#EDEBE9] rounded-full mt-4 overflow-hidden">
            <div className="h-full bg-[#107C10] transition-all duration-1000" style={{ width: `${Math.min(100, Math.max(0, margin))}%` }} />
          </div>
        </div>
      </div>

      {activeTab === 'analytics' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in slide-in-from-bottom-4 duration-500">
          
          {/* Comparative Area Chart */}
          <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-6 shadow-sm flex flex-col h-[400px]">
            <div className="flex items-center justify-between mb-6 border-b border-[#E1DFDD] pb-4">
              <div className="space-y-0.5">
                <h3 className="text-[15px] font-black text-[#323130]">تحليل التدفق النقدي</h3>
                <p className="text-[11px] text-[#605E5C]">مقارنة الإيرادات بالمصاريف يومياً</p>
              </div>
            </div>
            <div className="flex-1 w-full min-h-0" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E1DFDD" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#605E5C', fontWeight: 600 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#605E5C', fontWeight: 600 }} />
                  <RechartsTooltip contentStyle={{ borderRadius: '4px', border: '1px solid #E1DFDD', fontSize: '11px', fontWeight: 600 }} />
                  <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', paddingBottom: '10px' }} />
                  <Area type="monotone" dataKey="income" name="إيرادات" fill="#107C10" stroke="#107C10" fillOpacity={0.1} strokeWidth={2} />
                  <Area type="monotone" dataKey="expense" name="مصاريف" fill="#A4262C" stroke="#A4262C" fillOpacity={0.1} strokeWidth={2} />
                  <Line type="monotone" dataKey={(d: any) => d.income - d.expense} name="الصافي" stroke="#0078D4" strokeDasharray="5 5" strokeWidth={1.5} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Distribution with Progress Bars */}
          <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-6 shadow-sm h-[400px] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between mb-6 border-b border-[#E1DFDD] pb-4">
              <div className="space-y-0.5">
                <h3 className="text-[15px] font-black text-[#323130]">توزيع الإيرادات حسب الفئة</h3>
                <p className="text-[11px] text-[#605E5C]">أهم مصادر الدخل التشغيلي</p>
              </div>
              <ChartPie size={20} className="text-[#5C2D91]" weight="duotone" />
            </div>
            <div className="flex flex-1 gap-6 overflow-hidden">
              <div className="w-[40%] h-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={catData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={4} dataKey="value" nameKey="name">
                      {catData.map((entry, index) => <Cell key={index} fill={entry.fill} />)}
                    </Pie>
                    <RechartsTooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-[60%] space-y-4 overflow-y-auto pr-2 custom-scrollbar">
                {catData.map((d, i) => {
                  const percentage = totalIncome > 0 ? Math.round((d.value / totalIncome) * 100) : 0;
                  return (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between text-[11px] font-bold text-[#323130]">
                        <span>{d.name}</span>
                        <span>{percentage}%</span>
                      </div>
                      <div className="w-full h-2 bg-[#F3F2F1] rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-1000" style={{ backgroundColor: d.fill, width: `${percentage}%` }} />
                      </div>
                      <div className="text-[9px] text-[#605E5C] font-mono">{d.value.toLocaleString()} DZD</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Department Performance */}
          {deptData.length > 0 && (
            <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6 border-b border-[#E1DFDD] pb-4">
                 <div className="space-y-0.5">
                   <h3 className="text-[15px] font-black text-[#323130]">أداء الأقسام</h3>
                   <p className="text-[11px] text-[#605E5C]">مقارنة الإسهام المالي للأقسام المختلفة</p>
                 </div>
                 <ProjectorScreen size={20} className="text-[#0078D4]" weight="duotone" />
              </div>
              <div className="h-[250px]" dir="ltr">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={deptData}>
                       <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E1DFDD" />
                       <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#605E5C', fontWeight: 600 }} />
                       <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#605E5C', fontWeight: 600 }} />
                       <RechartsTooltip />
                       <Bar dataKey="amount" name="المبلغ" radius={[4, 4, 0, 0]} barSize={40}>
                         {deptData.map((entry, index) => <Cell key={index} fill={entry.fill} />)}
                       </Bar>
                    </BarChart>
                 </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Financial Insights Card */}
          <div className="bg-[#107C10] rounded-[4px] p-6 shadow-lg text-white flex flex-col justify-between overflow-hidden relative">
             <div className="absolute -right-10 -top-10 opacity-10 rotate-12">
                <TrendUp size={200} weight="fill" />
             </div>
             <div className="relative z-10">
                <h3 className="text-[18px] font-black mb-2 flex items-center gap-2">
                   <Info size={24} /> رؤية مالية ذكية
                </h3>
                <p className="text-[13px] opacity-90 leading-relaxed mb-6">
                   بناءً على البيانات الحالية، يمثل قسم <span className="font-black underline">{deptData[0]?.name || 'الرئيسي'}</span> القوة الدافعة للإيرادات، 
                   بينما تشكل فئة <span className="font-black underline">{catData[0]?.name || 'الخدمات'}</span> النسبة الأكبر من الدخل. 
                   هامش الربح الحالي <span className="font-black px-2 bg-white/20 rounded">{margin}%</span> يعتبر ضمن النطاق {margin > 20 ? 'الممتاز' : 'المقبول'}.
                </p>
             </div>
             <div className="relative z-10 flex items-center gap-4 border-t border-white/20 pt-4">
                <div className="flex flex-col">
                   <span className="text-[10px] uppercase font-bold opacity-70">الكفاءة المالية</span>
                   <span className="text-[20px] font-black">مرتفعة</span>
                </div>
                <div className="h-8 w-[1px] bg-white/20" />
                <div className="flex flex-col">
                   <span className="text-[10px] uppercase font-bold opacity-70">المخاطر</span>
                   <span className="text-[20px] font-black">منخفضة</span>
                </div>
             </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4 animate-in slide-in-from-bottom-4 duration-500">
          
          {/* Advanced Filters Bar */}
          <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-5 shadow-sm space-y-4">
             <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Funnel size={18} className="text-[#0078D4]" />
                    <h3 className="text-[13px] font-black text-[#323130] uppercase tracking-wider">تصفية متقدمة</h3>
                  </div>
                  <div className="flex bg-[#F3F2F1] p-0.5 rounded-[4px] gap-1">
                    <button onClick={() => setDatePreset('today')} className="px-2 py-1 text-[10px] font-bold text-[#605E5C] hover:bg-white rounded transition-all">اليوم</button>
                    <button onClick={() => setDatePreset('month')} className="px-2 py-1 text-[10px] font-bold text-[#605E5C] hover:bg-white rounded transition-all">هذا الشهر</button>
                    <button onClick={() => setDatePreset('year')} className="px-2 py-1 text-[10px] font-bold text-[#605E5C] hover:bg-white rounded transition-all">هذه السنة</button>
                  </div>
                </div>
                <button onClick={resetFilters} className="text-[11px] font-bold text-[#A4262C] hover:underline">إعادة ضبط المرشحات</button>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#605E5C] pr-1">نوع العملية</label>
                  <select className="w-full h-10 px-3 bg-[#F8F8F8] border border-[#E1DFDD] rounded-[4px] text-[12px] font-bold outline-none focus:border-[#107C10]"
                    value={filters.type} onChange={e => setFilters({ ...filters, type: e.target.value })}>
                    <option value="">جميع الأنواع</option>
                    <option value="income">الإيرادات ↑</option>
                    <option value="expense">المصروفات ↓</option>
                  </select>
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#605E5C] pr-1">الفئة</label>
                  <select className="w-full h-10 px-3 bg-[#F8F8F8] border border-[#E1DFDD] rounded-[4px] text-[12px] font-bold outline-none focus:border-[#107C10]"
                    value={filters.category} onChange={e => setFilters({ ...filters, category: e.target.value })}>
                    <option value="">جميع الفئات</option>
                    {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#605E5C] pr-1">الشركة</label>
                  <select className="w-full h-10 px-3 bg-[#F8F8F8] border border-[#E1DFDD] rounded-[4px] text-[12px] font-bold outline-none focus:border-[#107C10]"
                    value={filters.companyId} onChange={e => setFilters({ ...filters, companyId: e.target.value })}>
                    <option value="">جميع الشركات</option>
                    {companies.map(c => <option key={getId(c)} value={getId(c)}>{c.name}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#605E5C] pr-1">القسم</label>
                  <select className="w-full h-10 px-3 bg-[#F8F8F8] border border-[#E1DFDD] rounded-[4px] text-[12px] font-bold outline-none focus:border-[#107C10]"
                    value={filters.departmentId} onChange={e => setFilters({ ...filters, departmentId: e.target.value })}>
                    <option value="">جميع الأقسام</option>
                    {departments.map(d => <option key={getId(d)} value={getId(d)}>{d.name}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#605E5C] pr-1">من تاريخ</label>
                  <div className="relative">
                    <CalendarBlank size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A19F9D]" />
                    <input type="date" className="w-full h-10 pr-9 pl-3 bg-[#F8F8F8] border border-[#E1DFDD] rounded-[4px] text-[12px] font-bold outline-none focus:border-[#107C10]"
                      value={filters.startDate} onChange={e => setFilters({ ...filters, startDate: e.target.value })} />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#605E5C] pr-1">إلى تاريخ</label>
                  <div className="relative">
                    <CalendarBlank size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A19F9D]" />
                    <input type="date" className="w-full h-10 pr-9 pl-3 bg-[#F8F8F8] border border-[#E1DFDD] rounded-[4px] text-[12px] font-bold outline-none focus:border-[#107C10]"
                      value={filters.endDate} onChange={e => setFilters({ ...filters, endDate: e.target.value })} />
                  </div>
                </div>
             </div>
          </div>

          {/* Transactions List */}
          <div className="bg-white border border-[#E1DFDD] rounded-[4px] shadow-sm overflow-hidden border-t-[3px] border-t-[#107C10]">
             <div className="overflow-x-auto">
               <table className="w-full text-right border-collapse">
                 <thead>
                   <tr className="bg-[#FAF9F8] border-b border-[#E1DFDD]">
                     <th className="px-6 py-4 text-[11px] font-black text-[#323130] uppercase tracking-widest">التاريخ</th>
                     <th className="px-6 py-4 text-[11px] font-black text-[#323130] uppercase tracking-widest">التصنيف</th>
                     <th className="px-6 py-4 text-[11px] font-black text-[#323130] uppercase tracking-widest">المصدر / القسم</th>
                     <th className="px-6 py-4 text-[11px] font-black text-[#323130] uppercase tracking-widest">المبلغ</th>
                     <th className="px-6 py-4 text-[11px] font-black text-[#323130] uppercase tracking-widest">ملاحظات</th>
                     {superAdmin && <th className="px-6 py-4 text-[11px] font-black text-[#323130] uppercase tracking-widest w-24">إجراءات</th>}
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-[#EDEBE9]">
                    {loading ? (
                       Array.from({ length: 8 }).map((_, i) => (
                          <tr key={i} className="animate-pulse">
                            <td colSpan={6} className="px-6 py-5"><div className="h-5 bg-[#F3F2F1] rounded-[2px] w-full" /></td>
                          </tr>
                       ))
                    ) : txs.length > 0 ? (
                       txs.map((t) => (
                          <tr key={getId(t)} className="group hover:bg-[#F3F9FF] transition-all cursor-default">
                             <td className="px-6 py-4">
                                <div className="flex flex-col">
                                   <span className="text-[13px] font-black text-[#323130]">{new Date(t.date || t.createdAt || '').toLocaleDateString('ar-DZ', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                                   <span className="text-[10px] text-[#A19F9D] font-mono">{new Date(t.date || t.createdAt || '').toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                             </td>
                             <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                   <div className={cn("w-2 h-8 rounded-full", t.type === 'income' ? "bg-[#107C10]" : "bg-[#A4262C]")} />
                                   <div className="flex flex-col">
                                      <span className={cn("text-[10px] font-black uppercase px-1.5 py-0.5 rounded-[2px] w-fit mb-1", 
                                        t.type === 'income' ? "bg-[#DFF6DD] text-[#107C10]" : "bg-[#FDE7E9] text-[#A4262C]"
                                      )}>
                                        {t.type === 'income' ? 'إيراد' : 'مصروف'}
                                      </span>
                                      <span className="text-[12px] font-bold text-[#605E5C]">{CATEGORIES.find(c => c.value === t.category)?.label || t.category}</span>
                                   </div>
                                </div>
                             </td>
                             <td className="px-6 py-4">
                                <div className="flex flex-col gap-1">
                                   <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#323130]">
                                      <Buildings size={14} className="text-[#A19F9D]" />
                                      {t.company?.name || '—'}
                                   </div>
                                   <div className="flex items-center gap-1.5 text-[11px] text-[#605E5C]">
                                      <ProjectorScreen size={14} className="text-[#A19F9D]" />
                                      {t.department?.name || '—'}
                                   </div>
                                </div>
                             </td>
                             <td className="px-6 py-4">
                                <span className={cn("text-[16px] font-black", t.type === 'income' ? "text-[#107C10]" : "text-[#A4262C]")}>
                                   {t.type === 'income' ? '+' : '-'}{Number(t.amount).toLocaleString()}
                                   <span className="text-[11px] mr-1 opacity-70">{t.currency}</span>
                                </span>
                             </td>
                             <td className="px-6 py-4">
                                <div className="flex items-center gap-2 group/note">
                                   <span className="text-[11px] text-[#605E5C] max-w-[200px] truncate" title={t.notes}>{t.notes || 'لا توجد ملاحظات'}</span>
                                   {t.notes && <Info size={14} className="text-[#A19F9D] opacity-0 group-hover/note:opacity-100 transition-opacity" />}
                                </div>
                             </td>
                             {superAdmin && (
                                <td className="px-6 py-4">
                                   <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <button onClick={() => openEdit(t)} className="p-2 text-[#0078D4] hover:bg-white rounded-full shadow-sm border border-transparent hover:border-[#E1DFDD] transition-all"><PencilSimple size={18} /></button>
                                      <button onClick={() => handleDelete(t)} className="p-2 text-[#A4262C] hover:bg-white rounded-full shadow-sm border border-transparent hover:border-[#E1DFDD] transition-all"><Trash size={18} /></button>
                                   </div>
                                </td>
                             )}
                          </tr>
                       ))
                    ) : (
                       <tr><td colSpan={6} className="px-6 py-20 text-center"><div className="flex flex-col items-center gap-3"><Receipt size={48} className="text-[#E1DFDD]" /><p className="text-[14px] font-bold text-[#A19F9D]">لم يتم العثور على أي معاملات مالية</p><button onClick={resetFilters} className="text-[12px] text-[#0078D4] hover:underline">إلغاء جميع المرشحات</button></div></td></tr>
                    )}
                 </tbody>
               </table>
             </div>
             
             {/* Pagination */}
             <div className="px-6 py-4 bg-[#FAF9F8] border-t border-[#E1DFDD] flex items-center justify-between">
                <div className="flex items-center gap-4">
                   <span className="text-[12px] font-bold text-[#605E5C]">إجمالي النتائج: <span className="text-[#323130]">{totalCount}</span></span>
                   <button className="text-[11px] font-bold text-[#0078D4] hover:underline flex items-center gap-1"><DownloadSimple size={14} /> تصدير التقرير (Excel)</button>
                </div>
                <div className="flex items-center gap-3">
                   <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="p-2 border border-[#E1DFDD] rounded-[4px] bg-white text-[#605E5C] disabled:opacity-40 hover:bg-[#F3F2F1] transition-all shadow-sm"><CaretRight size={18} weight="bold" /></button>
                   <div className="flex items-center gap-1 px-3 py-1 bg-white border border-[#E1DFDD] rounded-[4px] shadow-sm"><span className="text-[13px] font-black text-[#0078D4]">{page}</span><span className="text-[11px] text-[#A19F9D]">/</span><span className="text-[11px] font-bold text-[#605E5C]">{Math.ceil(totalCount / limit) || 1}</span></div>
                   <button disabled={page * limit >= totalCount} onClick={() => setPage(p => p + 1)} className="p-2 border border-[#E1DFDD] rounded-[4px] bg-white text-[#605E5C] disabled:opacity-40 hover:bg-[#F3F2F1] transition-all shadow-sm"><CaretLeft size={18} weight="bold" /></button>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* Modern Transaction Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-[#252423]/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white border border-[#E1DFDD] rounded-[8px] shadow-2xl w-full max-w-[600px] overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="h-[70px] bg-[#FAF9F8] border-b border-[#E1DFDD] flex items-center justify-between px-8">
               <div className="flex items-center gap-3">
                  <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-white", form.type === 'income' ? "bg-[#107C10]" : "bg-[#A4262C]")}>
                    {form.type === 'income' ? <ArrowUp size={20} weight="bold" /> : <ArrowDown size={20} weight="bold" />}
                  </div>
                  <h2 className="text-[18px] font-black text-[#323130]">{editing ? 'تعديل المعاملة' : 'تسجيل معاملة مالية جديدة'}</h2>
               </div>
               <button onClick={() => setShowForm(false)} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#FDE7E9] hover:text-[#A4262C] transition-all"><XCircle size={28} weight="fill" /></button>
            </div>
            
            <div className="p-8 space-y-6 max-h-[75vh] overflow-y-auto custom-scrollbar">
               {/* Toggle Type */}
               <div className="grid grid-cols-2 gap-4 p-1 bg-[#F3F2F1] rounded-[6px]">
                  <button onClick={() => setForm(p => ({ ...p, type: 'income' }))}
                    className={cn("py-3 rounded-[4px] text-[13px] font-black transition-all flex items-center justify-center gap-2", 
                      form.type === 'income' ? "bg-white text-[#107C10] shadow-md" : "text-[#605E5C] hover:text-[#323130]"
                    )}>إيراد مالي (دخل) ↑</button>
                  <button onClick={() => setForm(p => ({ ...p, type: 'expense' }))}
                    className={cn("py-3 rounded-[4px] text-[13px] font-black transition-all flex items-center justify-center gap-2", 
                      form.type === 'expense' ? "bg-white text-[#A4262C] shadow-md" : "text-[#605E5C] hover:text-[#323130]"
                    )}>مصروف مالي (خرج) ↓</button>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black text-[#323130] uppercase tracking-wider pr-1">التصنيف المحاسبي *</label>
                    <select className="w-full h-11 px-4 bg-[#F8F8F8] border border-[#E1DFDD] rounded-[6px] text-[13px] font-bold outline-none focus:border-[#107C10] transition-all"
                      value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                      {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black text-[#323130] uppercase tracking-wider pr-1">المبلغ المالي ({form.currency}) *</label>
                    <div className="relative">
                       <CurrencyDollar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A19F9D]" />
                       <input type="number" className="w-full h-11 px-4 pl-10 bg-[#F8F8F8] border border-[#E1DFDD] rounded-[6px] text-[16px] font-black outline-none focus:border-[#107C10] transition-all"
                         value={form.amount} onChange={e => setForm(p => ({ ...p, amount: Number(e.target.value) }))} />
                    </div>
                  </div>
               </div>

               <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-[#323130] uppercase tracking-wider pr-1">تاريخ العملية</label>
                  <div className="relative">
                    <CalendarBlank size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A19F9D]" />
                    <input type="date" className="w-full h-11 pr-12 pl-4 bg-[#F8F8F8] border border-[#E1DFDD] rounded-[6px] text-[13px] font-bold outline-none focus:border-[#107C10] transition-all"
                      value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} />
                  </div>
               </div>

               {!editing && companies.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-[#F3F9FF] border border-[#0078D4]/20 rounded-[6px]">
                     <div className="space-y-1.5">
                        <label className="text-[11px] font-black text-[#323130] flex items-center gap-2"><Buildings size={14} /> الشركة المعنية</label>
                        <select className="w-full h-11 px-3 bg-white border border-[#E1DFDD] rounded-[4px] text-[12px] font-bold outline-none"
                          value={form.companyId || ''} onChange={e => setForm(p => ({ ...p, companyId: e.target.value || undefined }))}>
                          <option value="">لا توجد شركة محددة</option>
                          {companies.map(c => <option key={getId(c)} value={getId(c)}>{c.name}</option>)}
                        </select>
                     </div>
                     <div className="space-y-1.5">
                        <label className="text-[11px] font-black text-[#323130] flex items-center gap-2"><ProjectorScreen size={14} /> القسم المسؤول</label>
                        <select className="w-full h-11 px-3 bg-white border border-[#E1DFDD] rounded-[4px] text-[12px] font-bold outline-none"
                          value={form.departmentId || ''} onChange={e => setForm(p => ({ ...p, departmentId: e.target.value || undefined }))}>
                          <option value="">لا يوجد قسم محدد</option>
                          {departments.map(d => <option key={getId(d)} value={getId(d)}>{d.name}</option>)}
                        </select>
                     </div>
                  </div>
               )}

               <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-[#323130] uppercase tracking-wider pr-1">تفاصيل وملاحظات إضافية</label>
                  <textarea rows={3} className="w-full p-4 bg-[#F8F8F8] border border-[#E1DFDD] rounded-[6px] text-[13px] font-medium outline-none focus:border-[#107C10] transition-all resize-none"
                    value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="أضف تفاصيل حول سبب المعاملة..." />
               </div>
            </div>

            <div className="p-6 bg-[#FAF9F8] border-t border-[#E1DFDD] flex justify-end gap-3">
               <button onClick={() => setShowForm(false)} className="px-8 py-3 bg-white border border-[#E1DFDD] rounded-[4px] text-[13px] font-black text-[#605E5C] hover:bg-[#F3F2F1] transition-all">تجاهل</button>
               <button onClick={handleSave} disabled={saving} className="px-10 py-3 bg-[#107C10] text-white rounded-[4px] text-[13px] font-black hover:bg-[#0B5A0B] disabled:opacity-50 shadow-lg transition-all">
                 {saving ? 'جاري المعالجة...' : editing ? 'تحديث المعاملة' : 'تسجيل المعاملة الآن'}
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── Shared Components ─── */

const StatCard = ({ label, value, icon, color, bgColor, footer }: {
  label: string; value: number; icon: React.ReactNode; color: string; bgColor: string; footer: React.ReactNode;
}) => (
  <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-5 shadow-sm hover:shadow-md transition-shadow group">
    <div className="flex items-center justify-between mb-4">
       <span className="text-[11px] font-black text-[#605E5C] uppercase tracking-wider">{label}</span>
       <div className="w-10 h-10 rounded-[8px] flex items-center justify-center group-hover:scale-110 transition-transform" style={{ backgroundColor: bgColor, color: color }}>
          {icon}
       </div>
    </div>
    <div className="flex items-baseline gap-2 mb-4">
       <span className="text-[28px] font-black text-[#323130] leading-none">{value.toLocaleString()}</span>
       <span className="text-[12px] font-bold text-[#A19F9D]">DZD</span>
    </div>
    <div className="pt-3 border-t border-[#F3F2F1]">
       {footer}
    </div>
  </div>
);

export default TransactionsPage;

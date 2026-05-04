import React, { useEffect, useState } from 'react';
import {
  FileText, Clock, Briefcase, MapPin,
  TrendUp, ArrowUpRight,
  Receipt, Users, Globe, ChartPie, CurrencyDollar,
  ArrowsClockwise, CalendarBlank, Funnel,
} from '@phosphor-icons/react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell,
} from 'recharts';
import { api } from '@/lib/api';
import { showClayToast } from '@/components/clay/ClayToast';

const COLORS = ['#0078D4', '#107C10', '#D83B01', '#5C2D91', '#FFB900', '#00B7C3', '#E3008C', '#004578'];

const DashboardPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<any>(null);
  const [appStats, setAppStats] = useState<any>(null);
  const [revenueStats, setRevenueStats] = useState<any>(null);
  const [topDestinations, setTopDestinations] = useState<any[]>([]);
  const [topServices, setTopServices] = useState<any[]>([]);
  const [userStats, setUserStats] = useState<any>(null);
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const params = {
        ...(dateRange.startDate ? { startDate: dateRange.startDate } : {}),
        ...(dateRange.endDate ? { endDate: dateRange.endDate } : {}),
      };

      const [overviewRes, appRes, revRes, destRes, svcRes, usrRes] = await Promise.allSettled([
        api.statistics.overview(params),
        api.statistics.applications(params),
        api.statistics.revenue(params),
        api.statistics.destinations(),
        api.statistics.services(),
        api.statistics.users(),
      ]);

      if (overviewRes.status === 'fulfilled') setOverview(overviewRes.value?.data || overviewRes.value);
      if (appRes.status === 'fulfilled') setAppStats(appRes.value?.data || appRes.value);
      if (revRes.status === 'fulfilled') setRevenueStats(revRes.value?.data || revRes.value);
      if (destRes.status === 'fulfilled') {
        const d = destRes.value?.data || destRes.value;
        setTopDestinations(Array.isArray(d) ? d : []);
      }
      if (svcRes.status === 'fulfilled') {
        const s = svcRes.value?.data || svcRes.value;
        setTopServices(Array.isArray(s) ? s : []);
      }
      if (usrRes.status === 'fulfilled') setUserStats(usrRes.value?.data || usrRes.value);
    } catch (err: any) {
      showClayToast('error', 'فشل في تحميل بيانات لوحة التحكم');
    } finally {
      setLoading(false);
    }
  };

  const applyFilter = () => { loadData(); };

  // Safe accessors
  const apps = overview?.applications || {};
  const rev = overview?.revenue || {};
  const platform = overview?.platform || {};
  const users = overview?.users || {};

  if (loading) return (
    <div className="space-y-4 animate-pulse">
      <div className="h-10 bg-[#F3F2F1] rounded-[2px] w-1/3" />
      <div className="grid grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-[110px] bg-[#F3F2F1] rounded-[2px]" />)}
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 h-[400px] bg-[#F3F2F1] rounded-[2px]" />
        <div className="h-[400px] bg-[#F3F2F1] rounded-[2px]" />
      </div>
    </div>
  );

  // Build pie data from app stats
  const statusPieData = [
    { name: 'مقبول', value: apps.approved || 0, color: '#107C10' },
    { name: 'معلق', value: apps.pending || 0, color: '#FFB900' },
    { name: 'مرفوض', value: apps.rejected || 0, color: '#A4262C' },
  ].filter(d => d.value > 0);

  // Build service bar data
  const svcBarData = topServices.slice(0, 8).map((s: any, i: number) => ({
    name: s.name || s.serviceType?.name || `خدمة ${i + 1}`,
    count: s.count || s.total || s._count?.id || 0,
    fill: COLORS[i % COLORS.length],
  }));

  // Build destination bar data
  const destBarData = topDestinations.slice(0, 6).map((d: any, i: number) => ({
    name: d.country || d.name || d.destination?.country || `وجهة ${i + 1}`,
    count: d.count || d.total || d._count?.id || 0,
    fill: COLORS[i % COLORS.length],
  }));

  // Revenue breakdown from API
  const revenueBreakdown = revenueStats?.byCategory || revenueStats?.breakdown;
  const revCategoryData = revenueBreakdown
    ? Object.entries(revenueBreakdown).map(([key, val]: [string, any], i) => ({
        name: key,
        value: typeof val === 'number' ? val : val?.total || val?.amount || 0,
        fill: COLORS[i % COLORS.length],
      }))
    : [];

  // Application trend data
  const appTrendData = appStats?.monthly || appStats?.trend || appStats?.byMonth;
  const trendChartData = Array.isArray(appTrendData)
    ? appTrendData.map((item: any) => ({
        month: item.month || item.label || item.period || '',
        count: item.count || item.total || item.value || 0,
      }))
    : [];

  return (
    <div className="space-y-5 animate-in fade-in duration-300 relative z-0">

      {/* Header + Date Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E1DFDD]">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold text-[#323130] leading-tight flex items-center gap-2">
            <ChartPie size={26} className="text-[#0078D4]" weight="duotone" />
            الملخص التنفيذي والإحصائيات
          </h2>
          <p className="text-[12px] text-[#605E5C]">تحليلات النظام المباشرة من الخادم — بيانات حقيقية</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 bg-white border border-[#E1DFDD] rounded-[4px] px-3 py-1.5">
            <CalendarBlank size={16} className="text-[#605E5C]" />
            <input type="date" className="text-[12px] outline-none bg-transparent" value={dateRange.startDate} onChange={e => setDateRange(p => ({ ...p, startDate: e.target.value }))} />
            <span className="text-[11px] text-[#605E5C]">إلى</span>
            <input type="date" className="text-[12px] outline-none bg-transparent" value={dateRange.endDate} onChange={e => setDateRange(p => ({ ...p, endDate: e.target.value }))} />
          </div>
          <button onClick={applyFilter} className="px-3 py-1.5 bg-white border border-[#E1DFDD] rounded-[4px] text-[12px] font-bold text-[#323130] hover:bg-[#F3F2F1] flex items-center gap-1">
            <Funnel size={14} /> تصفية
          </button>
          <button onClick={loadData} className="px-4 py-1.5 bg-[#0078D4] border border-[#0078D4] rounded-[4px] text-[12px] font-bold text-white hover:bg-[#005A9E] flex items-center gap-1">
            <ArrowsClockwise size={14} weight="bold" /> تحديث
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard icon={<FileText size={18} />} label="إجمالي الطلبات" value={apps.total || 0} color="#0078D4" />
        <KpiCard icon={<TrendUp size={18} />} label="معدل القبول" value={`${apps.approvalRate || '0'}%`} color="#107C10" subtitle={`${apps.approved || 0} مقبول`} />
        <KpiCard icon={<Clock size={18} />} label="ملفات معلقة" value={apps.pending || 0} color="#FFB900" badge="يتطلب تدخل" badgeColor="#FFF4CE" />
        <KpiCard icon={<CurrencyDollar size={18} />} label={`الإيرادات (${rev.currency || 'DZD'})`} value={Number(rev.total || 0).toLocaleString()} color="#107C10" accent />
        <KpiCard icon={<Users size={18} />} label="المستخدمين" value={users.total || 0} color="#5C2D91"
          subtitle={`${platform.activeAdmins || 0} مشرف نشط`}
        />
      </div>

      {/* Platform Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MiniStat label="الوجهات" value={platform.totalDestinations || 0} icon={<MapPin size={16} className="text-[#D83B01]" />} />
        <MiniStat label="أنواع الخدمات" value={platform.totalServiceTypes || 0} icon={<Briefcase size={16} className="text-[#0078D4]" />} />
        <MiniStat label="المرفوضة" value={apps.rejected || 0} icon={<FileText size={16} className="text-[#A4262C]" />} />
        <MiniStat label="المشرفين النشطين" value={platform.activeAdmins || 0} icon={<Users size={16} className="text-[#5C2D91]" />} />
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Application Trend */}
        <div className="lg:col-span-2 bg-white border border-[#E1DFDD] rounded-[4px] p-5 shadow-sm flex flex-col h-[380px]">
          <div className="flex items-center justify-between mb-4 border-b border-[#E1DFDD] pb-3">
            <h3 className="text-[14px] font-bold text-[#323130]">تحليل حجم الطلبات عبر الزمن</h3>
            <span className="text-[10px] font-bold text-[#605E5C] bg-[#F3F2F1] px-2 py-1 rounded">{trendChartData.length} فترة</span>
          </div>
          <div className="flex-1 min-h-0" dir="ltr">
            {trendChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0078D4" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#0078D4" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E1DFDD" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#605E5C', fontWeight: 600 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#605E5C', fontWeight: 600 }} />
                  <RechartsTooltip
                    contentStyle={{ borderRadius: '4px', border: '1px solid #E1DFDD', backgroundColor: '#FFF', fontSize: '12px', fontWeight: 600 }}
                  />
                  <Area type="monotone" dataKey="count" name="الطلبات" stroke="#0078D4" strokeWidth={2} fill="url(#colorCount)" activeDot={{ r: 5, fill: '#0078D4', stroke: '#FFF', strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-[#A19F9D] text-[13px]">لا تتوفر بيانات زمنية بعد</div>
            )}
          </div>
        </div>

        {/* Application Status Pie */}
        <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-5 shadow-sm flex flex-col h-[380px]">
          <div className="flex items-center justify-between mb-4 border-b border-[#E1DFDD] pb-3">
            <h3 className="text-[14px] font-bold text-[#323130]">توزيع حالات الطلبات</h3>
          </div>
          <div className="flex-1 min-h-0" dir="ltr">
            {statusPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={55} outerRadius={95} paddingAngle={4} dataKey="value" nameKey="name">
                    {statusPieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-[#A19F9D] text-[13px]">لا توجد طلبات</div>
            )}
          </div>
          {/* Legend */}
          <div className="flex items-center justify-center gap-4 mt-2 pt-2 border-t border-[#EDEBE9]">
            {statusPieData.map(d => (
              <div key={d.name} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                <span className="text-[11px] font-bold text-[#605E5C]">{d.name} ({d.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top Services */}
        <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-5 shadow-sm flex flex-col h-[360px]">
          <div className="flex items-center justify-between mb-4 border-b border-[#E1DFDD] pb-3">
            <h3 className="text-[14px] font-bold text-[#323130] flex items-center gap-2">
              <Briefcase size={18} className="text-[#0078D4]" />
              أكثر الخدمات استخداماً
            </h3>
          </div>
          <div className="flex-1 min-h-0" dir="ltr">
            {svcBarData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={svcBarData} layout="vertical" margin={{ left: 10, right: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E1DFDD" />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#605E5C', fontWeight: 600 }} />
                  <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={100} tick={{ fontSize: 11, fill: '#605E5C', fontWeight: 600 }} />
                  <RechartsTooltip contentStyle={{ borderRadius: '4px', border: '1px solid #E1DFDD', fontSize: '12px', fontWeight: 600 }} />
                  <Bar dataKey="count" name="الاستخدام" barSize={18} radius={[0, 4, 4, 0]}>
                    {svcBarData.map((entry, index) => <Cell key={`bar-${index}`} fill={entry.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-[#A19F9D] text-[13px]">لا تتوفر بيانات خدمات</div>
            )}
          </div>
        </div>

        {/* Top Destinations */}
        <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-5 shadow-sm flex flex-col h-[360px]">
          <div className="flex items-center justify-between mb-4 border-b border-[#E1DFDD] pb-3">
            <h3 className="text-[14px] font-bold text-[#323130] flex items-center gap-2">
              <Globe size={18} className="text-[#D83B01]" />
              أكثر الوجهات شعبية
            </h3>
          </div>
          <div className="flex-1 min-h-0" dir="ltr">
            {destBarData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={destBarData} margin={{ left: 10, right: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E1DFDD" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#605E5C', fontWeight: 600 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#605E5C', fontWeight: 600 }} />
                  <RechartsTooltip contentStyle={{ borderRadius: '4px', border: '1px solid #E1DFDD', fontSize: '12px', fontWeight: 600 }} />
                  <Bar dataKey="count" name="الطلبات" barSize={32} radius={[4, 4, 0, 0]}>
                    {destBarData.map((entry, index) => <Cell key={`bar-${index}`} fill={entry.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-[#A19F9D] text-[13px]">لا تتوفر بيانات وجهات</div>
            )}
          </div>
        </div>
      </div>

      {/* Revenue Breakdown */}
      {revCategoryData.length > 0 && (
        <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4 border-b border-[#E1DFDD] pb-3">
            <h3 className="text-[14px] font-bold text-[#323130] flex items-center gap-2">
              <Receipt size={18} className="text-[#107C10]" />
              تفصيل الإيرادات حسب الفئة
            </h3>
          </div>
          <div className="h-[280px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revCategoryData} margin={{ left: 10, right: 30 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E1DFDD" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#605E5C', fontWeight: 600 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#605E5C', fontWeight: 600 }} />
                <RechartsTooltip contentStyle={{ borderRadius: '4px', border: '1px solid #E1DFDD', fontSize: '12px', fontWeight: 600 }} />
                <Bar dataKey="value" name="المبلغ" barSize={36} radius={[4, 4, 0, 0]}>
                  {revCategoryData.map((entry, index) => <Cell key={`rev-${index}`} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* User Demographics */}
      {userStats && (
        <div className="bg-white border border-[#E1DFDD] rounded-[4px] p-5 shadow-sm">
          <h3 className="text-[14px] font-bold text-[#323130] mb-4 flex items-center gap-2 border-b border-[#E1DFDD] pb-3">
            <Users size={18} className="text-[#5C2D91]" />
            تحليلات المستخدمين
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MiniStat label="إجمالي المستخدمين" value={userStats.total || userStats.totalUsers || 0} icon={<Users size={16} className="text-[#0078D4]" />} />
            <MiniStat label="مستخدمين جدد" value={userStats.newUsers || userStats.recent || 0} icon={<ArrowUpRight size={16} className="text-[#107C10]" />} />
            <MiniStat label="المسجلين اليوم" value={userStats.today || 0} icon={<CalendarBlank size={16} className="text-[#FFB900]" />} />
            <MiniStat label="المتصلين حالياً" value={userStats.active || userStats.online || 0} icon={<Globe size={16} className="text-[#00B7C3]" />} />
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── Subcomponents ─── */

const KpiCard = ({ icon, label, value, color, subtitle, badge, badgeColor, accent }: {
  icon: React.ReactNode; label: string; value: string | number; color: string;
  subtitle?: string; badge?: string; badgeColor?: string; accent?: boolean;
}) => (
  <div className={`bg-white border border-[#E1DFDD] rounded-[4px] p-4 flex flex-col justify-between h-[110px] shadow-sm ${accent ? 'border-t-[3px]' : ''}`} style={accent ? { borderTopColor: color } : {}}>
    <div className="flex items-center gap-2 text-[#605E5C]">
      <span style={{ color }}>{icon}</span>
      <span className="text-[11px] font-bold">{label}</span>
    </div>
    <div className="flex items-end justify-between">
      <span className="text-[26px] font-bold text-[#323130] leading-none">{value}</span>
      {subtitle && <span className="text-[10px] font-bold text-[#605E5C]">{subtitle}</span>}
      {badge && <span className="text-[10px] font-bold px-2 py-0.5 rounded-[2px]" style={{ backgroundColor: badgeColor || '#F3F2F1', color: '#797775' }}>{badge}</span>}
    </div>
  </div>
);

const MiniStat = ({ label, value, icon }: { label: string; value: string | number; icon: React.ReactNode }) => (
  <div className="bg-[#F8F8F8] border border-[#E1DFDD] rounded-[4px] p-3 flex items-center gap-3">
    <div className="w-8 h-8 bg-white rounded-[4px] border border-[#EDEBE9] flex items-center justify-center shadow-sm shrink-0">
      {icon}
    </div>
    <div>
      <p className="text-[16px] font-bold text-[#323130] leading-none">{value}</p>
      <p className="text-[10px] font-bold text-[#605E5C] mt-1">{label}</p>
    </div>
  </div>
);

export default DashboardPage;

import React, { useEffect, useState, useMemo } from 'react';
import {
  Clock, Funnel, MagnifyingGlass, Trash, 
  ArrowsClockwise, ListNumbers, IdentificationBadge,
  User, Database, Calendar, CaretLeft, CaretRight,
  Pulse, Info, Globe, MapPin
} from '@phosphor-icons/react';
import { api } from '@/lib/api';
import { showClayToast } from '@/components/clay/ClayToast';
import { isSuperAdmin } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { ChartCard } from '@/components/clay/ChartCard';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface AuditLog {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  actorId: string;
  actorRole: string;
  actorEmail?: string;
  metadata?: any;
  ip?: string;
  userAgent?: string;
  createdAt: string;
}

interface AuditStats {
  totalLogs: number;
  byAction: { action: string; count: number }[];
  byEntity: { entity: string; count: number }[];
  byRole: { role: string; count: number }[];
  last24h: number;
}

const AuditLogsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState<AuditStats | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [filters, setFilters] = useState({
    action: '',
    entity: '',
    actorRole: '',
    search: '',
    startDate: '',
    endDate: '',
  });

  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const superAdmin = isSuperAdmin();

  useEffect(() => {
    fetchLogs();
  }, [page, filters]);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await api.auditLogs.getAll({
        page,
        limit,
        ...filters
      });
      setLogs(res.data || []);
      setTotalCount(res.total || 0);
    } catch (err: any) {
      showClayToast('error', 'فشل في تحميل سجلات التدقيق');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await api.auditLogs.getStats();
      setStats(res.data);
    } catch (err) {
      console.error('Failed to fetch stats', err);
    }
  };

  const handlePurge = async () => {
    if (!window.confirm('هل أنت متأكد من رغبتك في حذف السجلات القديمة (أكثر من 90 يوماً)؟')) return;
    try {
      await api.auditLogs.purge(90);
      showClayToast('success', 'تم تنظيف السجلات القديمة بنجاح');
      fetchLogs();
      fetchStats();
    } catch (err: any) {
      showClayToast('error', 'فشل في تنظيف السجلات');
    }
  };

  const COLORS = ['#0078D4', '#107C10', '#D83B01', '#8E24AA', '#00B7C3', '#FFB900'];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E1DFDD]">
        <div className="space-y-1">
          <h2 className="text-[24px] font-bold text-[#323130] leading-tight flex items-center gap-2">
            <Clock size={28} className="text-[#0078D4]" weight="duotone" />
            سجلات النشاط والتدقيق
          </h2>
          <p className="text-[13px] text-[#605E5C]">مراقبة كافة تحركات المشرفين والعمليات الحساسة في النظام</p>
        </div>
        <div className="flex gap-2">
          {superAdmin && (
            <button 
              onClick={handlePurge}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-[#F3F2F1] text-[#A4262C] rounded-[4px] text-[13px] font-bold hover:bg-[#FFF4CE] transition-all shadow-sm"
            >
              <Trash size={18} weight="bold" />
              تنظيف السجلات القديمة
            </button>
          )}
          <button 
            onClick={() => { fetchLogs(); fetchStats(); }}
            className="flex items-center gap-2 px-4 py-2 bg-[#0078D4] text-white rounded-[4px] text-[13px] font-bold hover:bg-[#005A9E] transition-all shadow-sm"
          >
            <ArrowsClockwise size={18} weight="bold" />
            تحديث البيانات
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E1DFDD] rounded-[8px] p-4 shadow-sm flex flex-col justify-between h-[120px] relative overflow-hidden group">
          <div className="absolute -right-2 -bottom-2 opacity-10 group-hover:scale-110 transition-transform">
            <Pulse size={80} weight="fill" />
          </div>
          <div className="flex items-center gap-2 text-[#605E5C] relative z-10">
            <ListNumbers size={20} weight="duotone" className="text-[#0078D4]" />
            <span className="text-[13px] font-bold">إجمالي العمليات</span>
          </div>
          <div className="relative z-10">
            <span className="text-[32px] font-bold text-[#323130]">{stats?.totalLogs || 0}</span>
            <p className="text-[11px] text-[#107C10] font-bold mt-1">سجل تراكمي منذ البداية</p>
          </div>
        </div>

        <div className="bg-white border border-[#E1DFDD] rounded-[8px] p-4 shadow-sm flex flex-col justify-between h-[120px] relative overflow-hidden group">
          <div className="absolute -right-2 -bottom-2 opacity-10 group-hover:scale-110 transition-transform">
            <Clock size={80} weight="fill" />
          </div>
          <div className="flex items-center gap-2 text-[#605E5C] relative z-10">
            <Pulse size={20} weight="duotone" className="text-[#107C10]" />
            <span className="text-[13px] font-bold">نشاط آخر 24 ساعة</span>
          </div>
          <div className="relative z-10">
            <span className="text-[32px] font-bold text-[#323130]">{stats?.last24h || 0}</span>
            <p className="text-[11px] text-[#605E5C] font-bold mt-1">عمليات تم تنفيذها مؤخراً</p>
          </div>
        </div>

        <div className="bg-white border border-[#E1DFDD] rounded-[8px] p-4 shadow-sm flex flex-col justify-between h-[120px] relative overflow-hidden group border-r-4 border-r-[#0078D4]">
          <div className="absolute -right-2 -bottom-2 opacity-10 group-hover:scale-110 transition-transform">
            <User size={80} weight="fill" />
          </div>
          <div className="flex items-center gap-2 text-[#605E5C] relative z-10">
            <IdentificationBadge size={20} weight="duotone" className="text-[#0078D4]" />
            <span className="text-[13px] font-bold">المشرفين النشطين</span>
          </div>
          <div className="relative z-10">
            <span className="text-[32px] font-bold text-[#323130]">{stats?.byRole?.reduce((acc, curr) => acc + curr.count, 0) || 0}</span>
            <p className="text-[11px] text-[#605E5C] font-bold mt-1">مسؤولين قاموا بعمليات</p>
          </div>
        </div>

        <div className="bg-white border border-[#E1DFDD] rounded-[8px] p-4 shadow-sm flex flex-col justify-between h-[120px] relative overflow-hidden group border-r-4 border-r-[#D83B01]">
          <div className="absolute -right-2 -bottom-2 opacity-10 group-hover:scale-110 transition-transform">
            <Database size={80} weight="fill" />
          </div>
          <div className="flex items-center gap-2 text-[#605E5C] relative z-10">
            <Database size={20} weight="duotone" className="text-[#D83B01]" />
            <span className="text-[13px] font-bold">الكيانات المتأثرة</span>
          </div>
          <div className="relative z-10">
            <span className="text-[32px] font-bold text-[#323130]">{stats?.byEntity?.length || 0}</span>
            <p className="text-[11px] text-[#605E5C] font-bold mt-1">أنواع بيانات مختلفة</p>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="توزيع العمليات حسب النوع" subtitle="أكثر الإجراءات تكراراً في النظام">
          <div className="h-[280px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.byAction || []} layout="vertical" margin={{ left: 10, right: 30 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E1DFDD" />
                <XAxis type="number" hide />
                <YAxis dataKey="action" type="category" width={120} tick={{ fontSize: 11, fontWeight: 600 }} />
                <RechartsTooltip />
                <Bar dataKey="count" fill="#0078D4" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="الكيانات الأكثر تأثراً" subtitle="توزيع العمليات على أقسام النظام">
          <div className="h-[280px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats?.byEntity || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="count"
                  nameKey="entity"
                >
                  {(stats?.byEntity || []).map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Filters & Search */}
      <div className="bg-[#F8F8F8] border border-[#E1DFDD] rounded-[8px] p-4 flex flex-wrap items-center gap-4 shadow-sm">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <MagnifyingGlass className="absolute right-3 top-1/2 -translate-y-1/2 text-[#605E5C]" size={18} />
            <input 
              type="text" 
              placeholder="البحث في العمليات، الكيانات أو المشرفين..."
              className="w-full h-[40px] pr-10 pl-4 bg-white border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4] focus:ring-1 focus:ring-[#0078D4] transition-all"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Funnel className="absolute right-3 top-1/2 -translate-y-1/2 text-[#605E5C]" size={16} />
            <select 
              className="h-[40px] pr-9 pl-4 bg-white border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4] appearance-none min-w-[140px]"
              value={filters.actorRole}
              onChange={(e) => setFilters({ ...filters, actorRole: e.target.value })}
            >
              <option value="">كل الرتب</option>
              <option value="super_admin">مدير نظام</option>
              <option value="admin">مشرف</option>
              <option value="user">مستخدم</option>
            </select>
          </div>

          <div className="relative">
            <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 text-[#605E5C]" size={16} />
            <input 
              type="date"
              className="h-[40px] pr-9 pl-4 bg-white border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4]"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
            />
          </div>
          
          <span className="text-[#605E5C] text-[13px]">إلى</span>

          <div className="relative">
            <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 text-[#605E5C]" size={16} />
            <input 
              type="date"
              className="h-[40px] pr-9 pl-4 bg-white border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4]"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-[#E1DFDD] rounded-[8px] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-[#F8F8F8] border-b border-[#E1DFDD]">
                <th className="px-4 py-3 text-[12px] font-bold text-[#323130] uppercase tracking-wider">التوقيت</th>
                <th className="px-4 py-3 text-[12px] font-bold text-[#323130] uppercase tracking-wider">المشرف</th>
                <th className="px-4 py-3 text-[12px] font-bold text-[#323130] uppercase tracking-wider">الرتبة</th>
                <th className="px-4 py-3 text-[12px] font-bold text-[#323130] uppercase tracking-wider">الإجراء</th>
                <th className="px-4 py-3 text-[12px] font-bold text-[#323130] uppercase tracking-wider">الكيان</th>
                <th className="px-4 py-3 text-[12px] font-bold text-[#323130] uppercase tracking-wider">المعرف</th>
                <th className="px-4 py-3 text-[12px] font-bold text-[#323130] uppercase tracking-wider">التفاصيل</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i} className="animate-pulse border-b border-[#EDEBE9]">
                    <td colSpan={7} className="px-4 py-4">
                      <div className="h-4 bg-[#F3F2F1] rounded w-full"></div>
                    </td>
                  </tr>
                ))
              ) : logs.length > 0 ? (
                logs.map((log) => (
                  <tr key={log.id} className="border-b border-[#EDEBE9] hover:bg-[#F3F2F1] transition-colors group">
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="text-[13px] font-bold text-[#323130]">{format(new Date(log.createdAt), 'yyyy-MM-dd', { locale: ar })}</span>
                        <span className="text-[11px] text-[#605E5C] font-mono">{format(new Date(log.createdAt), 'HH:mm:ss')}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#EDEBE9] flex items-center justify-center text-[12px] font-bold text-[#0078D4]">
                          {(log.actorEmail || log.metadata?.userEmail || 'A')[0].toUpperCase()}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[13px] font-bold text-[#323130]">{log.actorEmail || log.metadata?.userEmail || 'غير معروف'}</span>
                          <span className="text-[10px] text-[#605E5C] font-mono">{log.actorId?.substring(0, 8) || '...'}...</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        "px-2 py-0.5 rounded-[2px] text-[10px] font-bold",
                        log.actorRole === 'super_admin' ? "bg-[#FFF4CE] text-[#797775]" : "bg-[#EDEBE9] text-[#605E5C]"
                      )}>
                        {log.actorRole === 'super_admin' ? 'مدير نظام' : log.actorRole === 'admin' ? 'مشرف' : 'مستخدم'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        "text-[12px] font-bold",
                        log.action.includes('DELETE') || log.action.includes('REJECTED') ? "text-[#A4262C]" :
                        log.action.includes('CREATE') || log.action.includes('APPROVED') ? "text-[#107C10]" :
                        "text-[#0078D4]"
                      )}>
                        {log.action.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[13px] font-bold text-[#323130]">{log.entity}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#605E5C]">{log.entityId}</td>
                    <td className="px-4 py-3 text-left">
                      <button 
                        onClick={() => setSelectedLog(log)}
                        className="p-1.5 hover:bg-white rounded-full transition-colors text-[#605E5C] hover:text-[#0078D4]"
                        title="عرض التفاصيل التقنية"
                      >
                        <Info size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-[#605E5C] text-[14px]">
                    لا توجد سجلات مطابقة للبحث
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-[#E1DFDD] bg-[#F8F8F8] flex items-center justify-between">
          <span className="text-[12px] text-[#605E5C] font-bold">
            عرض {logs.length} من أصل {totalCount} سجل
          </span>
          <div className="flex items-center gap-2">
            <button 
              disabled={page === 1 || loading}
              onClick={() => setPage(p => p - 1)}
              className="p-1 border border-[#EDEBE9] rounded bg-white text-[#605E5C] disabled:opacity-50 hover:bg-[#F3F2F1] transition-colors"
            >
              <CaretRight size={16} weight="bold" />
            </button>
            <span className="text-[13px] font-bold px-2">{page}</span>
            <button 
              disabled={page * limit >= totalCount || loading}
              onClick={() => setPage(p => p + 1)}
              className="p-1 border border-[#EDEBE9] rounded bg-white text-[#605E5C] disabled:opacity-50 hover:bg-[#F3F2F1] transition-colors"
            >
              <CaretLeft size={16} weight="bold" />
            </button>
          </div>
        </div>
      </div>

      {/* Log Details Dialog */}
      <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="max-w-2xl bg-white border-none shadow-2xl rounded-[12px] p-0 overflow-hidden">
          <DialogHeader className="p-6 bg-[#F8F8F8] border-b border-[#E1DFDD]">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#0078D4]/10 rounded-full text-[#0078D4]">
                <Pulse size={24} weight="duotone" />
              </div>
              <div>
                <DialogTitle className="text-[18px] font-bold text-[#323130]">تفاصيل العملية التدقيقية</DialogTitle>
                <DialogDescription className="text-[12px] text-[#605E5C]">
                  سجل رقم: {selectedLog?.id}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="p-6 space-y-6">
            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="bg-[#F3F2F1] p-3 rounded-[4px] border border-[#EDEBE9]">
                <div className="flex items-center gap-2 text-[#605E5C] mb-1">
                  <User size={14} />
                  <span className="text-[11px] font-bold">المشرف</span>
                </div>
                <p className="text-[13px] font-bold text-[#323130] truncate">{selectedLog?.actorEmail}</p>
              </div>
              <div className="bg-[#F3F2F1] p-3 rounded-[4px] border border-[#EDEBE9]">
                <div className="flex items-center gap-2 text-[#605E5C] mb-1">
                  <Calendar size={14} />
                  <span className="text-[11px] font-bold">التوقيت</span>
                </div>
                <p className="text-[13px] font-bold text-[#323130]">
                  {selectedLog?.createdAt ? format(new Date(selectedLog.createdAt), 'yyyy/MM/dd HH:mm', { locale: ar }) : '-'}
                </p>
              </div>
              <div className="bg-[#F3F2F1] p-3 rounded-[4px] border border-[#EDEBE9] col-span-2 md:col-span-1">
                <div className="flex items-center gap-2 text-[#605E5C] mb-1">
                  <MapPin size={14} />
                  <span className="text-[11px] font-bold">عنوان IP</span>
                </div>
                <p className="text-[13px] font-mono font-bold text-[#323130]">{selectedLog?.ip || 'غير متوفر'}</p>
              </div>
            </div>

            {/* Context Info */}
            <div className="space-y-3">
              <h4 className="text-[12px] font-bold text-[#A19F9D] uppercase tracking-wider">سياق العملية</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-[#EDEBE9] rounded text-[#605E5C]">
                    <Database size={16} />
                  </div>
                  <div>
                    <p className="text-[11px] text-[#605E5C] font-bold">الكيان المتأثر</p>
                    <p className="text-[14px] font-bold text-[#323130]">{selectedLog?.entity}</p>
                    <p className="text-[10px] font-mono text-[#0078D4]">{selectedLog?.entityId}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-[#EDEBE9] rounded text-[#605E5C]">
                    <Globe size={16} />
                  </div>
                  <div>
                    <p className="text-[11px] text-[#605E5C] font-bold">المتصفح / النظام</p>
                    <p className="text-[12px] text-[#323130] line-clamp-2" title={selectedLog?.userAgent}>
                      {selectedLog?.userAgent || 'غير متوفر'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Payload Data */}
            <div className="space-y-3">
              <h4 className="text-[12px] font-bold text-[#A19F9D] uppercase tracking-wider flex items-center justify-between">
                <span>بيانات العملية (JSON)</span>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(JSON.stringify(selectedLog?.metadata, null, 2));
                    showClayToast('success', 'تم نسخ البيانات');
                  }}
                  className="text-[10px] text-[#0078D4] hover:underline"
                >
                  نسخ البيانات
                </button>
              </h4>
              <div className="bg-[#252423] rounded-[6px] p-4 overflow-auto max-h-[250px] dir-ltr">
                <pre className="text-[12px] text-[#D1D1D1] font-mono leading-relaxed">
                  {JSON.stringify(selectedLog?.metadata, null, 2)}
                </pre>
              </div>
            </div>
          </div>

          <div className="p-4 bg-[#F8F8F8] border-t border-[#E1DFDD] flex justify-end">
            <button 
              onClick={() => setSelectedLog(null)}
              className="px-6 py-2 bg-white border border-[#EDEBE9] rounded-[4px] text-[13px] font-bold text-[#323130] hover:bg-[#F3F2F1] transition-colors"
            >
              إغلاق النافذة
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AuditLogsPage;

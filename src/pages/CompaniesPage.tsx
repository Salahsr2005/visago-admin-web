import React, { useEffect, useState, useMemo } from 'react';
import {
  Buildings, Plus, MagnifyingGlass, Trash, Pencil,
  ChartLineUp, Users, CheckCircle, XCircle,
  Funnel, ArrowsClockwise, DotsThreeOutlineVertical,
  MapPin, IdentificationBadge, ShieldCheck,
  CaretLeft, CaretRight
} from '@phosphor-icons/react';
import { api } from '@/lib/api';
import { showClayToast } from '@/components/clay/ClayToast';
import { cn } from '@/lib/utils';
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
  DialogFooter,
} from "@/components/ui/dialog";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";

interface Company {
  id: string;
  name: string;
  taxId: string;
  address: string;
  isActive: boolean;
  createdAt: string;
  _count?: {
    departments: number;
    admins: number;
  };
}

const CompaniesPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [search, setSearch] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState<string>('all');

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    taxId: '',
    address: '',
    isActive: true
  });

  useEffect(() => {
    fetchCompanies();
  }, [page, search, isActiveFilter]);

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const params: any = { page, limit };
      if (search) params.search = search;
      if (isActiveFilter !== 'all') params.isActive = isActiveFilter === 'active';
      
      const res = await api.companies.getAll(params);
      // Backend might return { data: [], pagination: {} } or just []
      const data = res.data || (Array.isArray(res) ? res : []);
      const total = res.pagination?.total || data.length;
      
      setCompanies(data);
      setTotalCount(total);
    } catch (err: any) {
      showClayToast('error', 'فشل في تحميل قائمة الشركات');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCompany) {
        await api.companies.update(editingCompany.id, formData);
        showClayToast('success', 'تم تحديث بيانات الشركة بنجاح');
      } else {
        await api.companies.create(formData);
        showClayToast('success', 'تم إنشاء الشركة الجديدة بنجاح');
      }
      setIsDialogOpen(false);
      fetchCompanies();
    } catch (err: any) {
      showClayToast('error', err.message || 'فشل في حفظ البيانات');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من رغبتك في حذف هذه الشركة؟')) return;
    try {
      await api.companies.delete(id);
      showClayToast('success', 'تم حذف الشركة بنجاح');
      fetchCompanies();
    } catch (err: any) {
      showClayToast('error', 'فشل في حذف الشركة');
    }
  };

  const openEditDialog = (company: Company) => {
    setEditingCompany(company);
    setFormData({
      name: company.name,
      taxId: company.taxId,
      address: company.address,
      isActive: company.isActive
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingCompany(null);
    setFormData({
      name: '',
      taxId: '',
      address: '',
      isActive: true
    });
    setIsDialogOpen(true);
  };

  const statsData = useMemo(() => {
    const active = companies.filter(c => c.isActive).length;
    return [
      { name: 'نشطة', value: active, fill: '#107C10' },
      { name: 'غير نشطة', value: companies.length - active, fill: '#A4262C' }
    ];
  }, [companies]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E1DFDD]">
        <div className="space-y-1">
          <h2 className="text-[24px] font-bold text-[#323130] leading-tight flex items-center gap-2">
            <Buildings size={28} className="text-[#0078D4]" weight="duotone" />
            إدارة المنشآت والشركات
          </h2>
          <p className="text-[13px] text-[#605E5C]">التحكم في كيانات المنظومة، الفروع، والمكاتب المركزية</p>
        </div>
        <button 
          onClick={openCreateDialog}
          className="flex items-center gap-2 px-4 py-2 bg-[#0078D4] text-white rounded-[4px] text-[13px] font-bold hover:bg-[#005A9E] transition-all shadow-md"
        >
          <Plus size={18} weight="bold" />
          إضافة شركة جديدة
        </button>
      </div>

      {/* KPI & Visualization Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 grid grid-cols-1 gap-4">
          <div className="bg-white border border-[#E1DFDD] rounded-[8px] p-5 shadow-sm relative overflow-hidden group">
            <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform">
              <Buildings size={120} weight="fill" />
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-[#0078D4]/10 rounded-lg text-[#0078D4]">
                <ChartLineUp size={24} weight="duotone" />
              </div>
              <span className="text-[14px] font-bold text-[#323130]">إحصائيات المنشآت</span>
            </div>
            <div className="space-y-4 relative z-10">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[11px] text-[#605E5C] font-bold uppercase">إجمالي الشركات</p>
                  <p className="text-[32px] font-black text-[#323130]">{totalCount}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-[#107C10] font-bold">نشطة: {companies.filter(c => c.isActive).length}</p>
                  <p className="text-[11px] text-[#A4262C] font-bold">متوقفة: {companies.filter(c => !c.isActive).length}</p>
                </div>
              </div>
              <div className="w-full h-2 bg-[#EDEBE9] rounded-full overflow-hidden">
                <div 
                  className="h-full bg-[#0078D4]" 
                  style={{ width: `${(companies.filter(c => c.isActive).length / (companies.length || 1)) * 100}%` }} 
                />
              </div>
            </div>
          </div>
        </div>

        <ChartCard title="توزيع الحالة التشغيلية" subtitle="مقارنة بين الشركات النشطة والمعلقة" className="lg:col-span-2">
          <div className="h-[180px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statsData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {statsData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <RechartsTooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Filters */}
      <div className="bg-[#F8F8F8] border border-[#E1DFDD] rounded-[8px] p-4 flex flex-wrap items-center gap-4 shadow-sm">
        <div className="flex-1 min-w-[300px]">
          <div className="relative">
            <MagnifyingGlass className="absolute right-3 top-1/2 -translate-y-1/2 text-[#605E5C]" size={18} />
            <input 
              type="text" 
              placeholder="البحث باسم الشركة أو الرقم الضريبي..."
              className="w-full h-[42px] pr-10 pl-4 bg-white border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4] focus:ring-1 focus:ring-[#0078D4] transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Funnel size={18} className="text-[#605E5C]" />
          <select 
            className="h-[42px] px-4 bg-white border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4] min-w-[150px]"
            value={isActiveFilter}
            onChange={(e) => setIsActiveFilter(e.target.value)}
          >
            <option value="all">جميع الحالات</option>
            <option value="active">نشطة فقط</option>
            <option value="inactive">غير نشطة</option>
          </select>
          <button 
            onClick={fetchCompanies}
            className="p-2.5 bg-white border border-[#EDEBE9] rounded-[4px] hover:bg-[#F3F2F1] text-[#605E5C]"
          >
            <ArrowsClockwise size={18} />
          </button>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-[#E1DFDD] rounded-[8px] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-[#F8F8F8] border-b border-[#E1DFDD]">
                <th className="px-6 py-4 text-[12px] font-bold text-[#323130] uppercase tracking-wider">الشركة والفرع</th>
                <th className="px-6 py-4 text-[12px] font-bold text-[#323130] uppercase tracking-wider">الرقم الضريبي (Tax ID)</th>
                <th className="px-6 py-4 text-[12px] font-bold text-[#323130] uppercase tracking-wider">الموقع الجغرافي</th>
                <th className="px-6 py-4 text-[12px] font-bold text-[#323130] uppercase tracking-wider">الحالة</th>
                <th className="px-6 py-4 text-[12px] font-bold text-[#323130] uppercase tracking-wider">إحصائيات</th>
                <th className="px-6 py-4 text-[12px] font-bold text-[#323130] uppercase tracking-wider w-[80px]"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse border-b border-[#EDEBE9]">
                    <td colSpan={6} className="px-6 py-5"><div className="h-4 bg-[#F3F2F1] rounded w-full"></div></td>
                  </tr>
                ))
              ) : companies.length > 0 ? (
                companies.map((company) => (
                  <tr key={company.id} className="border-b border-[#EDEBE9] hover:bg-[#F3F2F1]/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-[#F3F2F1] flex items-center justify-center text-[#0078D4]">
                          <Buildings size={20} weight="duotone" />
                        </div>
                        <div>
                          <p className="text-[14px] font-bold text-[#323130]">{company.name}</p>
                          <p className="text-[11px] text-[#605E5C] font-mono">ID: {company.id.substring(0, 8)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-[13px] text-[#323130]">{company.taxId}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-[12px] text-[#605E5C]">
                        <MapPin size={14} className="text-[#A4262C]" />
                        {company.address}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold",
                        company.isActive 
                          ? "bg-[#DFF6DD] text-[#107C10]" 
                          : "bg-[#FDE7E9] text-[#A4262C]"
                      )}>
                        {company.isActive ? <CheckCircle size={12} weight="fill" /> : <XCircle size={12} weight="fill" />}
                        {company.isActive ? 'نشطة' : 'متوقفة'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-4">
                        <div className="text-center">
                          <p className="text-[10px] text-[#A19F9D] font-bold">الأقسام</p>
                          <p className="text-[13px] font-bold text-[#323130]">{company._count?.departments || 0}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-[10px] text-[#A19F9D] font-bold">المشرفين</p>
                          <p className="text-[13px] font-bold text-[#323130]">{company._count?.admins || 0}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <DropdownMenu>
                        <DropdownMenuTrigger className="p-2 hover:bg-[#EDEBE9] rounded-full transition-colors outline-none">
                          <DotsThreeOutlineVertical size={18} weight="fill" className="text-[#605E5C]" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-[180px] bg-white border border-[#E1DFDD] shadow-xl p-1 rounded-lg">
                          <DropdownMenuItem 
                            onClick={() => openEditDialog(company)}
                            className="flex items-center gap-2 px-3 py-2 text-[13px] font-bold text-[#323130] hover:bg-[#F3F2F1] cursor-pointer rounded-md transition-colors"
                          >
                            <Pencil size={16} className="text-[#0078D4]" /> تعديل البيانات
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => handleDelete(company.id)}
                            className="flex items-center gap-2 px-3 py-2 text-[13px] font-bold text-[#A4262C] hover:bg-[#FDE7E9] cursor-pointer rounded-md transition-colors"
                          >
                            <Trash size={16} /> حذف المنشأة
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-[#605E5C] text-[14px]">
                    لا توجد شركات مسجلة حالياً
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 border-t border-[#E1DFDD] bg-[#F8F8F8] flex items-center justify-between">
          <p className="text-[12px] text-[#605E5C] font-bold">عرض {companies.length} من {totalCount} منشأة</p>
          <div className="flex items-center gap-2">
            <button 
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className="p-1.5 border border-[#EDEBE9] rounded bg-white disabled:opacity-50 hover:bg-[#F3F2F1]"
            >
              <CaretRight size={16} weight="bold" />
            </button>
            <span className="text-[13px] font-bold px-3">{page}</span>
            <button 
              disabled={page * limit >= totalCount}
              onClick={() => setPage(p => p + 1)}
              className="p-1.5 border border-[#EDEBE9] rounded bg-white disabled:opacity-50 hover:bg-[#F3F2F1]"
            >
              <CaretLeft size={16} weight="bold" />
            </button>
          </div>
        </div>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg bg-white p-0 overflow-hidden border-none shadow-2xl rounded-xl">
          <DialogHeader className="p-6 bg-[#F8F8F8] border-b border-[#E1DFDD]">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#0078D4]/10 rounded-lg text-[#0078D4]">
                <Buildings size={24} weight="duotone" />
              </div>
              <DialogTitle className="text-[18px] font-bold text-[#323130]">
                {editingCompany ? 'تعديل بيانات المنشأة' : 'إضافة منشأة جديدة'}
              </DialogTitle>
            </div>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[12px] font-bold text-[#605E5C]">اسم الشركة / الفرع</label>
              <div className="relative">
                <Buildings className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A19F9D]" size={16} />
                <input 
                  required
                  type="text"
                  placeholder="مثال: فيزاغو الجزائر العاصمة"
                  className="w-full h-[40px] pr-10 pl-4 border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4]"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-bold text-[#605E5C]">الرقم الضريبي (Tax ID)</label>
              <div className="relative">
                <IdentificationBadge className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A19F9D]" size={16} />
                <input 
                  required
                  type="text"
                  placeholder="TAX-XXXXXXX"
                  className="w-full h-[40px] pr-10 pl-4 border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4] font-mono"
                  value={formData.taxId}
                  onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-bold text-[#605E5C]">العنوان الكامل</label>
              <div className="relative">
                <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A19F9D]" size={16} />
                <input 
                  required
                  type="text"
                  placeholder="الشارع، الولاية، الرمز البريدي"
                  className="w-full h-[40px] pr-10 pl-4 border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4]"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 bg-[#F3F2F1] rounded-[4px]">
              <ShieldCheck size={20} className="text-[#107C10]" />
              <div className="flex-1">
                <p className="text-[12px] font-bold text-[#323130]">الحالة التشغيلية</p>
                <p className="text-[11px] text-[#605E5C]">تحديد ما إذا كانت الشركة نشطة حالياً</p>
              </div>
              <input 
                type="checkbox"
                className="w-5 h-5 accent-[#0078D4]"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              />
            </div>

            <DialogFooter className="pt-6 border-t border-[#E1DFDD] gap-2">
              <button 
                type="button"
                onClick={() => setIsDialogOpen(false)}
                className="px-6 py-2 border border-[#EDEBE9] rounded-[4px] text-[13px] font-bold text-[#323130] hover:bg-[#F3F2F1]"
              >
                إلغاء
              </button>
              <button 
                type="submit"
                className="px-8 py-2 bg-[#0078D4] text-white rounded-[4px] text-[13px] font-bold hover:bg-[#005A9E] shadow-lg shadow-[#0078D4]/20"
              >
                {editingCompany ? 'حفظ التعديلات' : 'إنشاء المنشأة'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default CompaniesPage;

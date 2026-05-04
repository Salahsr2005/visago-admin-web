import React, { useEffect, useState, useMemo } from 'react';
import {
  ProjectorScreen, Plus, MagnifyingGlass, Trash, Pencil,
  ChartPie, Users, Buildings, UserCircle,
  Funnel, ArrowsClockwise, DotsThreeOutlineVertical,
  CaretLeft, CaretRight, Info, Presentation
} from '@phosphor-icons/react';
import { api } from '@/lib/api';
import { showClayToast } from '@/components/clay/ClayToast';
import { cn } from '@/lib/utils';
import { ChartCard } from '@/components/clay/ChartCard';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip as RechartsTooltip, ResponsiveContainer,
  Cell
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

interface Department {
  id: string;
  name: string;
  companyId: string;
  managerId: string;
  company?: {
    id: string;
    name: string;
  };
  manager?: {
    id: string;
    email: string;
    name?: string;
  };
  _count?: {
    admins: number;
    transactions: number;
  };
}

const DepartmentsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [managers, setManagers] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState<string>('all');

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    companyId: '',
    managerId: ''
  });

  useEffect(() => {
    fetchDepartments();
  }, [page, search, companyFilter]);

  useEffect(() => {
    fetchMetadata();
  }, []);

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const params: any = { page, limit };
      if (search) params.search = search;
      if (companyFilter !== 'all') params.companyId = companyFilter;
      
      const res = await api.departments.getAll(params);
      setDepartments(res.data || []);
      setTotalCount(res.pagination?.total || (res.data?.length || 0));
    } catch (err: any) {
      showClayToast('error', 'فشل في تحميل قائمة الأقسام');
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const [compRes, adminRes] = await Promise.all([
        api.companies.getAll({ limit: 100 }),
        api.get('/admins').catch(() => ({ data: [] })) // Fallback to empty if not exists
      ]);
      setCompanies(compRes.data || []);
      setManagers(adminRes.data || []);
    } catch (err) {
      console.error('Failed to fetch metadata', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.companyId) {
      showClayToast('error', 'يرجى اختيار الشركة');
      return;
    }
    try {
      if (editingDept) {
        await api.departments.update(editingDept.id, formData);
        showClayToast('success', 'تم تحديث القسم بنجاح');
      } else {
        await api.departments.create(formData);
        showClayToast('success', 'تم إنشاء القسم الجديد بنجاح');
      }
      setIsDialogOpen(false);
      fetchDepartments();
    } catch (err: any) {
      showClayToast('error', err.message || 'فشل في حفظ القسم');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا القسم؟')) return;
    try {
      await api.departments.delete(id);
      showClayToast('success', 'تم حذف القسم بنجاح');
      fetchDepartments();
    } catch (err: any) {
      showClayToast('error', err.message || 'فشل في حذف القسم');
    }
  };

  const openEditDialog = (dept: Department) => {
    setEditingDept(dept);
    setFormData({
      name: dept.name,
      companyId: dept.companyId,
      managerId: dept.managerId
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingDept(null);
    setFormData({
      name: '',
      companyId: companyFilter !== 'all' ? companyFilter : '',
      managerId: ''
    });
    setIsDialogOpen(true);
  };

  const chartData = useMemo(() => {
    return departments.slice(0, 5).map(d => ({
      name: d.name,
      count: d._count?.admins || 0
    }));
  }, [departments]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E1DFDD]">
        <div className="space-y-1">
          <h2 className="text-[24px] font-bold text-[#323130] leading-tight flex items-center gap-2">
            <ProjectorScreen size={28} className="text-[#0078D4]" weight="duotone" />
            إدارة الأقسام والوحدات
          </h2>
          <p className="text-[13px] text-[#605E5C]">تنظيم الهيكل الإداري وتعيين مدراء الأقسام</p>
        </div>
        <button 
          onClick={openCreateDialog}
          className="flex items-center gap-2 px-4 py-2 bg-[#0078D4] text-white rounded-[4px] text-[13px] font-bold hover:bg-[#005A9E] transition-all shadow-md"
        >
          <Plus size={18} weight="bold" />
          إضافة قسم جديد
        </button>
      </div>

      {/* Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ChartCard title="توزيع القوى العاملة" subtitle="عدد المشرفين لكل قسم (أعلى 5)" className="lg:col-span-2">
          <div className="h-[220px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E1DFDD" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 'bold' }} />
                <YAxis tick={{ fontSize: 11 }} />
                <RechartsTooltip />
                <Bar dataKey="count" fill="#0078D4" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <div className="bg-white border border-[#E1DFDD] rounded-[8px] p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <Info size={20} className="text-[#0078D4]" weight="duotone" />
            <h3 className="text-[14px] font-bold text-[#323130]">ملخص الأقسام</h3>
          </div>
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded bg-[#F3F2F1] flex items-center justify-center text-[#605E5C]">
                  <Presentation size={18} />
                </div>
                <span className="text-[13px] font-bold text-[#605E5C]">إجمالي الأقسام</span>
              </div>
              <span className="text-[20px] font-black text-[#323130]">{totalCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded bg-[#F3F2F1] flex items-center justify-center text-[#605E5C]">
                  <Users size={18} />
                </div>
                <span className="text-[13px] font-bold text-[#605E5C]">المشرفين النشطين</span>
              </div>
              <span className="text-[20px] font-black text-[#323130]">
                {departments.reduce((acc, curr) => acc + (curr._count?.admins || 0), 0)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#F8F8F8] border border-[#E1DFDD] rounded-[8px] p-4 flex flex-wrap items-center gap-4 shadow-sm">
        <div className="flex-1 min-w-[300px]">
          <div className="relative">
            <MagnifyingGlass className="absolute right-3 top-1/2 -translate-y-1/2 text-[#605E5C]" size={18} />
            <input 
              type="text" 
              placeholder="البحث باسم القسم..."
              className="w-full h-[42px] pr-10 pl-4 bg-white border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4] transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Buildings size={18} className="text-[#605E5C]" />
          <select 
            className="h-[42px] px-4 bg-white border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4] min-w-[180px]"
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
          >
            <option value="all">جميع الشركات</option>
            {companies.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button 
            onClick={fetchDepartments}
            className="p-2.5 bg-white border border-[#EDEBE9] rounded-[4px] hover:bg-[#F3F2F1] text-[#605E5C]"
          >
            <ArrowsClockwise size={18} />
          </button>
        </div>
      </div>

      {/* List */}
      <div className="bg-white border border-[#E1DFDD] rounded-[8px] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-[#F8F8F8] border-b border-[#E1DFDD]">
                <th className="px-6 py-4 text-[12px] font-bold text-[#323130] uppercase tracking-wider">اسم القسم</th>
                <th className="px-6 py-4 text-[12px] font-bold text-[#323130] uppercase tracking-wider">الشركة التابع لها</th>
                <th className="px-6 py-4 text-[12px] font-bold text-[#323130] uppercase tracking-wider">مدير القسم</th>
                <th className="px-6 py-4 text-[12px] font-bold text-[#323130] uppercase tracking-wider">الإحصائيات</th>
                <th className="px-6 py-4 text-[12px] font-bold text-[#323130] uppercase tracking-wider w-[80px]"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse border-b border-[#EDEBE9]">
                    <td colSpan={5} className="px-6 py-5"><div className="h-4 bg-[#F3F2F1] rounded w-full"></div></td>
                  </tr>
                ))
              ) : departments.length > 0 ? (
                departments.map((dept) => (
                  <tr key={dept.id} className="border-b border-[#EDEBE9] hover:bg-[#F3F2F1]/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded bg-[#EDEBE9] flex items-center justify-center text-[#0078D4]">
                          <ProjectorScreen size={18} weight="duotone" />
                        </div>
                        <span className="text-[14px] font-bold text-[#323130]">{dept.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Buildings size={14} className="text-[#605E5C]" />
                        <span className="text-[13px] text-[#323130]">{dept.company?.name || 'غير محدد'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <UserCircle size={14} className="text-[#0078D4]" />
                        <span className="text-[13px] font-bold text-[#323130]">{dept.manager?.name || dept.manager?.email || 'بدون مدير'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-4">
                        <div className="flex items-center gap-1.5">
                          <Users size={14} className="text-[#605E5C]" />
                          <span className="text-[12px] font-bold text-[#323130]">{dept._count?.admins || 0}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <ChartPie size={14} className="text-[#605E5C]" />
                          <span className="text-[12px] font-bold text-[#323130]">{dept._count?.transactions || 0}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger className="p-2 hover:bg-[#EDEBE9] rounded-full outline-none">
                          <DotsThreeOutlineVertical size={18} weight="fill" className="text-[#605E5C]" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-white border border-[#E1DFDD] shadow-lg rounded-md p-1">
                          <DropdownMenuItem 
                            onClick={() => openEditDialog(dept)}
                            className="flex items-center gap-2 px-3 py-2 text-[12px] font-bold text-[#323130] hover:bg-[#F3F2F1] cursor-pointer"
                          >
                            <Pencil size={14} className="text-[#0078D4]" /> تعديل
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => handleDelete(dept.id)}
                            className="flex items-center gap-2 px-3 py-2 text-[12px] font-bold text-[#A4262C] hover:bg-[#FDE7E9] cursor-pointer"
                          >
                            <Trash size={14} /> حذف
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-[#605E5C] text-[14px]">
                    لا توجد أقسام مسجلة حالياً
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 border-t border-[#E1DFDD] bg-[#F8F8F8] flex items-center justify-between">
          <p className="text-[12px] text-[#605E5C] font-bold">عرض {departments.length} من {totalCount} قسم</p>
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
        <DialogContent className="max-w-lg bg-white p-0 border-none rounded-xl overflow-hidden shadow-2xl">
          <DialogHeader className="p-6 bg-[#F8F8F8] border-b border-[#E1DFDD]">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#0078D4]/10 rounded-lg text-[#0078D4]">
                <ProjectorScreen size={24} weight="duotone" />
              </div>
              <DialogTitle className="text-[18px] font-bold text-[#323130]">
                {editingDept ? 'تعديل القسم الإداري' : 'إنشاء قسم جديد'}
              </DialogTitle>
            </div>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[12px] font-bold text-[#605E5C]">اسم القسم</label>
              <input 
                required
                type="text"
                placeholder="مثال: قسم مراجعة التأشيرات"
                className="w-full h-[40px] px-4 border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4]"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-bold text-[#605E5C]">الشركة التابع لها</label>
              <select 
                required
                className="w-full h-[40px] px-4 border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4]"
                value={formData.companyId}
                onChange={(e) => setFormData({ ...formData, companyId: e.target.value })}
              >
                <option value="">اختر الشركة...</option>
                {companies.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-bold text-[#605E5C]">مدير القسم (اختياري)</label>
              <select 
                className="w-full h-[40px] px-4 border border-[#EDEBE9] rounded-[4px] text-[13px] outline-none focus:border-[#0078D4]"
                value={formData.managerId}
                onChange={(e) => setFormData({ ...formData, managerId: e.target.value })}
              >
                <option value="">بدون مدير محدد</option>
                {managers.map(m => (
                  <option key={m.id} value={m.id}>{m.name || m.email}</option>
                ))}
              </select>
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
                className="px-8 py-2 bg-[#0078D4] text-white rounded-[4px] text-[13px] font-bold hover:bg-[#005A9E]"
              >
                {editingDept ? 'حفظ التعديلات' : 'إنشاء القسم'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default DepartmentsPage;

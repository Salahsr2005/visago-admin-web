import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Plus, PencilSimple, Trash, Shield, Eye, EyeSlash,
  MagnifyingGlass, XCircle, Rows, SquaresFour, CaretCircleRight,
  CheckCircle, WarningCircle, Clock, User, Lock, Mail, FolderOpen,
  DotsThreeVertical, ToggleRight, ToggleLeft, WarningOctagon
} from '@phosphor-icons/react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { showClayToast } from '@/components/clay/ClayToast';

interface Admin {
  id?: string;
  _id?: string;
  email: string;
  role: 'super_admin' | 'admin' | 'employee';
  permissions: string[];
  departmentId?: string;
  isActive?: boolean;
  createdAt?: string;
  lastLogin?: string;
}

interface Department {
  _id: string;
  id: string;
  name: string;
}

const emptyAdmin: Admin = {
  email: '',
  role: 'employee',
  permissions: [],
  departmentId: '',
  isActive: true
};

const ROLE_LABELS: Record<string, { label: string; color: string }> = {
  super_admin: { label: 'مدير النظام', color: '#A4262C' },
  admin: { label: 'مدير', color: '#0078D4' },
  employee: { label: 'موظف', color: '#107C10' }
};

const PERMISSION_OPTIONS = [
  { id: 'MANAGE_ADMINS', label: 'إدارة الموظفين' },
  { id: 'MANAGE_SERVICES', label: 'إدارة الخدمات' },
  { id: 'MANAGE_DESTINATIONS', label: 'إدارة الوجهات' },
  { id: 'MANAGE_APPLICATIONS', label: 'إدارة الطلبات' },
  { id: 'MANAGE_PAYMENTS', label: 'إدارة المدفوعات' },
  { id: 'VIEW_REPORTS', label: 'عرض التقارير' },
  { id: 'EXPORT_DATA', label: 'تصدير البيانات' }
];

const PERMISSION_LABELS: Record<string, string> = PERMISSION_OPTIONS.reduce((acc, curr) => ({
  ...acc,
  [curr.id]: curr.label
}), {});

const getId = (a: any) => a?._id || a?.id || '';

const AdminsPage: React.FC = () => {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [editing, setEditing] = useState<Admin | null>(null);
  const [form, setForm] = useState<Admin>(emptyAdmin);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'super_admin' | 'admin' | 'employee'>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [adminsRes, deptsRes] = await Promise.all([
        api.get('/admins'),
        api.get('/departments').catch(() => [])
      ]);
      setAdmins(Array.isArray(adminsRes) ? adminsRes : adminsRes?.data || []);
      setDepartments(Array.isArray(deptsRes) ? deptsRes : deptsRes?.data || []);
    } catch (err: any) {
      showClayToast('error', 'فشل تحميل قائمة الموظفين');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyAdmin);
    setShowForm(true);
  };

  const openEdit = (admin: Admin) => {
    setEditing(admin);
    setForm({ ...admin });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.email.trim() || !form.role) {
      showClayToast('warning', 'البريد الإلكتروني والدور حقول إلزامية.');
      return;
    }

    setSaving(true);
    try {
      const id = getId(editing);
      const payload = {
        email: form.email,
        role: form.role,
        permissions: form.permissions,
        ...(form.departmentId && { departmentId: form.departmentId })
      };

      if (id) {
        await api.put(`/admins/${id}`, payload);
        showClayToast('success', 'تم تحديث بيانات الموظف بنجاح');
      } else {
        // For create, password is required
        if (!('password' in form) || !form.password) {
          showClayToast('warning', 'كلمة المرور مطلوبة لإنشاء موظف جديد');
          setSaving(false);
          return;
        }
        await api.post('/admins', { ...payload, password: (form as any).password });
        showClayToast('success', 'تم إنشاء الموظف الجديد بنجاح');
      }
      setShowForm(false);
      loadData();
    } catch (err: any) {
      showClayToast('error', err.message || 'فشل الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (adminId: string) => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showClayToast('warning', 'كلمات المرور غير متطابقة');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      showClayToast('warning', 'كلمة المرور يجب أن تكون 8 أحرف على الأقل');
      return;
    }

    setSaving(true);
    try {
      await api.patch(`/admins/${adminId}/password`, {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      showClayToast('success', 'تم تغيير كلمة المرور بنجاح');
      setShowPasswordModal(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      showClayToast('error', err.message || 'فشل تغيير كلمة المرور');
    } finally {
      setSaving(false);
    }
  };

  const toggleAdminStatus = async (admin: Admin) => {
    try {
      await api.patch(`/admins/${getId(admin)}/toggle`);
      showClayToast('success', `تم ${admin.isActive ? 'تعطيل' : 'تفعيل'} الموظف`);
      loadData();
    } catch (err: any) {
      showClayToast('error', 'فشل تبديل الحالة');
    }
  };

  const deleteAdmin = async (admin: Admin) => {
    if (!window.confirm(`هل أنت متأكد من رغبتك بحذف الموظف ${admin.email}؟\n\nهذا الإجراء لا يمكن التراجع عنه!`)) return;
    try {
      await api.delete(`/admins/${getId(admin)}`);
      showClayToast('success', 'تم حذف الموظف بنجاح');
      loadData();
    } catch (err: any) {
      showClayToast('error', err.message || 'فشل الحذف');
    }
  };

  const getDepartmentName = (deptId?: string) => {
    if (!deptId) return '—';
    const dept = departments.find(d => getId(d) === deptId);
    return dept?.name || 'قسم غير معروف';
  };

  const filteredAdmins = useMemo(() => {
    let result = admins;
    if (roleFilter !== 'all') {
      result = result.filter(a => a.role === roleFilter);
    }
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(a => a.email.toLowerCase().includes(q));
    }
    return result;
  }, [admins, search, roleFilter, departments]);

  const stats = useMemo(() => {
    return {
      total: admins.length,
      superAdmins: admins.filter(a => a.role === 'super_admin').length,
      admins: admins.filter(a => a.role === 'admin').length,
      employees: admins.filter(a => a.role === 'employee').length,
      active: admins.filter(a => a.isActive !== false).length
    };
  }, [admins]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between border-b pb-4 border-[#E1DFDD]">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-[#0078D4] rounded-[2px] flex items-center justify-center text-white shadow-lg"><Shield size={28} weight="duotone" /></div>
          <div>
            <h1 className="text-[24px] font-bold text-[#323130]">إدارة الموظفين والإداريين</h1>
            <p className="text-[13px] text-[#605E5C]">التحكم في صلاحيات وأدوار فريق العمل</p>
          </div>
        </div>
        <button onClick={openCreate} className="px-6 py-2 bg-[#0078D4] text-white rounded-[2px] text-[13px] font-bold flex items-center gap-2 shadow-md hover:bg-[#005A9E] transition-all"><Plus weight="bold" /> إضافة موظف جديد</button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="p-4 bg-white border border-[#E1DFDD] rounded-[2px] shadow-sm border-r-4 border-r-[#0078D4]">
          <p className="text-[10px] font-bold text-[#605E5C] uppercase mb-1">إجمالي الموظفين</p>
          <p className="text-[24px] font-bold text-[#323130]">{stats.total}</p>
        </div>
        <div className="p-4 bg-white border border-[#E1DFDD] rounded-[2px] shadow-sm border-r-4 border-r-[#A4262C]">
          <p className="text-[10px] font-bold text-[#605E5C] uppercase mb-1">مديرو النظام</p>
          <p className="text-[24px] font-bold text-[#A4262C]">{stats.superAdmins}</p>
        </div>
        <div className="p-4 bg-white border border-[#E1DFDD] rounded-[2px] shadow-sm border-r-4 border-r-[#0078D4]">
          <p className="text-[10px] font-bold text-[#605E5C] uppercase mb-1">المديرون</p>
          <p className="text-[24px] font-bold text-[#0078D4]">{stats.admins}</p>
        </div>
        <div className="p-4 bg-white border border-[#E1DFDD] rounded-[2px] shadow-sm border-r-4 border-r-[#107C10]">
          <p className="text-[10px] font-bold text-[#605E5C] uppercase mb-1">الموظفون</p>
          <p className="text-[24px] font-bold text-[#107C10]">{stats.employees}</p>
        </div>
        <div className="p-4 bg-white border border-[#E1DFDD] rounded-[2px] shadow-sm border-r-4 border-r-[#FFB900]">
          <p className="text-[10px] font-bold text-[#605E5C] uppercase mb-1">نشطون الآن</p>
          <p className="text-[24px] font-bold text-[#FFB900]">{stats.active}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#F8F8F8] p-4 border border-[#E1DFDD] rounded-[2px]">
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          <div className="relative w-full md:w-auto">
            <MagnifyingGlass size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A19F9D]" />
            <input className="pr-10 pl-4 py-2 text-[14px] w-full md:w-[300px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" placeholder="البحث بالبريد الإلكتروني..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="border border-[#CCCCCC] rounded-[2px] px-3 py-2 text-[13px] outline-none bg-white" value={roleFilter} onChange={(e: any) => setRoleFilter(e.target.value)}>
            <option value="all">جميع الأدوار</option>
            <option value="super_admin">مديرو النظام فقط</option>
            <option value="admin">المديرون فقط</option>
            <option value="employee">الموظفون فقط</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setViewMode('table')} className={cn("p-2 border rounded-[2px] transition-colors", viewMode === 'table' ? "bg-[#0078D4] text-white" : "bg-white text-[#605E5C] hover:bg-[#F3F2F1]")}><Rows size={20}/></button>
          <button onClick={() => setViewMode('cards')} className={cn("p-2 border rounded-[2px] transition-colors", viewMode === 'cards' ? "bg-[#0078D4] text-white" : "bg-white text-[#605E5C] hover:bg-[#F3F2F1]")}><SquaresFour size={20}/></button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-[72px] bg-[#F3F2F1] animate-pulse rounded-[2px]" />
          ))}
        </div>
      ) : filteredAdmins.length === 0 ? (
        <div className="bg-white border border-[#E1DFDD] rounded-[2px] p-12 text-center space-y-4">
          <div className="w-16 h-16 bg-[#F3F2F1] rounded-full flex items-center justify-center mx-auto"><User size={32} /></div>
          <h3 className="text-[16px] font-bold text-[#323130]">لا توجد نتائج</h3>
          <p className="text-[13px] text-[#605E5C]">حاول تعديل معايير البحث أو إضافة موظف جديد</p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white border border-[#E1DFDD] rounded-[2px] overflow-hidden overflow-x-auto shadow-sm">
          <table className="w-full text-right" dir="rtl">
            <thead className="bg-[#FAF9F8] border-b border-[#E1DFDD]">
              <tr>
                <th className="p-4 text-[11px] font-bold text-[#605E5C] uppercase tracking-widest">البريد الإلكتروني</th>
                <th className="p-4 text-[11px] font-bold text-[#605E5C] uppercase tracking-widest">الدور</th>
                <th className="p-4 text-[11px] font-bold text-[#605E5C] uppercase tracking-widest">الصلاحيات</th>
                <th className="p-4 text-[11px] font-bold text-[#605E5C] uppercase tracking-widest">القسم</th>
                <th className="p-4 text-[11px] font-bold text-[#605E5C] uppercase tracking-widest text-center">الحالة</th>
                <th className="p-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDEBE9]">
              {filteredAdmins.map(admin => (
                <tr key={getId(admin)} className="group hover:bg-[#F3F9FF] transition-colors">
                  <td className="p-4 font-bold text-[14px] text-[#323130]">{admin.email}</td>
                  <td className="p-4">
                    <span className={cn("px-3 py-1 rounded-full text-[11px] font-bold text-white", 
                      ROLE_LABELS[admin.role].color === '#A4262C' ? 'bg-[#A4262C]' :
                      ROLE_LABELS[admin.role].color === '#0078D4' ? 'bg-[#0078D4]' :
                      'bg-[#107C10]'
                    )}>
                      {ROLE_LABELS[admin.role].label}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1">
                      {admin.permissions.slice(0, 2).map((perm, i) => (
                        <span key={i} className="bg-[#EDEBE9] text-[#605E5C] px-2 py-0.5 text-[10px] rounded-[2px] font-bold">
                          {PERMISSION_LABELS[perm] || perm}
                        </span>
                      ))}
                      {admin.permissions.length > 2 && <span className="text-[10px] text-[#A19F9D] font-bold">+{admin.permissions.length - 2}</span>}
                    </div>
                  </td>
                  <td className="p-4 text-[13px] text-[#605E5C]">{getDepartmentName(admin.departmentId)}</td>
                  <td className="p-4 text-center">
                    <button onClick={() => toggleAdminStatus(admin)} className="transition-colors">
                      {admin.isActive !== false ? (
                        <CheckCircle size={20} className="text-[#107C10]" weight="fill" />
                      ) : (
                        <WarningCircle size={20} className="text-[#A4262C]" weight="fill" />
                      )}
                    </button>
                  </td>
                  <td className="p-4 text-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="flex items-center gap-1 justify-center">
                      <button onClick={() => openEdit(admin)} className="p-2 hover:bg-[#F3F2F1] rounded-full text-[#0078D4]" title="تعديل"><PencilSimple size={18}/></button>
                      <button onClick={() => deleteAdmin(admin)} className="p-2 hover:bg-[#FDE7E9] rounded-full text-[#A4262C]" title="حذف"><Trash size={18}/></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAdmins.map(admin => (
            <div key={getId(admin)} className="bg-white border border-[#E1DFDD] rounded-[2px] p-5 shadow-sm hover:shadow-lg transition-shadow group">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3 flex-1">
                  <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-[14px]",
                    admin.role === 'super_admin' ? 'bg-[#A4262C]' :
                    admin.role === 'admin' ? 'bg-[#0078D4]' :
                    'bg-[#107C10]'
                  )}>
                    {admin.email.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-[14px] text-[#323130] truncate">{admin.email}</p>
                    <p className={cn("text-[11px] font-bold",
                      admin.role === 'super_admin' ? 'text-[#A4262C]' :
                      admin.role === 'admin' ? 'text-[#0078D4]' :
                      'text-[#107C10]'
                    )}>
                      {ROLE_LABELS[admin.role].label}
                    </p>
                  </div>
                </div>
                <button onClick={() => toggleAdminStatus(admin)}>
                  {admin.isActive !== false ? (
                    <CheckCircle size={20} className="text-[#107C10]" weight="fill" />
                  ) : (
                    <WarningCircle size={20} className="text-[#A4262C]" weight="fill" />
                  )}
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="text-[10px] text-[#A19F9D] font-bold mb-1">الصلاحيات ({admin.permissions.length})</p>
                  <div className="flex flex-wrap gap-1">
                    {admin.permissions.map((perm, i) => (
                      <span key={i} className="bg-[#F3F9FF] text-[#0078D4] px-2 py-0.5 text-[10px] rounded-[2px] font-bold">
                        {PERMISSION_LABELS[perm] || perm}
                      </span>
                    ))}
                  </div>
                </div>
                {admin.departmentId && (
                  <div className="flex items-center gap-2 text-[12px] text-[#605E5C]">
                    <FolderOpen size={14} /> {getDepartmentName(admin.departmentId)}
                  </div>
                )}
                {admin.lastLogin && (
                  <div className="flex items-center gap-2 text-[12px] text-[#605E5C]">
                    <Clock size={14} /> آخر دخول: {new Date(admin.lastLogin).toLocaleDateString('ar-DZ')}
                  </div>
                )}
              </div>

              <div className="flex gap-2 mt-4 pt-4 border-t border-[#EDEBE9] opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => openEdit(admin)} className="flex-1 py-2 px-3 bg-[#F3F9FF] text-[#0078D4] rounded-[2px] text-[12px] font-bold hover:bg-[#0078D4] hover:text-white transition-colors flex items-center justify-center gap-1">
                  <PencilSimple size={14}/> تحديث
                </button>
                <button onClick={() => deleteAdmin(admin)} className="flex-1 py-2 px-3 bg-[#FDE7E9] text-[#A4262C] rounded-[2px] text-[12px] font-bold hover:bg-[#A4262C] hover:text-white transition-colors flex items-center justify-center gap-1">
                  <Trash size={14}/> حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Admin Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#E1DFDD] rounded-[2px] shadow-2xl w-full max-w-[600px] my-auto animate-in zoom-in-95 duration-300">
            <div className="h-[60px] bg-[#F8F8F8] border-b border-[#E1DFDD] flex items-center justify-between px-6 sticky top-0">
              <h2 className="text-[18px] font-bold text-[#323130] flex items-center gap-2">
                <User size={24} className="text-[#0078D4]" weight="duotone" />
                {editing ? 'تحديث بيانات الموظف' : 'إضافة موظف جديد'}
              </h2>
              <button onClick={() => setShowForm(false)} className="text-[#605E5C] hover:text-[#A4262C]"><XCircle size={24} weight="fill" /></button>
            </div>

            <div className="p-6 md:p-8 space-y-6 max-h-[calc(100vh-200px)] overflow-y-auto">
              <div className="space-y-1.5">
                <label className="text-[12px] font-bold text-[#323130] flex items-center gap-1">
                  البريد الإلكتروني <span className="text-red-500">*</span>
                </label>
                <input className="w-full px-3 py-2 text-[14px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4] focus:ring-1 focus:ring-[#0078D4]" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="employee@company.com" />
              </div>

              {!editing && (
                <div className="space-y-1.5">
                  <label className="text-[12px] font-bold text-[#323130] flex items-center gap-1">
                    كلمة المرور <span className="text-red-500">*</span>
                  </label>
                  <input className="w-full px-3 py-2 text-[14px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" type="password" value={(form as any).password || ''} onChange={e => setForm({...form, password: e.target.value} as any)} placeholder="كلمة مرور قوية (8+ أحرف)" />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-bold text-[#323130]">الدور <span className="text-red-500">*</span></label>
                  <select className="w-full px-3 py-2 text-[14px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.role} onChange={e => setForm({...form, role: e.target.value as any})}>
                    <option value="employee">موظف</option>
                    <option value="admin">مدير</option>
                    <option value="super_admin">مدير النظام</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-bold text-[#323130]">القسم</label>
                  <select className="w-full px-3 py-2 text-[14px] border border-[#CCCCCC] rounded-[2px] outline-none focus:border-[#0078D4]" value={form.departmentId || ''} onChange={e => setForm({...form, departmentId: e.target.value})}>
                    <option value="">لا يوجد</option>
                    {departments.map(d => (
                      <option key={getId(d)} value={getId(d)}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-3 bg-[#FAF9F8] p-4 rounded-[2px] border border-[#E1DFDD]">
                <label className="text-[12px] font-bold text-[#323130]">الصلاحيات</label>
                <div className="space-y-2">
                  {PERMISSION_OPTIONS.map(perm => (
                    <label key={perm.id} className="flex items-center gap-3 cursor-pointer p-2 hover:bg-white rounded-[2px] transition-colors">
                      <input 
                        type="checkbox" 
                        checked={form.permissions.includes(perm.id)}
                        onChange={e => {
                          if (e.target.checked) {
                            setForm({...form, permissions: [...form.permissions, perm.id]});
                          } else {
                            setForm({...form, permissions: form.permissions.filter(p => p !== perm.id)});
                          }
                        }}
                        className="w-4 h-4 accent-[#0078D4]"
                      />
                      <span className="text-[13px] font-medium text-[#323130]">{perm.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 bg-[#F8F8F8] border-t border-[#E1DFDD] flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="px-6 py-2 bg-white border border-[#CCCCCC] rounded-[2px] text-[13px] font-bold hover:bg-[#F3F2F1]">إلغاء</button>
              <button onClick={handleSave} disabled={saving} className="px-6 py-2 bg-[#0078D4] text-white rounded-[2px] text-[13px] font-bold hover:bg-[#005A9E] disabled:opacity-50">
                {saving ? 'جاري الحفظ...' : 'حفظ الموظف'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminsPage;

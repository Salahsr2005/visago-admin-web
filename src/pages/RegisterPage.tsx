import React, { useState } from 'react';
import { Envelope, Lock, UserPlus } from '@phosphor-icons/react';
import { ClayCard } from '@/components/clay/ClayCard';
import { ClayInput } from '@/components/clay/ClayInput';
import { ClayButton } from '@/components/clay/ClayButton';
import { ClaySelect } from '@/components/clay/ClaySelect';
import { api } from '@/lib/api';
import { showClayToast } from '@/components/clay/ClayToast';

const RegisterPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/register', { email, password, role });
      showClayToast('success', 'تم تسجيل المشرف بنجاح');
      setEmail('');
      setPassword('');
      setRole('admin');
    } catch (err: any) {
      showClayToast('error', err.message || 'فشل التسجيل');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <ClayCard variant="elevated" padding="lg" animate>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white shadow-clay-pill">
            <UserPlus weight="duotone" size={20} />
          </div>
          <h2 className="text-lg font-bold">تسجيل مشرف جديد</h2>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <ClayInput label="البريد الإلكتروني" type="email" value={email} onChange={(e) => setEmail(e.target.value)} icon={<Envelope weight="duotone" size={20} />} required />
          <ClayInput label="كلمة المرور" isPassword value={password} onChange={(e) => setPassword(e.target.value)} icon={<Lock weight="duotone" size={20} />} required />
          <ClaySelect label="الدور" value={role} onChange={setRole} options={[{ value: 'admin', label: 'مشرف' }, { value: 'super_admin', label: 'مشرف أعلى' }]} />
          <ClayButton type="submit" variant="primary" fullWidth size="lg" loading={loading}>تسجيل</ClayButton>
        </form>
      </ClayCard>
    </div>
  );
};

export default RegisterPage;

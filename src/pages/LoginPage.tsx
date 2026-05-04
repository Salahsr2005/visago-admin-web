import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Envelope, Lock, GlobeHemisphereWest } from '@phosphor-icons/react';
import { ClayCard } from '@/components/clay/ClayCard';
import { ClayInput } from '@/components/clay/ClayInput';
import { ClayButton } from '@/components/clay/ClayButton';
import { api } from '@/lib/api';
import { showClayToast } from '@/components/clay/ClayToast';
import { getUser } from '@/lib/auth';
import gsap from 'gsap';

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (getUser()) navigate('/dashboard', { replace: true });
  }, []);

  useEffect(() => {
    if (cardRef.current) {
      gsap.fromTo(cardRef.current, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' });
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post<{ token: string }>('/auth/login', { email, password });
      localStorage.setItem('visago_token', res.token);
      showClayToast('success', 'تم تسجيل الدخول بنجاح!');
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'فشل تسجيل الدخول');
      if (cardRef.current) {
        gsap.fromTo(cardRef.current, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 clay-base">
      <ClayCard ref={cardRef} variant="glass" padding="lg" className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-full gradient-primary flex items-center justify-center shadow-clay-button-primary mb-4">
            <GlobeHemisphereWest weight="duotone" size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold">فيزاغو</h1>
          <p className="clay-text-secondary text-sm mt-1">منصة خدمات التأشيرات</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <ClayInput
            label="البريد الإلكتروني"
            type="email"
            placeholder="admin@visago.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={<Envelope weight="duotone" size={20} />}
            required
          />
          <ClayInput
            label="كلمة المرور"
            isPassword
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={<Lock weight="duotone" size={20} />}
            required
          />

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 rounded-2xl px-4 py-2.5 animate-shake">
              {error}
            </div>
          )}

          <ClayButton type="submit" variant="primary" fullWidth size="lg" loading={loading}>
            تسجيل الدخول
          </ClayButton>
        </form>
      </ClayCard>
    </div>
  );
};

export default LoginPage;

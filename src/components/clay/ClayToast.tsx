import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { CheckCircle, XCircle, Info, Warning } from '@phosphor-icons/react';
import gsap from 'gsap';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ClayToastData {
  id: string;
  type: ToastType;
  message: string;
}

let toastListeners: Array<(toast: ClayToastData) => void> = [];

export function showClayToast(type: ToastType, message: string) {
  const id = Math.random().toString(36).slice(2);
  toastListeners.forEach((fn) => fn({ id, type, message }));
}

const icons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle weight="duotone" size={22} />,
  error: <XCircle weight="duotone" size={22} />,
  info: <Info weight="duotone" size={22} />,
  warning: <Warning weight="duotone" size={22} />,
};

const typeStyles: Record<ToastType, string> = {
  success: 'border-l-4 border-green-500',
  error: 'border-l-4 border-red-500',
  info: 'border-l-4 border-blue-500',
  warning: 'border-l-4 border-amber-500',
};

const SingleToast: React.FC<{ toast: ClayToastData; onDone: (id: string) => void }> = ({ toast, onDone }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) {
      gsap.fromTo(ref.current, { x: 100, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35, ease: 'back.out(1.7)' });
    }
    const timeout = setTimeout(() => {
      if (ref.current) {
        gsap.to(ref.current, { x: 100, opacity: 0, duration: 0.25, onComplete: () => onDone(toast.id) });
      }
    }, 3500);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        'bg-clay-surface shadow-clay-card rounded-2xl px-5 py-4 flex items-center gap-3 min-w-[280px] max-w-[400px]',
        typeStyles[toast.type]
      )}
    >
      <span className={cn(
        toast.type === 'success' && 'text-green-500',
        toast.type === 'error' && 'text-red-500',
        toast.type === 'info' && 'text-blue-500',
        toast.type === 'warning' && 'text-amber-500',
      )}>
        {icons[toast.type]}
      </span>
      <span className="text-sm font-medium flex-1">{toast.message}</span>
    </div>
  );
};

export const ClayToastContainer: React.FC = () => {
  const [toasts, setToasts] = React.useState<ClayToastData[]>([]);

  useEffect(() => {
    const listener = (t: ClayToastData) => setToasts((prev) => [...prev, t]);
    toastListeners.push(listener);
    return () => {
      toastListeners = toastListeners.filter((l) => l !== listener);
    };
  }, []);

  const remove = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3">
      {toasts.map((t) => (
        <SingleToast key={t.id} toast={t} onDone={remove} />
      ))}
    </div>
  );
};

import React from 'react';
import { cn } from '@/lib/utils';

interface ClayBadgeProps {
  variant?: 'pending' | 'approved' | 'rejected' | 'active' | 'inactive' | 'info';
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<string, string> = {
  pending: 'gradient-amber text-white',
  approved: 'gradient-success text-white',
  rejected: 'gradient-danger text-white',
  active: 'gradient-success text-white',
  inactive: 'bg-clay-base clay-text-secondary',
  info: 'gradient-primary text-white',
};

export const ClayBadge: React.FC<ClayBadgeProps> = ({ variant = 'info', children, className }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center px-3 py-1 rounded-2xl text-xs font-semibold shadow-clay-pill',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
};

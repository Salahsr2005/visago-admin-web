import React from 'react';
import { cn } from '@/lib/utils';

interface ClayToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  className?: string;
}

export const ClayToggle: React.FC<ClayToggleProps> = ({ checked, onChange, label, className }) => {
  return (
    <label className={cn('inline-flex items-center gap-3 cursor-pointer', className)}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative w-12 h-7 rounded-full transition-all duration-300 shadow-clay-input',
          checked ? 'gradient-primary' : 'bg-clay-base'
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-clay-pill transition-transform duration-300',
            checked && 'translate-x-5'
          )}
        />
      </button>
      {label && <span className="text-sm font-medium">{label}</span>}
    </label>
  );
};

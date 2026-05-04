import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Eye, EyeSlash } from '@phosphor-icons/react';

interface ClayInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  error?: string;
  success?: string;
  icon?: React.ReactNode;
  isPassword?: boolean;
}

export const ClayInput = React.forwardRef<HTMLInputElement, ClayInputProps>(
  ({ className, label, error, success, icon, isPassword, type, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);
    const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label className="text-sm font-medium text-foreground pl-1">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <span className="absolute left-4 top-1/2 -translate-y-1/2 clay-text-secondary">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            type={inputType}
            className={cn(
              'w-full bg-clay-surface shadow-clay-input rounded-[20px] px-5 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all duration-200 focus:ring-2 focus:ring-primary/30',
              icon && 'pl-12',
              isPassword && 'pr-12',
              error && 'ring-2 ring-destructive/50',
              success && 'ring-2 ring-green-500/50',
              className
            )}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 clay-text-secondary hover:text-foreground transition-colors"
            >
              {showPassword ? <EyeSlash weight="duotone" size={20} /> : <Eye weight="duotone" size={20} />}
            </button>
          )}
        </div>
        {error && <p className="text-xs text-destructive pl-1">{error}</p>}
        {success && <p className="text-xs text-green-600 pl-1">{success}</p>}
      </div>
    );
  }
);
ClayInput.displayName = 'ClayInput';

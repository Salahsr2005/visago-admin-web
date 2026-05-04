import React, { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { CaretDown } from '@phosphor-icons/react';
import gsap from 'gsap';

interface ClaySelectOption {
  value: string;
  label: string;
}

interface ClaySelectProps {
  label?: string;
  options: ClaySelectOption[];
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  error?: string;
  className?: string;
}

export const ClaySelect: React.FC<ClaySelectProps> = ({
  label,
  options,
  value,
  onChange,
  placeholder = 'Select...',
  error,
  className,
}) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (open && dropdownRef.current) {
      gsap.fromTo(
        dropdownRef.current,
        { opacity: 0, y: -8, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: 'back.out(1.7)' }
      );
    }
  }, [open]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div className={cn('w-full space-y-1.5', className)} ref={containerRef}>
      {label && <label className="text-sm font-medium text-foreground pl-1">{label}</label>}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className={cn(
            'w-full flex items-center justify-between bg-clay-surface shadow-clay-input rounded-[20px] px-5 py-3 text-sm transition-all duration-200 focus:ring-2 focus:ring-primary/30 outline-none',
            !selected && 'text-muted-foreground',
            error && 'ring-2 ring-destructive/50'
          )}
        >
          <span>{selected?.label || placeholder}</span>
          <CaretDown
            weight="bold"
            size={16}
            className={cn('transition-transform duration-200', open && 'rotate-180')}
          />
        </button>
        {open && (
          <div
            ref={dropdownRef}
            className="absolute z-50 w-full mt-2 bg-clay-surface rounded-[20px] shadow-clay-card-elevated overflow-hidden"
          >
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange?.(option.value);
                  setOpen(false);
                }}
                className={cn(
                  'w-full px-5 py-3 text-sm text-left hover:bg-clay-base transition-colors',
                  option.value === value && 'gradient-primary text-white font-medium'
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {error && <p className="text-xs text-destructive pl-1">{error}</p>}
    </div>
  );
};

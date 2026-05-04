import React, { useRef, useEffect } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { CircleNotch } from '@phosphor-icons/react';
import gsap from 'gsap';

const clayButtonVariants = cva(
  'relative inline-flex items-center justify-center font-semibold transition-all duration-200 rounded-[50px] cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        primary: 'gradient-primary text-white shadow-clay-button-primary hover:brightness-110',
        secondary: 'clay-surface text-foreground shadow-clay-button hover:shadow-clay-button-hover',
        danger: 'gradient-danger text-white shadow-clay-button-danger hover:brightness-110',
        ghost: 'bg-transparent text-foreground hover:bg-clay-surface/60',
      },
      size: {
        sm: 'px-4 py-2 text-sm gap-1.5',
        md: 'px-6 py-3 text-sm gap-2',
        lg: 'px-8 py-4 text-base gap-2.5',
      },
      fullWidth: {
        true: 'w-full',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

interface ClayButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof clayButtonVariants> {
  loading?: boolean;
  icon?: React.ReactNode;
}

export const ClayButton = React.forwardRef<HTMLButtonElement, ClayButtonProps>(
  ({ className, variant, size, fullWidth, loading, icon, children, disabled, ...props }, ref) => {
    const btnRef = useRef<HTMLButtonElement>(null);
    const resolvedRef = (ref as React.RefObject<HTMLButtonElement>) || btnRef;

    useEffect(() => {
      const el = resolvedRef.current;
      if (!el) return;

      const onEnter = () => {
        gsap.to(el, { y: -2, duration: 0.2, ease: 'power2.out' });
      };
      const onLeave = () => {
        gsap.to(el, { y: 0, duration: 0.2, ease: 'power2.out' });
      };
      const onDown = () => {
        gsap.to(el, { scale: 0.97, duration: 0.1 });
      };
      const onUp = () => {
        gsap.to(el, { scale: 1, duration: 0.2, ease: 'back.out(1.7)' });
      };

      el.addEventListener('mouseenter', onEnter);
      el.addEventListener('mouseleave', onLeave);
      el.addEventListener('mousedown', onDown);
      el.addEventListener('mouseup', onUp);

      return () => {
        el.removeEventListener('mouseenter', onEnter);
        el.removeEventListener('mouseleave', onLeave);
        el.removeEventListener('mousedown', onDown);
        el.removeEventListener('mouseup', onUp);
      };
    }, []);

    return (
      <button
        ref={resolvedRef}
        className={cn(clayButtonVariants({ variant, size, fullWidth, className }))}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? (
          <CircleNotch weight="bold" className="animate-spin h-5 w-5" />
        ) : icon ? (
          icon
        ) : null}
        {children}
      </button>
    );
  }
);
ClayButton.displayName = 'ClayButton';

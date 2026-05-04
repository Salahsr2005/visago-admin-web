import React, { useRef, useEffect } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import gsap from 'gsap';

const clayCardVariants = cva('rounded-[32px] transition-all duration-200', {
  variants: {
    variant: {
      default: 'bg-clay-surface shadow-clay-card',
      elevated: 'bg-clay-surface shadow-clay-card-elevated',
      glass: 'bg-clay-surface/70 backdrop-blur-xl shadow-clay-card',
      inset: 'bg-clay-base shadow-clay-card-inset',
    },
    padding: {
      none: '',
      sm: 'p-4',
      md: 'p-6',
      lg: 'p-8',
    },
  },
  defaultVariants: {
    variant: 'default',
    padding: 'md',
  },
});

interface ClayCardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof clayCardVariants> {
  hover?: boolean;
  animate?: boolean;
}

export const ClayCard = React.forwardRef<HTMLDivElement, ClayCardProps>(
  ({ className, variant, padding, hover, animate, children, ...props }, ref) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const resolvedRef = (ref as React.RefObject<HTMLDivElement>) || cardRef;

    useEffect(() => {
      const el = resolvedRef.current;
      if (!el) return;

      if (animate) {
        gsap.fromTo(el, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' });
      }

      if (hover) {
        const onEnter = () => gsap.to(el, { y: -4, duration: 0.25, ease: 'power2.out' });
        const onLeave = () => gsap.to(el, { y: 0, duration: 0.25, ease: 'power2.out' });
        el.addEventListener('mouseenter', onEnter);
        el.addEventListener('mouseleave', onLeave);
        return () => {
          el.removeEventListener('mouseenter', onEnter);
          el.removeEventListener('mouseleave', onLeave);
        };
      }
    }, [animate, hover]);

    return (
      <div ref={resolvedRef} className={cn(clayCardVariants({ variant, padding, className }))} {...props}>
        {children}
      </div>
    );
  }
);
ClayCard.displayName = 'ClayCard';

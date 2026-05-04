import React from 'react';
import { ClayCard } from './ClayCard';
import { cn } from '@/lib/utils';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  children,
  className,
  action,
}) => {
  return (
    <ClayCard variant="default" animate className={cn('h-full flex flex-col', className)}>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h3 className="text-base font-bold text-foreground leading-none">{title}</h3>
          {subtitle && (
            <p className="text-xs clay-text-secondary mt-1.5">{subtitle}</p>
          )}
        </div>
        {action && (
          <div className="shrink-0">
            {action}
          </div>
        )}
      </div>
      <div className="flex-1 min-h-[240px] w-full">
        {children}
      </div>
    </ClayCard>
  );
};

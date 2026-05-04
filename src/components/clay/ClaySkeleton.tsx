import React from 'react';
import { cn } from '@/lib/utils';

interface ClaySkeletonProps {
  className?: string;
  lines?: number;
}

export const ClaySkeleton: React.FC<ClaySkeletonProps> = ({ className, lines = 1 }) => {
  return (
    <div className={cn('space-y-3', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-4 bg-clay-base shadow-clay-card-inset rounded-2xl animate-pulse-clay"
          style={{ width: `${Math.max(40, 100 - i * 15)}%` }}
        />
      ))}
    </div>
  );
};

export const ClayTableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({ rows = 5, cols = 4 }) => {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 p-4 bg-clay-base shadow-clay-card-inset rounded-2xl animate-pulse-clay">
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="h-4 bg-clay-surface rounded-xl flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
};

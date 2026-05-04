import React from 'react';
import { SquaresFour, ListDashes, Table, FunnelSimple, X, CaretDown } from '@phosphor-icons/react';
import { ClayButton } from './ClayButton';
import { ClayInput } from './ClayInput';
import { cn } from '@/lib/utils';

export type ViewMode = 'table' | 'grid' | 'list';

interface FilterOption {
  key: string;
  label: string;
  type: 'select' | 'text' | 'toggle';
  options?: { value: string; label: string }[];
}

interface ActiveFilter {
  key: string;
  value: string;
  label: string;
}

interface ClayViewToolbarProps {
  viewMode: ViewMode;
  onViewChange: (mode: ViewMode) => void;
  search: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  filterOptions?: FilterOption[];
  activeFilters?: ActiveFilter[];
  onFilterAdd?: (key: string, value: string) => void;
  onFilterRemove?: (key: string) => void;
  onClearFilters?: () => void;
  actions?: React.ReactNode;
  views?: ViewMode[];
  totalCount?: number;
  filteredCount?: number;
}

export const ClayViewToolbar: React.FC<ClayViewToolbarProps> = ({
  viewMode, onViewChange, search, onSearchChange, searchPlaceholder = 'بحث...',
  filterOptions = [], activeFilters = [], onFilterAdd, onFilterRemove, onClearFilters,
  actions, views = ['table', 'grid'], totalCount, filteredCount,
}) => {
  const [showFilters, setShowFilters] = React.useState(false);

  const viewIcons: Record<ViewMode, React.ReactNode> = {
    table: <Table weight="duotone" size={18} />,
    grid: <SquaresFour weight="duotone" size={18} />,
    list: <ListDashes weight="duotone" size={18} />,
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px] max-w-[400px]">
          <ClayInput
            placeholder={searchPlaceholder}
            value={search}
            onChange={e => onSearchChange(e.target.value)}
            icon={<FunnelSimple weight="duotone" size={18} />}
          />
        </div>

        {totalCount !== undefined && (
          <span className="text-xs clay-text-secondary font-medium whitespace-nowrap">
            {filteredCount !== undefined && filteredCount !== totalCount
              ? `${filteredCount} من ${totalCount}`
              : totalCount
            } عنصر
          </span>
        )}

        {filterOptions.length > 0 && (
          <ClayButton
            size="sm"
            variant={showFilters || activeFilters.length > 0 ? 'primary' : 'secondary'}
            icon={<FunnelSimple weight="duotone" size={16} />}
            onClick={() => setShowFilters(!showFilters)}
          >
            فلاتر{activeFilters.length > 0 && ` (${activeFilters.length})`}
          </ClayButton>
        )}

        <div className="flex items-center bg-clay-surface rounded-[50px] shadow-clay-card-inset p-1 gap-0.5">
          {views.map(v => (
            <button
              key={v}
              onClick={() => onViewChange(v)}
              className={cn(
                'p-2 rounded-full transition-all duration-200',
                viewMode === v
                  ? 'gradient-primary text-white shadow-clay-pill-active'
                  : 'clay-text-secondary hover:text-foreground'
              )}
            >
              {viewIcons[v]}
            </button>
          ))}
        </div>

        {actions}
      </div>

      {activeFilters.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          {activeFilters.map(f => (
            <span
              key={f.key}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-medium bg-primary/10 text-primary shadow-clay-pill"
            >
              {f.label}: {f.value}
              <button onClick={() => onFilterRemove?.(f.key)} className="hover:text-destructive">
                <X weight="bold" size={12} />
              </button>
            </span>
          ))}
          <button onClick={onClearFilters} className="text-xs clay-text-secondary hover:text-destructive font-medium">
            مسح الكل
          </button>
        </div>
      )}

      {showFilters && filterOptions.length > 0 && (
        <div className="bg-clay-surface rounded-[24px] shadow-clay-card-inset p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filterOptions.map(filter => (
              <div key={filter.key} className="space-y-1">
                <label className="text-xs font-medium clay-text-secondary pr-1">{filter.label}</label>
                {filter.type === 'select' && filter.options ? (
                  <div className="relative">
                    <select
                      value={activeFilters.find(f => f.key === filter.key)?.value || ''}
                      onChange={e => {
                        if (e.target.value) onFilterAdd?.(filter.key, e.target.value);
                        else onFilterRemove?.(filter.key);
                      }}
                      className="w-full bg-clay-surface shadow-clay-input rounded-[16px] px-4 py-2.5 text-sm outline-none appearance-none cursor-pointer focus:ring-2 focus:ring-primary/30"
                    >
                      <option value="">الكل</option>
                      {filter.options.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    <CaretDown weight="bold" size={14} className="absolute left-3 top-1/2 -translate-y-1/2 clay-text-secondary pointer-events-none" />
                  </div>
                ) : (
                  <ClayInput
                    placeholder={`فلترة حسب ${filter.label.toLowerCase()}...`}
                    value={activeFilters.find(f => f.key === filter.key)?.value || ''}
                    onChange={e => {
                      if (e.target.value) onFilterAdd?.(filter.key, e.target.value);
                      else onFilterRemove?.(filter.key);
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

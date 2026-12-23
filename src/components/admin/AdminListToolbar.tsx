import React from 'react';
import { Search, CheckSquare, Eye, EyeOff } from 'lucide-react';
import type { ContentStatus } from '../../types/cms';

export type SortMode = 'order' | 'title_asc' | 'title_desc' | 'status';

interface AdminListToolbarProps {
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: 'all' | ContentStatus;
  onStatusFilterChange: (val: 'all' | ContentStatus) => void;
  sortMode: SortMode;
  onSortModeChange: (val: SortMode) => void;
  selectedCount: number;
  totalFilteredCount: number;
  allSelected: boolean;
  onToggleSelectAll: () => void;
  onBulkPublish: () => void;
  onBulkHide: () => void;
  busy?: boolean;
  placeholder?: string;
}

export const AdminListToolbar: React.FC<AdminListToolbarProps> = ({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  sortMode,
  onSortModeChange,
  selectedCount,
  totalFilteredCount,
  allSelected,
  onToggleSelectAll,
  onBulkPublish,
  onBulkHide,
  busy = false,
  placeholder = 'Search title, category, or description...',
}) => {
  return (
    <div className="theme-card-surface rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value as 'all' | ContentStatus)}
          className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
        >
          <option value="all">All Status</option>
          <option value="published">published</option>
          <option value="draft">draft</option>
          <option value="hidden">hidden</option>
          <option value="archived">archived</option>
        </select>
        <select
          aria-label="Sort items"
          value={sortMode}
          onChange={(e) => onSortModeChange(e.target.value as SortMode)}
          className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
        >
          <option value="order">Sort: Display Order</option>
          <option value="title_asc">Sort: Title A–Z</option>
          <option value="title_desc">Sort: Title Z–A</option>
          <option value="status">Sort: Status</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {totalFilteredCount > 0 && (
          <button
            type="button"
            onClick={onToggleSelectAll}
            className="theme-btn-secondary px-2.5 py-1.5 rounded-lg gap-1 cursor-pointer"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>{allSelected ? 'Deselect All' : `Select All (${totalFilteredCount})`}</span>
          </button>
        )}
        {selectedCount > 0 && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={onBulkPublish}
              className="theme-btn-cyan px-2.5 py-1.5 rounded-lg font-semibold gap-1 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Publish ({selectedCount})</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onBulkHide}
              className="theme-btn-secondary px-2.5 py-1.5 rounded-lg font-semibold gap-1 cursor-pointer"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Hide ({selectedCount})</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};

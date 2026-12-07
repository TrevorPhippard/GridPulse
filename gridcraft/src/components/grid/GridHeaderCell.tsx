import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Filter, Pin, X } from 'lucide-react';
import type { ColumnDef, ColumnFilter, ColumnMetrics, PinPosition, SortDescriptor } from '@gridcraft/core';
import { ColumnResizer } from './ColumnResizer';

export interface GridHeaderCellProps<TData extends Record<string, unknown>> {
  metric: ColumnMetrics;
  colIndex: number;
  headerHeight: number;
  sortDescriptor: SortDescriptor | undefined;
  sortRank: number | null;
  activeFilter: ColumnFilter | undefined;
  onToggleSort: (columnId: string, multiSort: boolean) => void;
  onSetFilter: (filter: ColumnFilter | null, columnId: string) => void;
  onResizeColumn: (columnId: string, nextWidth: number, commitToHistory: boolean) => void;
  onPinColumn: (columnId: string, pin: PinPosition) => void;
}

export function GridHeaderCell<TData extends Record<string, unknown>>({
  metric,
  colIndex,
  headerHeight,
  sortDescriptor,
  sortRank,
  activeFilter,
  onToggleSort,
  onSetFilter,
  onResizeColumn,
  onPinColumn,
}: GridHeaderCellProps<TData>): React.ReactElement {
  const [filterOpen, setFilterOpen] = useState(false);
  const col = metric.column as ColumnDef<TData>;
  const isSortable = col.sortable !== false;
  const isFilterable = col.filterable !== false;

  const ariaSort: 'ascending' | 'descending' | 'none' | undefined = !isSortable
    ? undefined
    : sortDescriptor?.direction === 'asc'
      ? 'ascending'
      : sortDescriptor?.direction === 'desc'
        ? 'descending'
        : 'none';

  const stickyStyle: React.CSSProperties = {
    width: `${metric.width}px`,
    minWidth: `${metric.width}px`,
    maxWidth: `${metric.width}px`,
    height: `${headerHeight}px`,
    backgroundColor: metric.pinned ? 'var(--gc-bg-pinned)' : 'var(--gc-bg-header)',
    color: 'var(--gc-text-primary)',
    borderColor:
      metric.isLastPinnedLeft || metric.isFirstPinnedRight
        ? 'var(--gc-border-pinned)'
        : 'var(--gc-border-subtle)',
    boxShadow: metric.isLastPinnedLeft
      ? 'var(--gc-shadow-pinned-left)'
      : metric.isFirstPinnedRight
        ? 'var(--gc-shadow-pinned-right)'
        : undefined,
    zIndex: metric.pinned ? 30 : 20,
  };

  if (metric.pinned === 'left') {
    stickyStyle.position = 'sticky';
    stickyStyle.left = `${metric.pinnedOffset ?? 0}px`;
  } else if (metric.pinned === 'right') {
    stickyStyle.position = 'sticky';
    stickyStyle.right = `${metric.pinnedOffset ?? 0}px`;
  } else {
    stickyStyle.position = 'relative';
  }

  return (
    <div
      role="columnheader"
      aria-colindex={colIndex + 1}
      aria-sort={ariaSort}
      style={stickyStyle}
      className={`group/hdr flex shrink-0 items-center justify-between border-r border-b px-2.5 text-xs font-semibold tracking-wide uppercase select-none ${
        metric.isLastPinnedLeft ? 'border-r-2' : ''
      } ${metric.isFirstPinnedRight ? 'border-l-2' : ''}`}
    >
      <button
        type="button"
        disabled={!isSortable}
        onClick={(e) => onToggleSort(col.id, e.shiftKey)}
        className="flex min-w-0 flex-1 items-center gap-1.5 py-1 text-left focus-visible:rounded focus-visible:outline-none"
        style={{
          color: 'var(--gc-text-primary)',
          cursor: isSortable ? 'pointer' : 'default',
        }}
      >
        <span className="truncate">{col.header}</span>
        {isSortable && (
          <span className="inline-flex shrink-0 items-center gap-0.5" style={{ color: 'var(--gc-text-muted)' }}>
            {sortDescriptor?.direction === 'asc' ? (
              <ArrowUp className="h-3.5 w-3.5" style={{ color: 'var(--gc-text-accent)' }} />
            ) : sortDescriptor?.direction === 'desc' ? (
              <ArrowDown className="h-3.5 w-3.5" style={{ color: 'var(--gc-text-accent)' }} />
            ) : (
              <ArrowUpDown className="h-3.5 w-3.5 opacity-50 group-hover/hdr:opacity-100" />
            )}
            {sortRank !== null && sortRank > 0 && (
              <span
                className="rounded px-1 text-[10px] font-bold"
                style={{
                  backgroundColor: 'var(--gc-accent-soft)',
                  color: 'var(--gc-text-accent)',
                }}
              >
                {sortRank + 1}
              </span>
            )}
          </span>
        )}
      </button>

      <div className="relative flex items-center gap-0.5">
        {isFilterable && (
          <button
            type="button"
            aria-label={`Filter ${col.header}`}
            aria-expanded={filterOpen}
            onClick={(e) => {
              e.stopPropagation();
              setFilterOpen((prev) => !prev);
            }}
            className="rounded p-1 transition-colors"
            style={{
              color: activeFilter ? 'var(--gc-text-accent)' : 'var(--gc-text-muted)',
              backgroundColor: activeFilter ? 'var(--gc-accent-soft)' : 'transparent',
            }}
          >
            <Filter className="h-3 w-3" />
          </button>
        )}

        <button
          type="button"
          aria-label={`Pin options for ${col.header}`}
          onClick={(e) => {
            e.stopPropagation();
            const nextPin: PinPosition =
              metric.pinned === 'left' ? 'right' : metric.pinned === 'right' ? null : 'left';
            onPinColumn(col.id, nextPin);
          }}
          title={
            metric.pinned === 'left'
              ? 'Pinned left (click to pin right)'
              : metric.pinned === 'right'
                ? 'Pinned right (click to unpin)'
                : 'Unpinned (click to pin left)'
          }
          className="rounded p-1 opacity-60 transition-opacity hover:opacity-100"
          style={{
            color: metric.pinned ? 'var(--gc-text-accent)' : 'var(--gc-text-muted)',
          }}
        >
          <Pin className="h-3 w-3" />
        </button>

        {filterOpen && (
          <div
            role="dialog"
            aria-label={`${col.header} filter`}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-50 mt-1 w-56 rounded-lg border p-2.5 normal-case shadow-lg"
            style={{
              backgroundColor: 'var(--gc-bg-elevated)',
              borderColor: 'var(--gc-border-strong)',
              color: 'var(--gc-text-primary)',
              boxShadow: 'var(--gc-shadow-overlay)',
            }}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold">Filter {col.header}</span>
              <button
                type="button"
                aria-label="Close filter popover"
                onClick={() => setFilterOpen(false)}
                className="rounded p-0.5"
                style={{ color: 'var(--gc-text-muted)' }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {col.dataType === 'select' && col.options ? (
              <select
                aria-label={`Filter value for ${col.header}`}
                value={String(activeFilter?.value ?? '')}
                onChange={(e) => {
                  const val = e.target.value;
                  onSetFilter(
                    val ? { columnId: col.id, operator: 'equals', value: val } : null,
                    col.id,
                  );
                }}
                className="w-full rounded border px-2 py-1 text-xs"
                style={{
                  backgroundColor: 'var(--gc-bg-surface)',
                  borderColor: 'var(--gc-border-strong)',
                  color: 'var(--gc-text-primary)',
                }}
              >
                <option value="">All values</option>
                {col.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={col.dataType === 'number' || col.dataType === 'currency' ? 'number' : 'text'}
                aria-label={`Filter value for ${col.header}`}
                placeholder={
                  col.dataType === 'number' || col.dataType === 'currency'
                    ? 'Minimum value...'
                    : 'Contains...'
                }
                value={String(activeFilter?.value ?? '')}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === '') {
                    onSetFilter(null, col.id);
                    return;
                  }
                  if (col.dataType === 'number' || col.dataType === 'currency') {
                    onSetFilter({ columnId: col.id, operator: 'gte', value: Number(raw) }, col.id);
                  } else {
                    onSetFilter({ columnId: col.id, operator: 'contains', value: raw }, col.id);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setFilterOpen(false);
                  }
                }}
                className="w-full rounded border px-2 py-1 text-xs"
                style={{
                  backgroundColor: 'var(--gc-bg-surface)',
                  borderColor: 'var(--gc-border-strong)',
                  color: 'var(--gc-text-primary)',
                }}
              />
            )}

            {activeFilter && (
              <button
                type="button"
                onClick={() => {
                  onSetFilter(null, col.id);
                  setFilterOpen(false);
                }}
                className="mt-2 w-full rounded py-1 text-center text-xs font-medium"
                style={{
                  backgroundColor: 'var(--gc-bg-subtle)',
                  color: 'var(--gc-text-secondary)',
                }}
              >
                Clear column filter
              </button>
            )}
          </div>
        )}
      </div>

      <ColumnResizer
        columnId={col.id}
        columnHeader={col.header}
        currentWidth={metric.width}
        minWidth={col.minWidth}
        maxWidth={col.maxWidth}
        onResize={onResizeColumn}
      />
    </div>
  );
}

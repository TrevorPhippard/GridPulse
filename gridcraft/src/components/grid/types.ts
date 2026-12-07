import type { ReactNode } from 'react';
import type { ColumnDef, ColumnMetrics, RowId } from '@gridcraft/core';

export interface CellRenderContext<TData extends Record<string, unknown>> {
  row: TData;
  rowIndex: number;
  column: ColumnDef<TData>;
  value: unknown;
  isSelected: boolean;
  isFocused: boolean;
  isEditing: boolean;
}

export type CustomCellRenderer<TData extends Record<string, unknown>> = (
  ctx: CellRenderContext<TData>,
) => ReactNode;

export interface DataGridProps<TData extends Record<string, unknown>> {
  id?: string;
  ariaLabel: string;
  rows: readonly TData[];
  columns: readonly ColumnDef<TData>[];
  getRowId: (row: TData) => RowId;
  rowHeight?: number;
  headerHeight?: number;
  height?: number | string;
  overscanRows?: number;
  enableSelection?: boolean;
  renderCell?: Partial<Record<string, CustomCellRenderer<TData>>>;
  onDeleteSelected?: (selectedIds: readonly RowId[]) => Promise<boolean> | boolean;
  onOpenCommandPalette?: () => void;
  extraToolbarActions?: ReactNode;
}

export type { ColumnMetrics };

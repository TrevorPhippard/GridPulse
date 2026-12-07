export type RowId = string | number;

export type SortDirection = 'asc' | 'desc';

export type PinPosition = 'left' | 'right' | null;

export type CellDataType = 'text' | 'number' | 'currency' | 'select' | 'boolean' | 'date';

export type FilterOperator =
  | 'contains'
  | 'equals'
  | 'startsWith'
  | 'gt'
  | 'lt'
  | 'gte'
  | 'lte'
  | 'in';

export interface SortDescriptor {
  columnId: string;
  direction: SortDirection;
}

export interface ColumnFilter {
  columnId: string;
  operator: FilterOperator;
  value: unknown;
}

export interface SelectOption {
  label: string;
  value: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
}

export interface ColumnDef<TData extends Record<string, unknown>, TValue = unknown> {
  id: string;
  header: string;
  accessorKey: keyof TData & string;
  dataType?: CellDataType;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  pinned?: PinPosition;
  sortable?: boolean;
  filterable?: boolean;
  editable?: boolean;
  hidden?: boolean;
  options?: readonly SelectOption[];
  accessorFn?: (row: TData) => TValue;
  comparator?: (a: TData, b: TData) => number;
  validate?: (value: unknown, row: TData) => string | null;
}

export interface CellCoord {
  rowIndex: number;
  colIndex: number;
}

export interface EditingCellState {
  rowId: RowId;
  columnId: string;
  initialValue: unknown;
  draftValue: unknown;
  error: string | null;
}

export interface VirtualRange {
  startIndex: number;
  endIndex: number;
  overscanStartIndex: number;
  overscanEndIndex: number;
  offsetBefore: number;
  offsetAfter: number;
  totalSize: number;
}

export interface ColumnMetrics {
  column: ColumnDef<Record<string, unknown>>;
  index: number;
  width: number;
  left: number;
  pinned: PinPosition;
  pinnedOffset: number | undefined;
  isLastPinnedLeft: boolean;
  isFirstPinnedRight: boolean;
}

export interface GridSnapshot<TData extends Record<string, unknown>> {
  rawRows: readonly TData[];
  processedRows: readonly TData[];
  columns: readonly ColumnDef<TData>[];
  visibleColumns: readonly ColumnMetrics[];
  totalContentWidth: number;
  sorts: readonly SortDescriptor[];
  filters: readonly ColumnFilter[];
  globalQuery: string;
  selectedRowIds: ReadonlySet<RowId>;
  focusedCell: CellCoord;
  editingCell: EditingCellState | null;
  canUndo: boolean;
  canRedo: boolean;
  undoLabel: string | null;
  redoLabel: string | null;
  liveAnnouncement: string;
}

export interface GridCommand<TState> {
  readonly id: string;
  readonly label: string;
  readonly timestamp: number;
  execute(state: TState): TState;
  undo(state: TState): TState;
}

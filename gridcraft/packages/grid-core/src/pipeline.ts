import type { ColumnDef, ColumnFilter, SortDescriptor } from './types';

function extractValue<TData extends Record<string, unknown>>(
  row: TData,
  column: ColumnDef<TData>,
): unknown {
  return column.accessorFn ? column.accessorFn(row) : row[column.accessorKey];
}

function matchesFilter(cellValue: unknown, filter: ColumnFilter): boolean {
  const target = filter.value;
  if (target === undefined || target === null || target === '') {
    return true;
  }

  switch (filter.operator) {
    case 'contains': {
      return String(cellValue ?? '')
        .toLowerCase()
        .includes(String(target).toLowerCase());
    }
    case 'equals': {
      return String(cellValue ?? '').toLowerCase() === String(target).toLowerCase();
    }
    case 'startsWith': {
      return String(cellValue ?? '')
        .toLowerCase()
        .startsWith(String(target).toLowerCase());
    }
    case 'gt': {
      return Number(cellValue) > Number(target);
    }
    case 'lt': {
      return Number(cellValue) < Number(target);
    }
    case 'gte': {
      return Number(cellValue) >= Number(target);
    }
    case 'lte': {
      return Number(cellValue) <= Number(target);
    }
    case 'in': {
      if (!Array.isArray(target) || target.length === 0) return true;
      return target.map(String).includes(String(cellValue));
    }
    default:
      return true;
  }
}

export function applyRowPipeline<TData extends Record<string, unknown>>(
  rows: readonly TData[],
  columns: readonly ColumnDef<TData>[],
  filters: readonly ColumnFilter[],
  globalQuery: string,
  sorts: readonly SortDescriptor[],
): TData[] {
  const columnMap = new Map<string, ColumnDef<TData>>();
  for (const col of columns) {
    columnMap.set(col.id, col);
  }

  const normalizedQuery = globalQuery.trim().toLowerCase();
  const searchableColumns = columns.filter((c) => !c.hidden && c.filterable !== false);

  let result: TData[];

  if (filters.length === 0 && normalizedQuery.length === 0) {
    result = rows.slice();
  } else {
    result = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;

      let passesColumnFilters = true;
      for (let f = 0; f < filters.length; f++) {
        const filter = filters[f]!;
        const col = columnMap.get(filter.columnId);
        if (!col) continue;
        const val = extractValue(row, col);
        if (!matchesFilter(val, filter)) {
          passesColumnFilters = false;
          break;
        }
      }
      if (!passesColumnFilters) continue;

      if (normalizedQuery.length > 0) {
        let passesGlobal = false;
        for (let c = 0; c < searchableColumns.length; c++) {
          const col = searchableColumns[c]!;
          const val = extractValue(row, col);
          if (val !== null && val !== undefined && String(val).toLowerCase().includes(normalizedQuery)) {
            passesGlobal = true;
            break;
          }
        }
        if (!passesGlobal) continue;
      }

      result.push(row);
    }
  }

  if (sorts.length === 0) {
    return result;
  }

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  result.sort((a, b) => {
    for (let i = 0; i < sorts.length; i++) {
      const sort = sorts[i]!;
      const col = columnMap.get(sort.columnId);
      if (!col) continue;

      const multiplier = sort.direction === 'asc' ? 1 : -1;

      if (col.comparator) {
        const custom = col.comparator(a, b);
        if (custom !== 0) return custom * multiplier;
        continue;
      }

      const valA = extractValue(a, col);
      const valB = extractValue(b, col);

      if (valA === valB) continue;
      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;

      if (typeof valA === 'number' && typeof valB === 'number') {
        if (valA !== valB) return (valA - valB) * multiplier;
        continue;
      }

      if (typeof valA === 'boolean' && typeof valB === 'boolean') {
        if (valA !== valB) return (valA ? 1 : -1) * multiplier;
        continue;
      }

      const cmp = collator.compare(String(valA), String(valB));
      if (cmp !== 0) return cmp * multiplier;
    }
    return 0;
  });

  return result;
}

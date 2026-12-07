import React from 'react';
import { render } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { describe, expect, it } from 'vitest';
import { DataGrid } from '../components/grid';
import type { ColumnDef } from '@gridcraft/core';
import { ConfirmDialog, OverlayProvider } from '../overlays';

interface ItemRow {
  id: string;
  name: string;
  amount: number;
  [key: string]: unknown;
}

const rows: ItemRow[] = [
  { id: '1', name: 'Alpha Corp', amount: 12000 },
  { id: '2', name: 'Beta LLC', amount: 24500 },
];

const columns: ColumnDef<ItemRow>[] = [
  { id: 'id', header: 'ID', accessorKey: 'id', pinned: 'left', editable: false },
  { id: 'name', header: 'Name', accessorKey: 'name' },
  { id: 'amount', header: 'Amount', accessorKey: 'amount', dataType: 'currency' },
];

describe('WCAG Accessibility (vitest-axe)', () => {
  it('renders DataGrid with zero axe accessibility violations', async () => {
    const { container } = render(
      <DataGrid
        ariaLabel="Test accounts grid"
        rows={rows}
        columns={columns}
        getRowId={(r) => r.id}
        height={320}
      />,
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('renders OverlayProvider and ConfirmDialog with zero axe violations', async () => {
    const { container } = render(
      <OverlayProvider>
        <ConfirmDialog
          props={{
            title: 'Confirm deletion',
            message: 'Are you sure you want to remove this record?',
            destructive: true,
          }}
          resolve={() => {}}
          dismiss={() => {}}
        />
      </OverlayProvider>,
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

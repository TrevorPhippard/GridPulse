import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Moon, Palette, Sun } from 'lucide-react';
import type { ColumnDef } from '@gridcraft/core';
import { DataGrid, type CustomCellRenderer } from './components/grid';
import { generateEnterpriseDataset, type EnterpriseAccountRow } from './data/generateDataset';
import {
  CommandPalette,
  ConfirmDialog,
  modals,
  OverlayProvider,
  toasts,
  type CommandItem,
} from './overlays';

export type ThemeMode = 'light' | 'dark' | 'high-contrast';

const DATASET_SIZES = [1_000, 10_000, 50_000] as const;

function getStatusBadgeStyle(status: string): React.CSSProperties {
  switch (status) {
    case 'Active':
    case 'Expansion':
      return {
        backgroundColor: 'var(--gc-status-success-bg)',
        color: 'var(--gc-status-success-fg)',
      };
    case 'At Risk':
      return {
        backgroundColor: 'var(--gc-status-danger-bg)',
        color: 'var(--gc-status-danger-fg)',
      };
    default:
      return {
        backgroundColor: 'var(--gc-status-warning-bg)',
        color: 'var(--gc-status-warning-fg)',
      };
  }
}

export function App(): React.ReactElement {
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [datasetSize, setDatasetSize] = useState<number>(50_000);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const rows = useMemo(() => generateEnterpriseDataset(datasetSize), [datasetSize]);

  const columns = useMemo<ColumnDef<EnterpriseAccountRow>[]>(
    () => [
      {
        id: 'id',
        header: 'Account ID',
        accessorKey: 'id',
        dataType: 'text',
        width: 132,
        minWidth: 100,
        pinned: 'left',
        editable: false,
      },
      {
        id: 'companyName',
        header: 'Company',
        accessorKey: 'companyName',
        dataType: 'text',
        width: 220,
        minWidth: 140,
        pinned: 'left',
        validate: (val) =>
          String(val ?? '').trim().length === 0 ? 'Company name cannot be empty' : null,
      },
      {
        id: 'status',
        header: 'Status',
        accessorKey: 'status',
        dataType: 'select',
        width: 140,
        minWidth: 110,
        options: [
          { label: 'Active', value: 'Active', tone: 'success' },
          { label: 'Expansion', value: 'Expansion', tone: 'success' },
          { label: 'Onboarding', value: 'Onboarding', tone: 'warning' },
          { label: 'At Risk', value: 'At Risk', tone: 'danger' },
        ],
      },
      {
        id: 'tier',
        header: 'Tier',
        accessorKey: 'tier',
        dataType: 'select',
        width: 140,
        minWidth: 110,
        options: [
          { label: 'Enterprise', value: 'Enterprise' },
          { label: 'Growth', value: 'Growth' },
          { label: 'Mid-Market', value: 'Mid-Market' },
          { label: 'Startup', value: 'Startup' },
        ],
      },
      {
        id: 'arr',
        header: 'ARR',
        accessorKey: 'arr',
        dataType: 'currency',
        width: 145,
        minWidth: 110,
        validate: (val) =>
          typeof val !== 'number' || Number.isNaN(val) || val < 0
            ? 'ARR must be a non-negative number'
            : null,
      },
      {
        id: 'seats',
        header: 'Seats',
        accessorKey: 'seats',
        dataType: 'number',
        width: 115,
        minWidth: 90,
        validate: (val) =>
          typeof val !== 'number' || !Number.isInteger(val) || val < 1
            ? 'Seats must be a whole number >= 1'
            : null,
      },
      {
        id: 'healthScore',
        header: 'Health',
        accessorKey: 'healthScore',
        dataType: 'number',
        width: 120,
        minWidth: 95,
        validate: (val) =>
          typeof val !== 'number' || val < 0 || val > 100
            ? 'Health score must be between 0 and 100'
            : null,
      },
      {
        id: 'netRetentionPct',
        header: 'NRR %',
        accessorKey: 'netRetentionPct',
        dataType: 'number',
        width: 115,
        minWidth: 90,
      },
      {
        id: 'region',
        header: 'Region',
        accessorKey: 'region',
        dataType: 'text',
        width: 155,
        minWidth: 120,
      },
      {
        id: 'owner',
        header: 'Account Owner',
        accessorKey: 'owner',
        dataType: 'text',
        width: 170,
        minWidth: 130,
        pinned: 'right',
      },
      {
        id: 'renewalQuarter',
        header: 'Renewal',
        accessorKey: 'renewalQuarter',
        dataType: 'text',
        width: 125,
        minWidth: 100,
      },
    ],
    [],
  );

  const customRenderers = useMemo<Partial<Record<string, CustomCellRenderer<EnterpriseAccountRow>>>>(
    () => ({
      status: ({ value }) => {
        const label = String(value ?? '');
        return (
          <span
            style={getStatusBadgeStyle(label)}
            className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold"
          >
            {label}
          </span>
        );
      },
      healthScore: ({ value }) => {
        const score = Number(value ?? 0);
        const barColor =
          score >= 70
            ? 'var(--gc-status-success-fg)'
            : score >= 45
              ? 'var(--gc-status-warning-fg)'
              : 'var(--gc-status-danger-fg)';
        return (
          <div className="flex w-full items-center gap-2">
            <div
              className="h-2 flex-1 overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--gc-bg-subtle)' }}
            >
              <div
                style={{
                  width: `${Math.max(0, Math.min(100, score))}%`,
                  backgroundColor: barColor,
                }}
                className="h-full rounded-full"
              />
            </div>
            <span className="w-7 text-right text-xs font-medium tabular-nums">{score}</span>
          </div>
        );
      },
    }),
    [],
  );

  const handleDeleteSelected = useCallback(async (ids: readonly (string | number)[]) => {
    const confirmed = await modals.open(ConfirmDialog, {
      title: `Delete ${ids.length} selected account${ids.length === 1 ? '' : 's'}?`,
      message:
        'This action removes the selected records from the active grid state. You can restore them with Undo (Ctrl/Cmd+Z).',
      confirmLabel: 'Delete rows',
      cancelLabel: 'Keep rows',
      destructive: true,
    });

    if (confirmed) {
      toasts.push({
        title: `Deleted ${ids.length} account${ids.length === 1 ? '' : 's'}`,
        description: 'Press Cmd/Ctrl+Z or click Undo to revert.',
        tone: 'warning',
      });
    }
    return confirmed;
  }, []);

  const openCommandPalette = useCallback(async () => {
    const commands: CommandItem[] = [
      {
        id: 'theme-light',
        label: 'Switch to Light Theme',
        category: 'Appearance',
        keywords: ['theme', 'light', 'bright'],
        action: () => {
          setTheme('light');
          toasts.push({ title: 'Light theme active', tone: 'info' });
        },
      },
      {
        id: 'theme-dark',
        label: 'Switch to Dark Theme',
        category: 'Appearance',
        keywords: ['theme', 'dark', 'night'],
        action: () => {
          setTheme('dark');
          toasts.push({ title: 'Dark theme active', tone: 'info' });
        },
      },
      {
        id: 'theme-hc',
        label: 'Switch to High-Contrast Theme',
        category: 'Accessibility',
        keywords: ['theme', 'contrast', 'a11y', 'wcag'],
        action: () => {
          setTheme('high-contrast');
          toasts.push({ title: 'High-contrast theme active', tone: 'info' });
        },
      },
      {
        id: 'dataset-50k',
        label: 'Load 50,000 Rows Benchmark Dataset',
        category: 'Dataset',
        keywords: ['50k', 'rows', 'benchmark', 'performance'],
        action: () => {
          setDatasetSize(50_000);
          toasts.push({ title: 'Loaded 50,000 rows', tone: 'success' });
        },
      },
      {
        id: 'dataset-10k',
        label: 'Load 10,000 Rows Dataset',
        category: 'Dataset',
        keywords: ['10k', 'rows'],
        action: () => {
          setDatasetSize(10_000);
          toasts.push({ title: 'Loaded 10,000 rows', tone: 'success' });
        },
      },
      {
        id: 'reset-url',
        label: 'Reset URL Query Parameters',
        category: 'Navigation',
        keywords: ['url', 'params', 'reset', 'state'],
        action: () => {
          window.history.replaceState(window.history.state, '', window.location.pathname);
          toasts.push({ title: 'Cleared URL state parameters', tone: 'info' });
        },
      },
    ];

    await modals.open(CommandPalette, { commands });
  }, []);

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        void openCommandPalette();
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [openCommandPalette]);

  return (
    <OverlayProvider>
      <div
        className="min-h-screen px-4 py-6 sm:px-6"
        style={{
          backgroundColor: 'var(--gc-bg-canvas)',
          color: 'var(--gc-text-primary)',
        }}
      >
        <div className="mx-auto max-w-7xl space-y-4">
          <header
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border px-5 py-4"
            style={{
              backgroundColor: 'var(--gc-bg-surface)',
              borderColor: 'var(--gc-border-strong)',
            }}
          >
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight">GridCraft</h1>
                <span
                  className="rounded-md px-2 py-0.5 font-mono text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--gc-accent-soft)',
                    color: 'var(--gc-text-accent)',
                  }}
                >
                  @gridcraft/core
                </span>
              </div>
              <p className="mt-1 text-xs" style={{ color: 'var(--gc-text-secondary)' }}>
                Headless-first virtualized data grid with WAI-ARIA roving navigation, undo/redo
                history, inline editors, and URL state sync.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 rounded-lg border p-1" style={{ borderColor: 'var(--gc-border-strong)' }}>
                {DATASET_SIZES.map((size) => {
                  const active = datasetSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setDatasetSize(size)}
                      className="rounded-md px-2.5 py-1 text-xs font-medium tabular-nums"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--gc-accent-primary)',
                              color: 'var(--gc-text-inverse)',
                            }
                          : { color: 'var(--gc-text-secondary)' }
                      }
                    >
                      {(size / 1000).toFixed(0)}k rows
                    </button>
                  );
                })}
              </div>

              <div
                role="group"
                aria-label="Color theme"
                className="flex items-center gap-1 rounded-lg border p-1"
                style={{ borderColor: 'var(--gc-border-strong)' }}
              >
                <button
                  type="button"
                  aria-pressed={theme === 'light'}
                  onClick={() => setTheme('light')}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium"
                  style={
                    theme === 'light'
                      ? {
                          backgroundColor: 'var(--gc-accent-primary)',
                          color: 'var(--gc-text-inverse)',
                        }
                      : { color: 'var(--gc-text-secondary)' }
                  }
                >
                  <Sun className="h-3.5 w-3.5" />
                  Light
                </button>
                <button
                  type="button"
                  aria-pressed={theme === 'dark'}
                  onClick={() => setTheme('dark')}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium"
                  style={
                    theme === 'dark'
                      ? {
                          backgroundColor: 'var(--gc-accent-primary)',
                          color: 'var(--gc-text-inverse)',
                        }
                      : { color: 'var(--gc-text-secondary)' }
                  }
                >
                  <Moon className="h-3.5 w-3.5" />
                  Dark
                </button>
                <button
                  type="button"
                  aria-pressed={theme === 'high-contrast'}
                  onClick={() => setTheme('high-contrast')}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium"
                  style={
                    theme === 'high-contrast'
                      ? {
                          backgroundColor: 'var(--gc-accent-primary)',
                          color: 'var(--gc-text-inverse)',
                        }
                      : { color: 'var(--gc-text-secondary)' }
                  }
                >
                  <Palette className="h-3.5 w-3.5" />
                  High Contrast
                </button>
              </div>
            </div>
          </header>

          <DataGrid
            ariaLabel="Enterprise revenue accounts grid"
            rows={rows}
            columns={columns}
            getRowId={(r) => r.id}
            height={580}
            renderCell={customRenderers}
            onDeleteSelected={handleDeleteSelected}
            onOpenCommandPalette={() => void openCommandPalette()}
          />
        </div>
      </div>
    </OverlayProvider>
  );
}

export default App;

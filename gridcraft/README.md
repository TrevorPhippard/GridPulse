# GridCraft

A **Headless-First Accessible Data Grid & Command-Driven Workspace** built with **React 19.3**, **TypeScript (`strict: true`)**, **Vite**, and **Tailwind CSS** using semantic CSS custom properties—without relying on heavy third-party data grid libraries.

---

## Quick Start with `setup.sh`

```bash
chmod +x setup.sh
./setup.sh
```

Optional environment flags for `./setup.sh`:
- `RUN_TESTS=1 ./setup.sh` — runs Vitest unit + `vitest-axe` accessibility tests before starting the dev server.
- `RUN_E2E=1 ./setup.sh` — runs Playwright E2E tests before starting the dev server.
- `FORCE_INSTALL=1 ./setup.sh` — forces a fresh `npm install`.

---

## 1. Headless Architecture

- **`@gridcraft/core` (`packages/grid-core`)**: Framework-agnostic state engine (`GridEngine`), bounded undo/redo command stack (`CommandHistory`), $O(1)$ fixed-row and horizontal-column virtualizer (`virtualizer.ts`), sorting/filtering pipeline (`pipeline.ts`), and keyboard intent resolver (`keyboard.ts`).
- **`src/components/grid`**: Accessible React 19 UI layer (`DataGrid`, `GridHeaderCell`, `GridRow`, `GridCell`, `ColumnResizer`, `InlineCellEditor`, `GridToolbar`) subscribed via `useSyncExternalStore`, paired with `useUrlGridSync`.
- **`src/overlays`**: Promise-based modal/dialog queue (`modals.open(...)`), toast notifications (`toasts.push(...)`), `ConfirmDialog`, and `CommandPalette` (`Cmd/Ctrl+K`).

---

## 2. Keyboard Accessibility Matrix

| Key / Shortcut | Context | Behavior |
| --- | --- | --- |
| `ArrowUp/Down/Left/Right` | Grid cell focused | Move active cell focus within bounds and scroll cell into view |
| `Ctrl/Cmd + ArrowUp/Down/Left/Right` | Grid cell focused | Jump to first/last row or first/last column |
| `Home` / `End` | Grid cell focused | Jump to first/last column in current row |
| `PageUp` / `PageDown` | Grid cell focused | Jump vertically by one viewport page |
| `Enter` / `F2` | Editable cell focused | Start inline editing |
| `Enter` | Inline editor active | Validate and commit edit to undo stack |
| `Escape` | Editor / Modal active | Cancel edit or dismiss active modal |
| `Shift + Space` | Grid cell focused | Toggle row selection |
| `Ctrl/Cmd + A` | Grid focused | Toggle select-all across filtered rows |
| `Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z` | Grid focused | Undo / Redo last command |
| `Ctrl/Cmd + K` | Workspace | Open Command Palette |

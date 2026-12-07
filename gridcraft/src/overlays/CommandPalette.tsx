import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search, X } from 'lucide-react';
import type { ModalComponentProps } from './types';

export interface CommandItem {
  id: string;
  label: string;
  category: string;
  shortcut?: string;
  keywords?: readonly string[];
  action: () => void | Promise<void>;
}

export interface CommandPaletteProps {
  commands: readonly CommandItem[];
  placeholder?: string;
}

export const CommandPalette: React.FC<
  ModalComponentProps<CommandPaletteProps, string | null>
> = ({ props, resolve }) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return props.commands;
    return props.commands.filter((cmd) => {
      const haystack = [
        cmd.label,
        cmd.category,
        cmd.shortcut ?? '',
        ...(cmd.keywords ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [props.commands, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const executeCommand = async (cmd: CommandItem) => {
    resolve(cmd.id);
    await cmd.action();
  };

  const handleKeyDown = async (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filtered.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = filtered[activeIndex];
      if (chosen) {
        await executeCommand(chosen);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onKeyDown={handleKeyDown}
      className="w-full max-w-lg overflow-hidden rounded-xl border"
      style={{
        backgroundColor: 'var(--gc-bg-elevated)',
        borderColor: 'var(--gc-border-strong)',
        color: 'var(--gc-text-primary)',
        boxShadow: 'var(--gc-shadow-overlay)',
      }}
    >
      <div
        className="flex items-center gap-2.5 border-b px-3.5 py-2.5"
        style={{ borderColor: 'var(--gc-border-subtle)' }}
      >
        <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--gc-text-muted)' }} />
        <input
          ref={inputRef}
          type="text"
          aria-label="Search commands"
          placeholder={props.placeholder ?? 'Type a command or action...'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 bg-transparent text-sm focus:outline-none"
          style={{ color: 'var(--gc-text-primary)' }}
        />
        <button
          type="button"
          aria-label="Close command palette"
          onClick={() => resolve(null)}
          className="rounded p-1"
          style={{ color: 'var(--gc-text-muted)' }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div role="listbox" aria-label="Available commands" className="max-h-72 overflow-y-auto p-1.5">
        {filtered.length === 0 ? (
          <div
            className="py-8 text-center text-xs"
            style={{ color: 'var(--gc-text-muted)' }}
          >
            No matching commands for &ldquo;{query}&rdquo;.
          </div>
        ) : (
          filtered.map((cmd, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={cmd.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => void executeCommand(cmd)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors"
                style={{
                  backgroundColor: isSelected ? 'var(--gc-accent-soft)' : 'transparent',
                  color: isSelected ? 'var(--gc-text-accent)' : 'var(--gc-text-primary)',
                }}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{cmd.label}</div>
                  <div className="text-[11px]" style={{ color: 'var(--gc-text-muted)' }}>
                    {cmd.category}
                  </div>
                </div>
                <div className="ml-3 flex shrink-0 items-center gap-2">
                  {cmd.shortcut && (
                    <kbd
                      className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
                      style={{
                        borderColor: 'var(--gc-border-strong)',
                        backgroundColor: 'var(--gc-bg-surface)',
                        color: 'var(--gc-text-secondary)',
                      }}
                    >
                      {cmd.shortcut}
                    </kbd>
                  )}
                  {isSelected && <CornerDownLeft className="h-3.5 w-3.5" />}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

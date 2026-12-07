import React, { useEffect, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { ModalComponentProps } from './types';

export interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

export const ConfirmDialog: React.FC<ModalComponentProps<ConfirmDialogProps, boolean>> = ({
  props,
  resolve,
  dismiss,
}) => {
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    cancelBtnRef.current?.focus();
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gc-confirm-title"
      aria-describedby="gc-confirm-desc"
      className="w-full max-w-md rounded-xl border p-5"
      style={{
        backgroundColor: 'var(--gc-bg-elevated)',
        borderColor: 'var(--gc-border-strong)',
        color: 'var(--gc-text-primary)',
        boxShadow: 'var(--gc-shadow-overlay)',
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {props.destructive && (
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{
                backgroundColor: 'var(--gc-status-danger-bg)',
                color: 'var(--gc-status-danger-fg)',
              }}
            >
              <AlertTriangle className="h-5 w-5" />
            </span>
          )}
          <h2 id="gc-confirm-title" className="text-base font-semibold">
            {props.title}
          </h2>
        </div>

        <button
          type="button"
          aria-label="Close dialog"
          onClick={() => dismiss(new Error('Dialog closed'))}
          className="rounded-md p-1"
          style={{ color: 'var(--gc-text-muted)' }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p
        id="gc-confirm-desc"
        className="mt-3 text-sm leading-relaxed"
        style={{ color: 'var(--gc-text-secondary)' }}
      >
        {props.message}
      </p>

      <div className="mt-6 flex items-center justify-end gap-2.5">
        <button
          ref={cancelBtnRef}
          type="button"
          onClick={() => resolve(false)}
          className="h-9 rounded-lg border px-4 text-sm font-medium"
          style={{
            borderColor: 'var(--gc-border-strong)',
            backgroundColor: 'var(--gc-bg-surface)',
            color: 'var(--gc-text-primary)',
          }}
        >
          {props.cancelLabel ?? 'Cancel'}
        </button>

        <button
          type="button"
          onClick={() => resolve(true)}
          className="h-9 rounded-lg px-4 text-sm font-semibold"
          style={
            props.destructive
              ? {
                  backgroundColor: 'var(--gc-status-danger-fg)',
                  color: 'var(--gc-text-inverse)',
                }
              : {
                  backgroundColor: 'var(--gc-accent-primary)',
                  color: 'var(--gc-text-inverse)',
                }
          }
        >
          {props.confirmLabel ?? 'Confirm'}
        </button>
      </div>
    </div>
  );
};

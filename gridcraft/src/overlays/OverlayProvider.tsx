import React, { useEffect, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import { modals } from './modal-manager';
import { toasts } from './toast-manager';
import type { ToastTone } from './types';

function getToastStyles(tone: ToastTone): React.CSSProperties {
  switch (tone) {
    case 'success':
      return {
        backgroundColor: 'var(--gc-status-success-bg)',
        color: 'var(--gc-status-success-fg)',
        borderColor: 'var(--gc-status-success-fg)',
      };
    case 'warning':
      return {
        backgroundColor: 'var(--gc-status-warning-bg)',
        color: 'var(--gc-status-warning-fg)',
        borderColor: 'var(--gc-status-warning-fg)',
      };
    case 'danger':
      return {
        backgroundColor: 'var(--gc-status-danger-bg)',
        color: 'var(--gc-status-danger-fg)',
        borderColor: 'var(--gc-status-danger-fg)',
      };
    default:
      return {
        backgroundColor: 'var(--gc-bg-elevated)',
        color: 'var(--gc-text-primary)',
        borderColor: 'var(--gc-border-strong)',
      };
  }
}

export const OverlayProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queue = useSyncExternalStore(modals.subscribe, modals.getSnapshot, modals.getSnapshot);
  const toastList = useSyncExternalStore(toasts.subscribe, toasts.getSnapshot, toasts.getSnapshot);

  const activeEntry = queue[0] ?? null;

  useEffect(() => {
    if (!activeEntry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        activeEntry.reject(new Error('Modal escaped'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeEntry]);

  return (
    <>
      {children}

      {activeEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgb(2 6 23 / 0.55)' }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              activeEntry.reject(new Error('Backdrop dismissed'));
            }
          }}
        >
          <activeEntry.component
            key={activeEntry.id}
            props={activeEntry.props}
            resolve={activeEntry.resolve}
            dismiss={activeEntry.reject}
          />
          {queue.length > 1 && (
            <div
              className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-full border px-3 py-1 text-xs font-medium"
              style={{
                backgroundColor: 'var(--gc-bg-elevated)',
                borderColor: 'var(--gc-border-strong)',
                color: 'var(--gc-text-secondary)',
              }}
            >
              {queue.length - 1} more dialog{queue.length - 1 === 1 ? '' : 's'} queued
            </div>
          )}
        </div>
      )}

      {toastList.length > 0 && (
        <div
          aria-live="polite"
          aria-label="Notifications"
          className="pointer-events-none fixed right-4 bottom-4 z-50 flex max-w-sm flex-col gap-2"
        >
          {toastList.map((item) => (
            <div
              key={item.id}
              role="status"
              style={getToastStyles(item.tone)}
              className="pointer-events-auto flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 shadow-lg"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold">{item.title}</div>
                {item.description && (
                  <div className="mt-0.5 text-xs opacity-90">{item.description}</div>
                )}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => toasts.dismiss(item.id)}
                className="rounded p-0.5 opacity-75 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
};

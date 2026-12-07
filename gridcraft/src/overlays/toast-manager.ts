import type { ToastItem, ToastTone } from './types';

export type ToastListener = (toasts: readonly ToastItem[]) => void;

export interface PushToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
}

export class ToastManager {
  private toasts: ToastItem[] = [];
  private listeners = new Set<ToastListener>();
  private timers = new Map<string, number>();
  private counter = 0;

  public subscribe = (listener: ToastListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): readonly ToastItem[] => {
    return this.toasts;
  };

  private emit(): void {
    const snapshot = this.toasts.slice();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  public push(input: PushToastInput): string {
    const id = `toast-${++this.counter}`;
    const durationMs = input.durationMs ?? 3600;
    const item: ToastItem = {
      id,
      title: input.title,
      description: input.description,
      tone: input.tone ?? 'info',
      durationMs,
    };

    this.toasts = [...this.toasts, item];
    this.emit();

    if (typeof window !== 'undefined' && durationMs > 0) {
      const timerId = window.setTimeout(() => {
        this.dismiss(id);
      }, durationMs);
      this.timers.set(id, timerId);
    }

    return id;
  }

  public dismiss(id: string): void {
    const timer = this.timers.get(id);
    if (timer !== undefined && typeof window !== 'undefined') {
      window.clearTimeout(timer);
      this.timers.delete(id);
    }
    const next = this.toasts.filter((t) => t.id !== id);
    if (next.length !== this.toasts.length) {
      this.toasts = next;
      this.emit();
    }
  }

  public clear(): void {
    if (typeof window !== 'undefined') {
      for (const timer of this.timers.values()) {
        window.clearTimeout(timer);
      }
    }
    this.timers.clear();
    this.toasts = [];
    this.emit();
  }
}

export const toasts = new ToastManager();

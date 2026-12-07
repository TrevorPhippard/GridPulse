import type { ModalComponent, QueuedModalEntry } from './types';

export type ModalQueueListener = (queue: readonly QueuedModalEntry[]) => void;

export class ModalManager {
  private queue: QueuedModalEntry[] = [];
  private listeners = new Set<ModalQueueListener>();
  private counter = 0;

  public subscribe = (listener: ModalQueueListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): readonly QueuedModalEntry[] => {
    return this.queue;
  };

  private emit(): void {
    const snapshot = this.queue.slice();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  public open<TProps extends Record<string, unknown>, TResult>(
    component: ModalComponent<TProps, TResult>,
    props: TProps,
  ): Promise<TResult> {
    const id = `modal-${++this.counter}`;

    return new Promise<TResult>((resolve, reject) => {
      const entry: QueuedModalEntry = {
        id,
        component,
        props: props as Record<string, unknown>,
        resolve: (val: unknown) => {
          this.removeById(id);
          resolve(val as TResult);
        },
        reject: (err?: unknown) => {
          this.removeById(id);
          reject(err);
        },
      };

      this.queue = [...this.queue, entry];
      this.emit();
    });
  }

  public dismissActive(reason?: unknown): void {
    const active = this.queue[0];
    if (!active) return;
    active.reject(reason ?? new Error('Modal dismissed'));
  }

  public clearAll(reason?: unknown): void {
    const current = this.queue.slice();
    this.queue = [];
    this.emit();
    for (const entry of current) {
      entry.reject(reason ?? new Error('Modal queue cleared'));
    }
  }

  private removeById(id: string): void {
    this.queue = this.queue.filter((item) => item.id !== id);
    this.emit();
  }
}

export const modals = new ModalManager();

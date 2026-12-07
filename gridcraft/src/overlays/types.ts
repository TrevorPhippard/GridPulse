import type React from 'react';

export interface ModalComponentProps<TProps, TResult> {
  props: TProps;
  resolve: (result: TResult) => void;
  dismiss: (reason?: unknown) => void;
}

export type ModalComponent<TProps, TResult> = React.ComponentType<
  ModalComponentProps<TProps, TResult>
>;

export interface QueuedModalEntry {
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: ModalComponent<any, any>;
  props: Record<string, unknown>;
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}

export type ToastTone = 'info' | 'success' | 'warning' | 'danger';

export interface ToastItem {
  id: string;
  title: string;
  description?: string | undefined;
  tone: ToastTone;
  durationMs: number;
}

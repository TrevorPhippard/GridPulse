import type { GridCommand } from './types';

export interface CommandHistoryOptions {
  maxDepth?: number;
}

export class CommandHistory<TState> {
  private undoStack: GridCommand<TState>[] = [];
  private redoStack: GridCommand<TState>[] = [];
  private readonly maxDepth: number;

  constructor(options: CommandHistoryOptions = {}) {
    this.maxDepth = options.maxDepth ?? 100;
  }

  public execute(command: GridCommand<TState>, currentState: TState): TState {
    const nextState = command.execute(currentState);
    this.undoStack.push(command);
    if (this.undoStack.length > this.maxDepth) {
      this.undoStack.shift();
    }
    this.redoStack = [];
    return nextState;
  }

  public undo(currentState: TState): { state: TState; command: GridCommand<TState> | null } {
    const command = this.undoStack.pop();
    if (!command) {
      return { state: currentState, command: null };
    }
    const previousState = command.undo(currentState);
    this.redoStack.push(command);
    return { state: previousState, command };
  }

  public redo(currentState: TState): { state: TState; command: GridCommand<TState> | null } {
    const command = this.redoStack.pop();
    if (!command) {
      return { state: currentState, command: null };
    }
    const nextState = command.execute(currentState);
    this.undoStack.push(command);
    return { state: nextState, command };
  }

  public get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  public get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  public get peekUndo(): GridCommand<TState> | null {
    return this.undoStack[this.undoStack.length - 1] ?? null;
  }

  public get peekRedo(): GridCommand<TState> | null {
    return this.redoStack[this.redoStack.length - 1] ?? null;
  }

  public get depth(): { undo: number; redo: number } {
    return { undo: this.undoStack.length, redo: this.redoStack.length };
  }

  public clear(): void {
    this.undoStack = [];
    this.redoStack = [];
  }
}

import type { SavedSpreadsheet, SpreadsheetDocument } from "./document";

export class SpreadsheetSaveError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
  ) {
    super(message);
  }
}

type SaveState = {
  dirty: boolean;
  saving: boolean;
  error: string | null;
  file?: SavedSpreadsheet;
};

/** Serializes cloud revisions, debounces edits, and retains dirty state until the latest edit is acknowledged. */
export class SpreadsheetAutosave {
  private state: SaveState;
  private listeners = new Set<() => void>();
  private generation = 0;
  private enabled = false;
  private blocked = false;
  private disposed = false;
  private attempts = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private maxTimer?: ReturnType<typeof setTimeout>;
  private pending?: Promise<boolean>;
  constructor(
    private options: {
      file?: SavedSpreadsheet;
      capture: () => Promise<SpreadsheetDocument>;
      persist: (
        document: SpreadsheetDocument,
        file?: SavedSpreadsheet,
      ) => Promise<SavedSpreadsheet>;
      onSaved: (file: SavedSpreadsheet) => void;
      onError: (message: string) => void;
    },
  ) {
    this.state = {
      dirty: !options.file,
      saving: false,
      error: null,
      file: options.file,
    };
  }
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private update(patch: Partial<SaveState>) {
    this.state = { ...this.state, ...patch };
    if (!this.disposed) this.listeners.forEach((listener) => listener());
  }
  private clearTimers() {
    clearTimeout(this.timer);
    clearTimeout(this.maxTimer);
    this.maxTimer = undefined;
  }
  private schedule(delay = 1500, retry = false) {
    clearTimeout(this.timer);
    if (
      this.enabled &&
      !this.blocked &&
      !this.disposed &&
      this.state.dirty &&
      this.generation > 0
    ) {
      if (!retry && !this.maxTimer)
        this.maxTimer = setTimeout(() => {
          this.maxTimer = undefined;
          void this.flush();
        }, 5000);
      this.timer = setTimeout(() => {
        void this.flush();
      }, delay);
    } else this.clearTimers();
  }
  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    this.schedule();
  }
  changed = () => {
    this.generation++;
    this.update({ dirty: true });
    this.schedule();
  };
  hasChanges = () => this.state.dirty && this.generation > 0;

  /** Explicit saves and navigation share the in-flight operation instead of racing its revision. */
  flush = (): Promise<boolean> => {
    this.clearTimers();
    if (this.pending) return this.pending;
    if (!this.state.dirty) return Promise.resolve(true);
    if (this.disposed) return Promise.resolve(false);
    this.pending = this.perform().finally(() => {
      this.pending = undefined;
    });
    return this.pending;
  };
  private async perform() {
    this.update({ saving: true });
    try {
      do {
        const document = await this.options.capture();
        const captured = this.generation;
        const file = await this.options.persist(document, this.state.file);
        this.attempts = 0;
        this.blocked = false;
        this.update({ file, dirty: this.generation !== captured, error: null });
        if (!this.state.dirty) this.clearTimers();
        if (!this.disposed) this.options.onSaved(file);
      } while (this.state.dirty && !this.disposed);
      return !this.state.dirty;
    } catch (cause) {
      const error =
        cause instanceof Error
          ? cause.message
          : "Could not save your spreadsheet.";
      this.blocked = cause instanceof SpreadsheetSaveError && !cause.retryable;
      if (!this.disposed && error !== this.state.error)
        this.options.onError(error);
      this.update({ error, dirty: true });
      this.clearTimers();
      this.schedule(
        Math.min(30_000, 2000 * 2 ** Math.min(this.attempts++, 4)),
        true,
      );
      return false;
    } finally {
      this.update({ saving: false });
    }
  }
  reconnect = () => {
    if (this.enabled && !this.blocked && this.hasChanges()) void this.flush();
  };
  resume() {
    this.disposed = false;
    this.schedule();
  }
  dispose() {
    this.disposed = true;
    this.clearTimers();
    this.listeners.clear();
  }
}

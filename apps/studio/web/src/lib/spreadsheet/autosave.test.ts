import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SpreadsheetAutosave, SpreadsheetSaveError } from "./autosave";
import type { SavedSpreadsheet, SpreadsheetDocument } from "./document";
const document = {} as SpreadsheetDocument;
const initial = { id: "file", name: "Budget", revision: "revision-1" };
const pending = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};
let saves: SpreadsheetAutosave[] = [];
function setup() {
  const persist = vi.fn<
    (
      document: SpreadsheetDocument,
      file?: SavedSpreadsheet,
    ) => Promise<SavedSpreadsheet>
  >(async () => ({
    ...initial,
    revision: "revision-2",
  }));
  const onError = vi.fn();
  const save = new SpreadsheetAutosave({
    file: initial,
    capture: async () => document,
    persist,
    onSaved: vi.fn(),
    onError,
  });
  saves.push(save);
  save.setEnabled(true);
  return { save, persist, onError };
}
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  saves.forEach((save) => save.dispose());
  saves = [];
  vi.useRealTimers();
});
it("debounces edits and clears dirty state only after a cloud acknowledgement", async () => {
  const { save, persist } = setup();
  save.changed();
  await vi.advanceTimersByTimeAsync(1000);
  save.changed();
  await vi.advanceTimersByTimeAsync(1499);
  expect(persist).not.toHaveBeenCalled();
  const request = pending<typeof initial>();
  persist.mockReturnValueOnce(request.promise);
  await vi.advanceTimersByTimeAsync(1);
  expect(save.getSnapshot()).toMatchObject({ dirty: true, saving: true });
  request.resolve({ ...initial, revision: "revision-2" });
  await vi.advanceTimersByTimeAsync(0);
  expect(save.getSnapshot()).toMatchObject({
    dirty: false,
    saving: false,
    file: { revision: "revision-2" },
  });
});
it("serializes edits made during a save using its acknowledged revision", async () => {
  const { save, persist } = setup();
  const request = pending<typeof initial>();
  persist.mockReturnValueOnce(request.promise);
  save.changed();
  const flush = save.flush();
  await vi.advanceTimersByTimeAsync(0);
  save.changed();
  expect(save.flush()).toBe(flush);
  expect(persist).toHaveBeenCalledTimes(1);
  request.resolve({ ...initial, revision: "revision-2" });
  await flush;
  expect(persist).toHaveBeenCalledTimes(2);
  expect(persist.mock.calls[1]?.[1]).toMatchObject({ revision: "revision-2" });
  expect(save.getSnapshot().dirty).toBe(false);
});
it("retains edits and retries temporary failures without repeating the same toast", async () => {
  const { save, persist, onError } = setup();
  persist
    .mockRejectedValueOnce(new Error("Offline"))
    .mockRejectedValueOnce(new Error("Offline"));
  save.changed();
  await save.flush();
  expect(save.getSnapshot()).toMatchObject({ dirty: true, error: "Offline" });
  await vi.advanceTimersByTimeAsync(2000);
  expect(persist).toHaveBeenCalledTimes(2);
  expect(onError).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(4000);
  expect(save.getSnapshot()).toMatchObject({ dirty: false, error: null });
});
it.each(["Conflict", "Sign in", "Permission denied"])(
  "does not retry %s automatically",
  async (error) => {
    const { save, persist } = setup();
    persist.mockRejectedValue(new SpreadsheetSaveError(error, false));
    save.changed();
    await save.flush();
    save.changed();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(persist).toHaveBeenCalledTimes(1);
    expect(save.getSnapshot().dirty).toBe(true);
  },
);
it("stops retries after the editor unmounts", async () => {
  const { save, persist } = setup();
  persist.mockRejectedValue(new Error("Offline"));
  save.changed();
  await save.flush();
  save.dispose();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(persist).toHaveBeenCalledTimes(1);
});
it("does not create an untouched blank document, then autosaves its first edit", async () => {
  const persist = vi.fn(async () => initial);
  const save = new SpreadsheetAutosave({
    capture: async () => document,
    persist,
    onSaved: vi.fn(),
    onError: vi.fn(),
  });
  saves.push(save);
  save.setEnabled(true);
  await vi.advanceTimersByTimeAsync(10_000);
  expect(persist).not.toHaveBeenCalled();
  save.changed();
  await vi.advanceTimersByTimeAsync(1500);
  expect(persist).toHaveBeenCalledTimes(1);
  expect(save.getSnapshot().dirty).toBe(false);
});
it("retries immediately on reconnect without bypassing a revision conflict", async () => {
  const { save, persist } = setup();
  persist.mockRejectedValueOnce(new Error("Offline"));
  save.changed();
  await save.flush();
  save.reconnect();
  await vi.advanceTimersByTimeAsync(0);
  expect(save.getSnapshot().dirty).toBe(false);
  persist.mockRejectedValue(new SpreadsheetSaveError("Conflict", false));
  save.changed();
  await save.flush();
  const calls = persist.mock.calls.length;
  save.reconnect();
  await vi.advanceTimersByTimeAsync(10_000);
  expect(persist).toHaveBeenCalledTimes(calls);
});
it("saves within five seconds even while edits continue", async () => {
  const { save, persist } = setup();
  save.changed();
  for (let tick = 0; tick < 10; tick++) {
    await vi.advanceTimersByTimeAsync(500);
    if (tick < 9) save.changed();
  }
  expect(persist).toHaveBeenCalledTimes(1);
  expect(save.getSnapshot().dirty).toBe(false);
});

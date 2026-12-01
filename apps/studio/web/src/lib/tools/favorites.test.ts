import { beforeEach, expect, it, vi } from "vitest";
const notify = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock("@jayantgoyal/web-ui/sonner", () => ({ toast: notify }));
vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: vi.fn(),
}));
import {
  reloadToolFavorites,
  useToolsUsageStore,
} from "./use-tools-usage-store";

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("localStorage", {
    getItem: vi.fn(() => null),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  });
  useToolsUsageStore.setState({
    favoriteToolIds: [],
    pendingToolIds: [],
    userId: null,
    ready: true,
    error: "",
  });
});
it("keeps anonymous favorites local without writing the API", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  await useToolsUsageStore.getState().toggleFavorite("uuid-generator");
  expect(fetch).not.toHaveBeenCalled();
  expect(localStorage.setItem).toHaveBeenCalledWith(
    "guest-tool-favorites",
    '["uuid-generator"]',
  );
});
it("does not persist signed-in favorites or confirm a failed write", async () => {
  useToolsUsageStore.setState({ userId: "user-a" });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: false, json: async () => ({ error: "failed" }) })),
  );
  await useToolsUsageStore.getState().toggleFavorite("uuid-generator");
  expect(useToolsUsageStore.getState().favoriteToolIds).toEqual([]);
  expect(localStorage.setItem).not.toHaveBeenCalled();
  expect(notify.error).toHaveBeenCalled();
});
it("guards repeated writes to the same favorite", async () => {
  useToolsUsageStore.setState({ userId: "user-a" });
  let resolve!: (value: unknown) => void;
  const fetch = vi.fn(
    () =>
      new Promise((r) => {
        resolve = r;
      }),
  );
  vi.stubGlobal("fetch", fetch);
  const first = useToolsUsageStore.getState().toggleFavorite("uuid-generator");
  await useToolsUsageStore.getState().toggleFavorite("uuid-generator");
  expect(fetch).toHaveBeenCalledTimes(1);
  resolve({ ok: true, json: async () => ({ ok: true }) });
  await first;
  expect(useToolsUsageStore.getState().favoriteToolIds).toEqual([
    "uuid-generator",
  ]);
});
it("ignores anonymous local favorites when loading an account", async () => {
  vi.mocked(localStorage.getItem).mockReturnValue('["old-guest"]');
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      ok: true,
      json: async () => ({
        authenticated: true,
        userId: "user-b",
        favoriteToolIds: ["json-diff"],
      }),
    })),
  );
  await reloadToolFavorites();
  expect(useToolsUsageStore.getState()).toMatchObject({
    userId: "user-b",
    favoriteToolIds: ["json-diff"],
  });
});
it("shows a load failure rather than exposing stale account favorites", async () => {
  useToolsUsageStore.setState({
    userId: "user-a",
    favoriteToolIds: ["old-account"],
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: false })),
  );
  await reloadToolFavorites();
  expect(useToolsUsageStore.getState().favoriteToolIds).toEqual([]);
  expect(useToolsUsageStore.getState().error).toContain("Retry");
});

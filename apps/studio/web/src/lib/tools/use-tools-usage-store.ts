"use client";
import { useEffect } from "react";
import { create } from "zustand";
import { toast } from "@jayantgoyal/web-ui/sonner";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface State {
  favoriteToolIds: string[];
  pendingToolIds: string[];
  userId: string | null;
  ready: boolean;
  error: string;
  toggleFavorite: (toolId: string) => Promise<void>;
}
let epoch = 0;
let started = false;
let request: Promise<void> | null = null;

/** Server favorites remain in memory; anonymous preferences use a separate local key. */
export const useToolsUsageStore = create<State>((set, get) => ({
  favoriteToolIds: [], pendingToolIds: [], userId: null, ready: false, error: "",
  async toggleFavorite(toolId) {
    const state = get();
    if (!state.ready || state.error || state.pendingToolIds.includes(toolId)) return;
    const next = state.favoriteToolIds.includes(toolId) ? state.favoriteToolIds.filter(id => id !== toolId) : [...state.favoriteToolIds, toolId];
    if (!state.userId) {
      try { localStorage.setItem("guest-tool-favorites", JSON.stringify(next)); set({ favoriteToolIds: next }); }
      catch { toast.error("Unable to save favorites on this device."); }
      return;
    }
    const version = epoch;
    set({ pendingToolIds: [...state.pendingToolIds, toolId] });
    try {
      const response = await fetch("/api/tools/usage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: state.favoriteToolIds.includes(toolId) ? "remove-favorite" : "add-favorite", toolId }) });
      const body = await response.json();
      if (!response.ok || body.ok !== true) throw new Error("Save failed");
      if (version === epoch) set(current => ({ favoriteToolIds: current.favoriteToolIds.includes(toolId) ? current.favoriteToolIds.filter(id => id !== toolId) : [...current.favoriteToolIds, toolId] }));
    } catch { if (version === epoch) toast.error("Unable to save favorite. Please try again."); }
    finally { if (version === epoch) set(current => ({ pendingToolIds: current.pendingToolIds.filter(id => id !== toolId) })); }
  },
}));

/** Reloads one account's canonical favorites, discarding stale responses on account change. */
export function reloadToolFavorites(): Promise<void> {
  if (request) return request;
  const version = epoch;
  useToolsUsageStore.setState({ ready: false, error: "" });
  const pending = (async () => {
    try {
      const response = await fetch("/api/tools/usage", { cache: "no-store" });
      if (!response.ok) throw new Error("Load failed");
      const body = await response.json();
      let favorites: string[] = [];
      if (body.authenticated === true) {
        if (typeof body.userId !== "string" || !Array.isArray(body.favoriteToolIds)) throw new Error("Invalid response");
        favorites = body.favoriteToolIds.filter((id: unknown): id is string => typeof id === "string");
      } else {
        try { const stored: unknown = JSON.parse(localStorage.getItem("guest-tool-favorites") || "[]"); if (Array.isArray(stored)) favorites = stored.filter((id): id is string => typeof id === "string"); } catch { /* Local storage is optional for public tool use. */ }
      }
      if (version === epoch) useToolsUsageStore.setState({ favoriteToolIds: favorites, userId: body.authenticated === true ? body.userId : null, ready: true });
    } catch { if (version === epoch) useToolsUsageStore.setState({ favoriteToolIds: [], ready: true, error: "Unable to load favorites. Retry to use them." }); }
  })();
  request = pending;
  void pending.finally(() => { if (request === pending) request = null; });
  return pending;
}

export function useToolsUsageHydration() {
  const ready = useToolsUsageStore(state => state.ready);
  useEffect(() => {
    if (started) return;
    started = true;
    // Never rehydrate the old account-agnostic cache.
    try { localStorage.removeItem("tools-usage-storage"); } catch { /* Optional storage. */ }
    void reloadToolFavorites();
    const client = createSupabaseBrowserClient();
    client.auth.onAuthStateChange((_event, session) => {
      const userId = session?.user.id ?? null;
      if (useToolsUsageStore.getState().userId === userId) return;
      epoch++; request = null;
      useToolsUsageStore.setState({ favoriteToolIds: [], pendingToolIds: [], userId, ready: false, error: "" });
      // Avoid issuing a Supabase request inside the auth notification lock.
      setTimeout(() => void reloadToolFavorites(), 0);
    });
  }, []);
  return ready;
}

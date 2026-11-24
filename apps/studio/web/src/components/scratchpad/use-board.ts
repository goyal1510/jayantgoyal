"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@jayantgoyal/web-ui/sonner";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  loadBoard,
  saveBoard,
  saveBoardPreferences,
} from "@/lib/scratchpad/client";
import type {
  Board,
  BoardColumn,
  BoardData,
  BoardPreferences,
} from "@/lib/scratchpad/types";
/** Owns canonical board reads, account preferences and debounced Realtime refreshes. */
export function useBoard(
  settings = false,
  initialBoard = "",
  initialCard = "",
) {
  const [data, setData] = useState<BoardData | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false);
  const [board, setBoard] = useState(initialBoard),
    [cardFilter, setCardFilter] = useState(initialCard),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(1),
    [archived, setArchived] = useState(false),
    [refresh, setRefresh] = useState(0);
  const [prefs, setPrefs] = useState<BoardPreferences>({
    view: "board",
  });
  const appliedPreferences = useRef(false);
  const reload = useCallback(() => {
    setLoading(true);
    setRefresh((n) => n + 1);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      page: String(page),
      archived: archived ? "1" : "0",
      settings: settings ? "1" : "0",
    });
    if (board) params.set("board", board);
    if (query) params.set("q", query);
    if (cardFilter) params.set("card", cardFilter);
    const timer = setTimeout(() => {
      void loadBoard(params, controller.signal)
        .then((next) => {
          if (!controller.signal.aborted) {
            setData(next);
            if (!appliedPreferences.current) {
              appliedPreferences.current = true;
              setPrefs({
                view: "board",
                ...next.preferences,
              });
            }
          }
        })
        .catch((e) => {
          if (!controller.signal.aborted)
            setError(e instanceof Error ? e.message : "Unable to load board.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 150);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [board, cardFilter, page, query, archived, refresh, settings]);
  useEffect(() => {
    if (!data?.userId || !data.boardId) return;
    const client = createSupabaseBrowserClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const changed = () => {
      clearTimeout(timer);
      timer = setTimeout(reload, 250);
    };
    let channel = client.channel(`scratchpad:${data.boardId}`);
    for (const table of [
      "scratchpad_entries",
      "scratchpad_statuses",
      "scratchpad_tags",
      "scratchpad_card_tags",
      "scratchpad_links",
      "scratchpad_attachments",
    ])
      channel = channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "studio",
          table,
          filter: `user_id=eq.${data.userId}`,
        },
        changed,
      );
    channel.subscribe((status) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
        toast.error("Live updates disconnected. Refresh to see changes.");
    });
    window.addEventListener("focus", changed);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", changed);
      void client.removeChannel(channel);
    };
  }, [data?.userId, data?.boardId, reload]);
  async function preference(next: BoardPreferences) {
    setBusy(true);
    try {
      const value = {
        ...prefs,
        ...next,
        selected_board: next.selected_board ?? data?.boardId ?? undefined,
      };
      await saveBoardPreferences(value);
      setPrefs(value);
      if (next.selected_board) {
        setBoard(next.selected_board);
        setCardFilter("");
        setPage(1);
      }
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Unable to save preference.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function mutate(action: string, payload: Record<string, unknown>) {
    setBusy(true);
    try {
      await saveBoard(action, payload);
      reload();
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to update board.");
      reload();
      return false;
    } finally {
      setBusy(false);
    }
  }
  function remove(type: "board" | "status" | "tag", item: Board | BoardColumn) {
    return mutate(`${type}.delete`, { id: item.id }).then((saved) => {
      if (saved && type === "board") {
        setBoard("");
        setPage(1);
      }
      return saved;
    });
  }
  return {
    data,
    error,
    loading,
    busy,
    query,
    setQuery: (value: string) => {
      setCardFilter("");
      setQuery(value);
    },
    cardFilter,
    clearCardFilter: () => setCardFilter(""),
    page,
    setPage,
    archived,
    setArchived,
    prefs,
    preference,
    mutate,
    remove,
    reload,
    selectBoard: (id: string) => {
      void preference({ selected_board: id });
    },
  };
}

"use client";
import { useEffect, useRef, useState } from "react";
import { toast } from "@jayantgoyal/web-ui/sonner";
interface Preferences {
  view: "grid" | "list";
  sort: "name" | "date" | "size" | "type";
  order: "asc" | "desc";
}
/** Account-scoped preferences stay on the server; failed writes are announced. */
export function useFilePreferences() {
  const [preferences, setPreferences] = useState<Preferences>({
    view: "list",
    sort: "name",
    order: "asc",
  });
  const loaded = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/preferences?surface=files", {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (r) => {
        if (!r.ok) throw new Error("Unable to load file preferences.");
        return r.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setPreferences((p) => ({ ...p, ...data.preferences }));
          loaded.current = true;
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          toast.error(
            e instanceof Error ? e.message : "Unable to load file preferences.",
          );
        }
      });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void fetch("/api/preferences", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ surface: "files", preferences }),
      })
        .then((r) => {
          if (!r.ok) throw new Error("Unable to save file preferences.");
        })
        .catch((e) => {
          if (!controller.signal.aborted)
            toast.error(
              e instanceof Error
                ? e.message
                : "Unable to save file preferences.",
            );
        });
    }, 500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [preferences]);
  return { preferences, setPreferences };
}

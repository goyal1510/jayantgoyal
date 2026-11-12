"use client";
import { useCallback, useEffect, useState } from "react";
import { applicationUrl } from "@jayantgoyal/web-urls";
import type { PolicyRelease } from "@jayantgoyal/web-auth/policy-contract";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./dialog";
import { Button } from "./button";
import { toast } from "./sonner";

/** Required account-policy acknowledgement never changes optional analytics consent. */
export function PolicyAcceptanceGate() {
  const [pending, setPending] = useState<PolicyRelease[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reviewed, setReviewed] = useState<Record<string, boolean>>({});
  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/policies", { cache: "no-store" });
      if (res.status === 401) {
        setPending([]);
        setError("");
        return;
      }
      if (!res.ok)
        throw new Error("Unable to load current policies. Please retry.");
      const data = await res.json();
      setPending(data.pending);
      setReviewed((previous) =>
        Object.fromEntries(
          (data.pending as PolicyRelease[]).map((row) => [
            row.id,
            previous[row.id] ?? false,
          ]),
        ),
      );
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load policies");
    }
  }, []);
  useEffect(() => {
    void load();
    const focus = () => void load();
    window.addEventListener("focus", focus);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 60000);
    return () => {
      window.removeEventListener("focus", focus);
      window.clearInterval(interval);
    };
  }, [load]);
  async function accept() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/policies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: pending.map((p) => p.id) }),
      });
      const data = await res.json();
      if (res.status === 409) {
        await load();
        toast.error(data.error || "The policies changed. Review them again.");
        return;
      }
      if (!res.ok) throw new Error(data.error || "Unable to save acceptance");
      // Initial product requests may have been blocked; reload their client state after approval.
      window.location.reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Please retry");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={pending.length > 0 || Boolean(error)} onOpenChange={() => {}}>
      <DialogContent
        className="max-w-3xl max-h-[90svh] overflow-hidden grid-rows-[auto_1fr_auto] [&>button]:hidden"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Review updated policies</DialogTitle>
          <DialogDescription>
            Review the required versions below to continue. Cookie preferences
            remain your separate choice.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 overflow-y-auto space-y-8 pr-2">
          {pending.map((p) => (
            <section key={p.id} className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold">{p.title}</h2>
                <p className="text-xs text-muted-foreground">
                  Version {p.version} · Effective{" "}
                  {new Date(p.effective_at).toLocaleDateString()}
                </p>
              </div>
              <div className="policy-review-content">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {p.content}
                </ReactMarkdown>
              </div>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(reviewed[p.id])}
                  onChange={(e) =>
                    setReviewed((prev) => ({
                      ...prev,
                      [p.id]: e.target.checked,
                    }))
                  }
                />
                <span>
                  I have reviewed and accept {p.title}, version {p.version}.
                </span>
              </label>
            </section>
          ))}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-3 border-t pt-4">
          <Button asChild variant="outline">
            <a
              href={applicationUrl(
                "auth",
                "/logout",
                process.env.NEXT_PUBLIC_AUTH_URL,
              )}
            >
              Decline & sign out
            </a>
          </Button>
          {error && (
            <Button variant="outline" onClick={() => void load()}>
              Retry
            </Button>
          )}
          <Button
            onClick={() => void accept()}
            disabled={
              busy ||
              pending.length === 0 ||
              !pending.every((p) => reviewed[p.id])
            }
          >
            {busy ? "Saving…" : "Accept & continue"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

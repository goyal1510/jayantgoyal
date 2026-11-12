"use client";
import { useEffect, useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";
import { Input } from "@jayantgoyal/web-ui/input";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { PolicyMarkdown } from "@jayantgoyal/web-ui/policy-markdown";
import { toast } from "@jayantgoyal/web-ui/sonner";
import type { PolicyRelease } from "@jayantgoyal/web-auth/policy-contract";

type Release = PolicyRelease & { fingerprint: string };
const blank = () => ({
  product_key: "auth",
  policy_key: "terms",
  version: "",
  title: "Terms & Conditions",
  summary: "",
  content: "",
  effective_at: new Date().toISOString().slice(0, 16),
  is_required: false,
});

export function PolicyManager() {
  const [rows, setRows] = useState<Release[]>([]),
    [selected, setSelected] = useState<Release | null>(null),
    [form, setForm] = useState(blank),
    [loadError, setLoadError] = useState(""),
    [busy, setBusy] = useState(false),
    [preview, setPreview] = useState(false),
    [confirm, setConfirm] = useState(false);
  async function load() {
    const res = await fetch("/api/policy-releases", { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    setRows(data.rows as Release[]);
    setLoadError("");
    return data.rows as Release[];
  }
  useEffect(() => {
    load().catch(() => setLoadError("Unable to load policies. Refresh to retry."));
  }, []);
  function open(row: Release) {
    setSelected(row);
    setForm({ ...row, effective_at: row.effective_at.slice(0, 16) });
    setConfirm(false);
  }
  function newVersion() {
    const base =
      selected ??
      rows.find(
        (r) => r.product_key === "auth" && r.policy_key === form.policy_key,
      );
    setSelected(null);
    setForm(
      base
        ? {
            ...base,
            version: "",
            effective_at: new Date().toISOString().slice(0, 16),
          }
        : blank(),
    );
    setConfirm(false);
  }
  async function save(action: "create" | "save" | "publish") {
    setBusy(true);
    try {
      const res = await fetch("/api/policy-releases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          id: selected?.id,
          fingerprint: selected?.fingerprint,
          values: {
            ...form,
            effective_at: new Date(form.effective_at + "Z").toISOString(),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.conflict || data.error);
      toast.success(action === "publish" ? "Policy published." : "Draft saved.");
      const fresh = await load().catch(() => {
        setLoadError(
          "Unable to reload policies. Refresh to see the latest versions.",
        );
        return [];
      });
      const row = fresh.find((r) => r.id === data.row?.id);
      if (row) open(row);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Please retry");
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }
  const published = Boolean(selected?.published_at);
  return (
    <div className="space-y-6">
      <CompactPageHeader
        title="Legal Policies"
        actions={
          <Button size="sm" onClick={newVersion}>
            New version
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="space-y-2" aria-label="Policy releases">
          {rows.map((row) => (
            <button
              className={`w-full rounded-md border p-3 text-left text-sm ${selected?.id === row.id ? "bg-accent" : ""}`}
              key={row.id}
              onClick={() => open(row)}
            >
              <strong className="block">{row.title}</strong>
              <span className="text-muted-foreground">
                {row.product_key} · {row.version} ·{" "}
                {row.published_at ? "Published" : "Draft"}
              </span>
            </button>
          ))}
        </aside>
        <section className="space-y-4 rounded-lg border p-4 sm:p-6">
          <div className="flex flex-wrap justify-between gap-3">
            <h2 className="font-semibold">
              {published
                ? "Published Version · Read Only"
                : selected
                  ? "Edit Draft"
                  : "New Draft"}
            </h2>
            <Button variant="outline" onClick={() => setPreview(!preview)}>
              {preview ? "Edit content" : "Preview"}
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Auth policies apply across all account apps. Studio policies
            supplement them. Published content and existing approvals are
            preserved.
          </p>
          <fieldset
            disabled={published || busy}
            className="grid gap-4 sm:grid-cols-2"
          >
            <label className="text-sm">
              Scope
              <select
                className="mt-1 w-full rounded-md border bg-background p-2"
                value={form.product_key}
                disabled={Boolean(selected)}
                onChange={(e) =>
                  setForm({ ...form, product_key: e.target.value })
                }
              >
                <option value="auth">All accounts</option>
                <option value="studio">Studio only</option>
              </select>
            </label>
            <label className="text-sm">
              Document
              <select
                className="mt-1 w-full rounded-md border bg-background p-2"
                value={form.policy_key}
                disabled={Boolean(selected)}
                onChange={(e) =>
                  setForm({ ...form, policy_key: e.target.value })
                }
              >
                <option value="terms">Terms & Conditions</option>
                <option value="privacy">Privacy Policy</option>
                <option value="cookies">Cookie Policy</option>
              </select>
            </label>
            <label className="text-sm">
              Version
              <Input
                value={form.version}
                disabled={Boolean(selected)}
                placeholder="2026-11-06"
                onChange={(e) => setForm({ ...form, version: e.target.value })}
              />
            </label>
            <label className="text-sm">
              Effective date (UTC)
              <Input
                type="datetime-local"
                value={form.effective_at}
                onChange={(e) =>
                  setForm({ ...form, effective_at: e.target.value })
                }
              />
            </label>
            <label className="text-sm sm:col-span-2">
              Title
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label className="text-sm sm:col-span-2">
              Summary
              <Textarea
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
              />
            </label>
            <label className="flex items-start gap-3 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={form.is_required}
                onChange={(e) =>
                  setForm({ ...form, is_required: e.target.checked })
                }
              />
              <span>
                Require acceptance of this version before continuing. This does
                not enable optional cookies.
              </span>
            </label>
          </fieldset>
          {preview ? (
            <div className="policy-review-content rounded-md border p-5">
              <PolicyMarkdown content={form.content} />
            </div>
          ) : (
            <label className="block text-sm">
              Content (Markdown)
              <Textarea
                className="mt-2 min-h-96 font-mono text-sm"
                value={form.content}
                disabled={published || busy}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
              />
            </label>
          )}
          {loadError && (
            <p role="alert" className="text-sm text-destructive">
              {loadError}
            </p>
          )}
          {published ? (
            <Button onClick={newVersion}>Create next version from this</Button>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Button
                disabled={busy || Boolean(loadError)}
                onClick={() => void save(selected ? "save" : "create")}
              >
                Save draft
              </Button>
              {selected && (
                <Button
                  variant="outline"
                  disabled={busy || Boolean(loadError)}
                  onClick={() => setConfirm(true)}
                >
                  Publish version
                </Button>
              )}
            </div>
          )}
          {confirm && (
            <div role="alert" className="space-y-3 rounded-md border p-4">
              <p className="text-sm">
                Publish version {form.version}? Its content becomes immutable.{" "}
                {form.is_required
                  ? "Users must accept this exact version when it takes effect."
                  : "This release will not request account approval."}
              </p>
              <Button disabled={busy} onClick={() => void save("publish")}>
                Confirm publication
              </Button>
              <Button variant="ghost" onClick={() => setConfirm(false)}>
                Cancel
              </Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

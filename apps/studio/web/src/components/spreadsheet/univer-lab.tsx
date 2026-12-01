"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Cloud,
  Download,
  Ellipsis,
  FolderOpen,
  Loader2,
  RotateCcw,
  Save,
  Table2,
} from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { toast } from "@jayantgoyal/web-ui/sonner";
import { ConfirmationDialog } from "@jayantgoyal/web-ui/confirmation-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@jayantgoyal/web-ui/dropdown-menu";
import { buildAuthLoginUrl } from "@jayantgoyal/web-auth/entry";
import {
  SPREADSHEET_SUFFIX,
  type SavedSpreadsheet,
  type SpreadsheetDocument,
} from "@/lib/spreadsheet/document";
import { useEditorEngine } from "./use-editor-engine";

/** One editable title and adjacent save badge; cloud state never becomes a repeated subtitle. */
export default function SpreadsheetEditor({
  initialDocument,
  initialFile,
  sample = false,
}: {
  initialDocument?: SpreadsheetDocument;
  initialFile?: SavedSpreadsheet;
  sample?: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(
    initialFile?.name ?? (sample ? "Sales Dashboard" : "Untitled Spreadsheet"),
  );
  const [saved, setSaved] = useState(initialFile);
  const [dirty, setDirty] = useState(!initialFile);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef(name);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const generation = useRef(0);
  const fileId = useRef(initialFile?.id ?? crypto.randomUUID());
  const inFlight = useRef(false);
  const changed = useCallback(() => {
    generation.current++;
    setDirty(true);
  }, []);
  const editor = useEditorEngine(initialDocument, sample, changed);

  async function save() {
    if (
      !editor.ready ||
      inFlight.current ||
      (!dirty && saved) ||
      !nameRef.current.trim()
    )
      return;
    inFlight.current = true;
    setSaving(true);
    try {
      const document = await editor.capture();
      const snapshotGeneration = generation.current;
      const response = await fetch("/api/spreadsheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: fileId.current,
          name: nameRef.current,
          revision: saved?.revision ?? null,
          document,
        }),
      });
      const result = response.headers
        .get("content-type")
        ?.includes("application/json")
        ? await response.json()
        : {
            error: "Your session needs attention. Sign in again before saving.",
          };
      if (!response.ok || response.redirected) {
        if (response.status === 401 || response.redirected) {
          toast.error("Sign in to save your spreadsheet.", {
            action: {
              label: "Sign in",
              onClick: () => {
                window.location.href = buildAuthLoginUrl({
                  requestUrl: window.location.href,
                  returnPath: "/spreadsheet/new",
                }).toString();
              },
            },
          });
          return;
        }
        throw new Error(result.error || "Could not save your spreadsheet.");
      }
      if (!result.file?.id || !result.file?.revision)
        throw new Error(
          result.error || "Could not confirm your save. Please retry.",
        );
      setSaved(result.file);
      if (generation.current === snapshotGeneration) setDirty(false);
      if (!sample)
        window.history.replaceState(null, "", `/spreadsheet/${result.file.id}`);
      toast.success("Spreadsheet saved.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save your spreadsheet.",
      );
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty && generation.current > 0) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);
  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  });
  function navigate(path: string) {
    const action = () => router.push(path);
    if (dirty && generation.current > 0) setPendingAction(() => action);
    else action();
  }
  async function download() {
    try {
      const document = await editor.capture();
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(document)], { type: "application/json" }),
      );
      const link = window.document.createElement("a");
      link.href = url;
      link.download = `${name.replace(/[<>:"/\\|?*]/g, "-")}${SPREADSHEET_SUFFIX}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast.error("Could not download the spreadsheet backup.");
    }
  }
  return (
    <main
      className={`flex min-h-[600px] flex-col overflow-hidden bg-background ${sample ? "h-dvh" : "h-[calc(100dvh-var(--application-header-height))]"}`}
    >
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-3 sm:gap-3 sm:px-5">
        <Button
          variant="ghost"
          size="icon"
          className="size-8 shrink-0"
          aria-label="Back to spreadsheets"
          onClick={() => navigate(sample ? "/" : "/spreadsheet")}
        >
          <ArrowLeft className="size-4" />
        </Button>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-foreground">
          <Table2 className="size-4" aria-hidden="true" />
        </span>
        <h1 aria-label={name} className="min-w-0 max-w-72 flex-1 sm:flex-none">
          <Input
            aria-label="Spreadsheet name"
            value={name}
            maxLength={120}
            onChange={(event) => {
              nameRef.current = event.target.value;
              setName(event.target.value);
              changed();
            }}
            className="h-9 min-w-0 rounded-md border-transparent bg-transparent px-1 text-base font-semibold shadow-none hover:border-border focus-visible:border-border focus-visible:ring-1 dark:bg-transparent"
          />
        </h1>
        <span
          role="status"
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] ${!dirty && saved ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400" : "border-border text-muted-foreground"}`}
        >
          {saving ? (
            <Loader2 className="size-3 animate-spin" />
          ) : !dirty && saved ? (
            <Check className="size-3" />
          ) : (
            <span className="size-1.5 rounded-full bg-amber-500" />
          )}
          {saving ? "Saving" : !dirty && saved ? "Saved" : "Unsaved"}
        </span>
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="hidden h-8 sm:inline-flex"
            onClick={() => navigate("/spreadsheet")}
          >
            <FolderOpen className="size-4" />
            Open
          </Button>
          <Button
            size="sm"
            className="h-8 gap-1.5 rounded-md px-3"
            disabled={
              !editor.ready || saving || (!dirty && !!saved) || !name.trim()
            }
            onClick={() => void save()}
          >
            {saving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Cloud className="size-3.5" />
            )}
            Save
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label="Workbook actions"
              >
                <Ellipsis className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => void save()}
                disabled={!editor.ready || saving}
              >
                <Save />
                Save to cloud
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => void download()}
                disabled={!editor.ready}
              >
                <Download />
                Download backup
              </DropdownMenuItem>
              {sample && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={!editor.ready || saving}
                    onSelect={() => {
                      void editor
                        .updateSample()
                        .then(() =>
                          toast.success(
                            "Sales updated. Dashboard recalculated.",
                          ),
                        )
                        .catch(() => toast.error("Could not update sales."));
                    }}
                  >
                    Update sample sales
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => setPendingAction(() => editor.resetSample)}
                  >
                    <RotateCcw />
                    Reset sample
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      <nav
        aria-label="Open workbooks"
        className="flex h-10 shrink-0 items-stretch gap-1 overflow-x-auto border-b bg-muted/20 px-5"
      >
        {editor.workbooks.map((book) => (
          <button
            key={book.id}
            type="button"
            aria-pressed={editor.active === book.id}
            onClick={() =>
              void editor
                .activate(book.id)
                .catch(() => toast.error("Could not switch workbooks."))
            }
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 text-xs transition-colors ${editor.active === book.id ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground"}`}
          >
            <Table2 className="size-3.5" aria-hidden="true" />
            {book.name.replace(/\.xlsx$/i, "")}
          </button>
        ))}
      </nav>
      {editor.error ? (
        <p role="alert" className="px-5 py-4 text-sm">
          {editor.error}
        </p>
      ) : null}
      <div
        ref={editor.host}
        aria-label="Spreadsheet editor"
        className="min-h-0 flex-1"
      />
      <ConfirmationDialog
        open={!!pendingAction}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
        title="Discard Unsaved Changes?"
        description="Your unsaved changes will be lost. Save the spreadsheet first to keep them."
        confirmLabel="Discard changes"
        destructive
        onConfirm={() => {
          pendingAction?.();
          setPendingAction(null);
        }}
      />
    </main>
  );
}

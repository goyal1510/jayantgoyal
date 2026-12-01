"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@jayantgoyal/web-ui/theme-provider";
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
import {
  SPREADSHEET_SUFFIX,
  type SavedSpreadsheet,
  type SpreadsheetDocument,
} from "@/lib/spreadsheet/document";
import { useCloudSave } from "./use-cloud-save";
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
  const { resolvedTheme, setTheme } = useTheme();
  const [name, setName] = useState(
    initialFile?.name ?? (sample ? "Sales Dashboard" : "Untitled Spreadsheet"),
  );
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const notifyChange = useRef<() => void>(() => {});
  const changed = useCallback(() => notifyChange.current(), []);
  const editor = useEditorEngine(initialDocument, sample, changed);
  const cloud = useCloudSave({
    initialFile,
    name,
    ready: editor.ready,
    sample,
    capture: () => editor.capture(false),
  });
  notifyChange.current = cloud.changed;
  const { dirty: pendingDirty, saving, file: saved } = cloud;
  const dirty = pendingDirty || editor.editing;
  async function save() {
    if (!editor.ready) return;
    try {
      await editor.finishEditing();
      if (await cloud.flush()) toast.success("Spreadsheet saved.");
    } catch {
      toast.error(
        "Could not finish your cell edit. Your changes are still open.",
      );
    }
  }
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (cloud.hasChanges() || editor.hasPendingEdit()) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [cloud, editor]);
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
  async function navigate(path: string) {
    try {
      if (editor.ready) await editor.finishEditing();
      if (!cloud.hasChanges() || (await cloud.flush())) router.push(path);
      else setPendingAction(() => () => router.push(path));
    } catch {
      toast.error(
        "Could not finish your cell edit. Your changes are still open.",
      );
    }
  }
  useEffect(() => {
    const leave = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download")
      )
        return;
      const url = new URL(anchor.href);
      if (
        url.origin !== location.origin ||
        (url.pathname === location.pathname && url.search === location.search)
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      void navigate(url.pathname + url.search + url.hash);
    };
    document.addEventListener("click", leave, true);
    return () => document.removeEventListener("click", leave, true);
  });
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
      className={`flex min-h-0 min-w-0 w-full flex-col overflow-hidden bg-background ${sample ? "h-dvh" : "h-full flex-1"}`}
    >
      <header className="flex h-12 shrink-0 sm:h-16 items-center gap-2 border-b border-border px-3 sm:gap-3 sm:px-5">
        <Button
          variant="ghost"
          size="icon"
          className="size-8 shrink-0"
          aria-label="Back to spreadsheets"
          onClick={() => navigate(sample ? "/" : "/spreadsheet")}
        >
          <ArrowLeft className="size-4" />
        </Button>
        <span className="hidden size-8 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-foreground sm:flex">
          <Table2 className="size-4" aria-hidden="true" />
        </span>
        <h1 aria-label={name} className="min-w-0 max-w-72 flex-1 sm:flex-none">
          <Input
            aria-label="Spreadsheet name"
            value={name}
            maxLength={120}
            onChange={(event) => {
              setName(event.target.value);
              changed();
            }}
            className="h-9 min-w-0 rounded-md border-transparent bg-transparent px-1 text-base font-semibold shadow-none hover:border-border focus-visible:border-border focus-visible:ring-1 dark:bg-transparent"
          />
        </h1>
        <span
          role="status"
          title={
            cloud.error ||
            (sample ? "Save to keep this sample" : "Changes save automatically")
          }
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border p-1.5 sm:gap-1.5 sm:px-2 sm:py-0.5 text-[11px] ${!dirty && saved ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400" : "border-border text-muted-foreground"}`}
        >
          {saving ? (
            <Loader2 className="size-3 animate-spin" />
          ) : !dirty && saved ? (
            <Check className="size-3" />
          ) : (
            <span className="size-1.5 rounded-full bg-amber-500" />
          )}
          <span className="sr-only sm:not-sr-only">
            {saving
              ? "Saving"
              : cloud.error
                ? "Save failed"
                : !dirty && saved
                  ? "Saved"
                  : "Unsaved"}
          </span>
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
            aria-label="Save spreadsheet"
            className="h-11 gap-1.5 rounded-md px-3 sm:h-8"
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
            <span className="sr-only sm:not-sr-only">Save</span>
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
                  <DropdownMenuItem
                    onSelect={() =>
                      setTheme(resolvedTheme === "dark" ? "light" : "dark")
                    }
                  >
                    {resolvedTheme === "dark"
                      ? "Use light mode"
                      : "Use dark mode"}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      {editor.workbooks.length > 1 && (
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
      )}
      {editor.error ? (
        <p role="alert" className="px-5 py-4 text-sm">
          {editor.error}
        </p>
      ) : null}
      <div
        ref={editor.host}
        aria-label="Spreadsheet editor"
        className="relative min-h-0 min-w-0 w-full flex-1"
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

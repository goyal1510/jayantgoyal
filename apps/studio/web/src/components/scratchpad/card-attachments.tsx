"use client";

import { SearchField } from "@/components/workspace/search-field";
import { Checkbox } from "@jayantgoyal/web-ui/checkbox";
import { useState } from "react";
import Link from "next/link";
import { Upload, Paperclip } from "lucide-react";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { uploadSingleFile } from "@/components/file-manager/upload-single-file";
import type { DirectoryListingItem } from "@/lib/file-manager/types";
type AttachmentFile = Pick<
  DirectoryListingItem,
  "id" | "file_path" | "file_name"
>;

/** Uploads through File Manager's signed flow; a card only keeps references to those files. */
export function CardAttachments({
  files,
  selected,
  onChange,
  disabled,
  onUploadingChange,
}: {
  files: AttachmentFile[];
  selected: string[];
  onChange: (ids: string[]) => void;
  disabled: boolean;
  onUploadingChange: (uploading: boolean) => void;
}) {
  const [uploaded, setUploaded] = useState<AttachmentFile[]>([]);
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");
  const available = [
    ...new Map([...uploaded, ...files].map((f) => [f.id, f])).values(),
  ];
  const matches = available.filter(
    (f) =>
      selected.includes(f.id) ||
      `${f.file_name} ${f.file_path}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  async function upload(input: HTMLInputElement) {
    const batch = Array.from(input.files ?? []);
    input.value = "";
    if (!batch.length) return;
    setError("");
    setProgress("");
    if (batch.length + selected.length > 20) {
      setError(
        `You can attach ${20 - selected.length} more files to this card.`,
      );
      return;
    }
    if (batch.some((f) => f.size === 0 || f.size > 25 * 1024 * 1024)) {
      setError("Choose non-empty files of up to 25 MB each.");
      return;
    }
    setUploading(true);
    onUploadingChange(true);
    const added = [...selected];
    const failures: string[] = [];
    try {
      for (const [index, file] of batch.entries()) {
        setProgress(`Uploading ${index + 1} of ${batch.length}: ${file.name}`);
        // Renaming conflicts preserves existing documents and their card references.
        const result = await uploadSingleFile(
          file,
          "/Scratchpad/",
          false,
          true,
        );
        if (!result.success || !result.file?.id) {
          failures.push(
            `${file.name}: ${result.error ?? "Unable to attach upload. Check File Manager before retrying."}`,
          );
          continue;
        }
        const saved = result.file;
        setUploaded((prev) => [
          ...prev,
          { id: saved.id, file_path: saved.path, file_name: saved.name },
        ]);
        added.push(saved.id);
        onChange([...added]);
      }
      const count = added.length - selected.length;
      setProgress(
        `${count} ${count === 1 ? "file" : "files"} uploaded and selected. Save the card to attach them.`,
      );
      setError(failures.join(" "));
    } finally {
      setUploading(false);
      onUploadingChange(false);
    }
  }
  return (
    <section className="space-y-4 rounded-2xl border border-border/80 bg-muted/20 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-medium">
          <Paperclip className="size-4" aria-hidden="true" />
          Attachments
        </h3>
        <span className="text-sm text-muted-foreground">
          {selected.length} / 20
        </span>
      </div>
      <div className="space-y-2">
        <Label htmlFor="card-upload" className="flex items-center gap-2">
          <Upload className="size-4" aria-hidden="true" />
          Upload files
        </Label>
        <Input
          id="card-upload"
          type="file"
          multiple
          disabled={disabled || uploading || selected.length >= 20}
          onChange={(e) => void upload(e.currentTarget)}
          className="h-auto min-h-11 py-2"
          aria-describedby="card-upload-help"
        />
        <p
          id="card-upload-help"
          className="text-xs leading-5 text-muted-foreground"
        >
          Up to 25 MB per file. Uploads are saved in{" "}
          <Link
            href="/files/Scratchpad"
            className="underline underline-offset-4"
          >
            File Manager /Scratchpad
          </Link>
          , even if you close this card. Removing an attachment keeps the file.
        </p>
      </div>
      {progress && (
        <p role="status" className="break-words text-sm text-muted-foreground">
          {progress}
        </p>
      )}
      {error && (
        <p role="alert" className="break-words text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="space-y-2">
        <Label htmlFor="card-file-search">Or select existing files</Label>
        <SearchField
          id="card-file-search"
          value={search}
          disabled={disabled || uploading}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search the latest 200 files"
        />
        <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border bg-background p-2">
          {matches.map((f) => (
            <label
              key={f.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm hover:bg-muted/50"
            >
              <Checkbox
                checked={selected.includes(f.id)}
                disabled={
                  disabled ||
                  uploading ||
                  (!selected.includes(f.id) && selected.length >= 20)
                }
                onCheckedChange={(checked) =>
                  onChange(
                    checked === true
                      ? [...selected, f.id]
                      : selected.filter((id) => id !== f.id),
                  )
                }
                className="size-4 shrink-0 accent-primary"
              />
              <span className="min-w-0 break-all">{f.file_path}</span>
            </label>
          ))}
          {!matches.length && (
            <p className="p-2 text-sm text-muted-foreground">
              {available.length
                ? "No matching files."
                : "No files yet. Upload your first attachment above."}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

"use client";

import { RotateCcw, Loader2 } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { FileFolderIcon } from "./file-icons";
import type { DirectoryListingItem } from "@/lib/file-manager/types";
import { formatFileSize } from "@/lib/file-manager/format-utils";

/** Deleted folders can be browsed and files previewed before restoring their original paths. */
export function TrashFiles({
  files,
  restoring,
  onOpen,
  onRestore,
}: {
  files: DirectoryListingItem[];
  restoring: string | null;
  onOpen: (file: DirectoryListingItem) => void;
  onRestore: (id: string) => Promise<void>;
}) {
  return (
    <section className="space-y-4">
      <p className="text-sm leading-6 text-muted-foreground">
        Preview files before restoring them to their original location. Deleted
        parent folders are restored with their files. Conflicting paths stay in
        Trash.
      </p>
      {!files.length ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          No deleted items here.
        </p>
      ) : (
        <ul className="divide-y">
          {files.map((file) => (
            <li key={file.id} className="flex min-w-0 items-center gap-3 py-3">
              <button
                type="button"
                className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-lg text-left"
                onClick={() => onOpen(file)}
                aria-label={`${file.is_directory ? "Open folder" : "Preview"} ${file.display_name || file.file_name}`}
              >
                <FileFolderIcon
                  isFolder={file.is_directory}
                  name={file.file_name}
                  size={24}
                />
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {file.display_name || file.file_name}
                  </span>
                  <span className="mt-1 block break-all text-xs text-muted-foreground">
                    {file.file_path}
                  </span>
                  {!file.is_directory && (
                    <span className="text-xs text-muted-foreground">
                      {formatFileSize(file.size_bytes)}
                    </span>
                  )}
                </span>
              </button>
              <Button
                variant="outline"
                className="h-11 min-w-11 gap-2 rounded-lg px-3"
                aria-label={`Restore ${file.display_name || file.file_name}`}
                title="Restore"
                disabled={!!restoring}
                onClick={() => void onRestore(file.id)}
              >
                {restoring === file.id ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : (
                  <RotateCcw aria-hidden="true" className="size-4" />
                )}
                <span className="sr-only sm:not-sr-only">Restore</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      {files.length === 200 && (
        <p className="text-sm text-muted-foreground">
          Showing the first 200 items. Open a folder to see its contents.
        </p>
      )}
    </section>
  );
}

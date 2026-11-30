"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "@jayantgoyal/web-ui/sonner";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { PendingIndicator } from "@jayantgoyal/web-ui/pending-indicator";
import type { DirectoryListingItem } from "@/lib/file-manager/types";
import { QuickCapture } from "./quick-capture";
import { ArrowLeft, FolderPlus, Upload } from "lucide-react";
import { QuickToolHeaderActions } from "@jayantgoyal/web-ui/application-quick-tools";
import { UploadDialog } from "@/components/file-manager/upload-dialog";
import { CreateFolderDialog } from "@/components/file-manager/create-folder-dialog";
import { QuickToolPanelState } from "./panel-state";

type RecentFile = Pick<
  DirectoryListingItem,
  "id" | "file_name" | "display_name" | "file_path"
>;

export function QuickFilePicker() {
  const [files, setFiles] = useState<RecentFile[]>();
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [attachment, setAttachment] = useState<{ id: string; name: string }>();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/files?recent=1", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load recent files.");
        const result = (await response.json()) as { files: RecentFile[] };
        if (!controller.signal.aborted) setFiles(result.files);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFiles(undefined);
        if (!controller.signal.aborted)
          setError("Could not load recent files.");
      });
    return () => controller.abort();
  }, [refresh]);

  if (attachment)
    return (
      <div className="space-y-3">
        <QuickToolHeaderActions>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Back to files"
            onClick={() => setAttachment(undefined)}
          >
            <ArrowLeft aria-hidden="true" />
          </Button>
        </QuickToolHeaderActions>
        <QuickCapture attachment={attachment} />
      </div>
    );

  const query = search.trim().toLowerCase();
  const visibleFiles = files?.filter((file) =>
    `${file.display_name ?? ""} ${file.file_name} ${file.file_path}`
      .toLowerCase()
      .includes(query),
  );

  return (
    <div className="space-y-3">
      <QuickToolHeaderActions>
        {error ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setError("");
              setFiles(undefined);
              setRefresh((count) => count + 1);
            }}
          >
            Retry
          </Button>
        ) : (
          <>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="New folder"
              title="New folder"
              onClick={() => setFolderOpen(true)}
            >
              <FolderPlus aria-hidden="true" />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Upload files"
              title="Upload files"
              onClick={() => setUploadOpen(true)}
            >
              <Upload aria-hidden="true" />
            </Button>
          </>
        )}
      </QuickToolHeaderActions>
      {!!files?.length && (
        <Input
          aria-label="Search recent files"
          placeholder="Search recent files"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      )}
      {error ? (
        <QuickToolPanelState
          alert
          title="Files Unavailable"
          description="Your recent files could not be loaded. Try again using the action above."
        />
      ) : visibleFiles?.length ? (
        <ul className="divide-y rounded-lg border px-3">
          {visibleFiles.map((file) => {
            const name = file.display_name || file.file_name;
            return (
              <li key={file.id} className="space-y-2 py-3">
                <p className="break-all text-sm font-medium">{name}</p>
                {file.file_path !== `/${name}` && (
                  <p className="break-all text-xs text-muted-foreground">
                    {file.file_path}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Copy name for ${name}`}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(name);
                        toast.success("File name copied.");
                      } catch {
                        toast.error(
                          "Clipboard unavailable. Select and copy the file name.",
                        );
                      }
                    }}
                  >
                    Copy name
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Attach ${name} to a new card`}
                    onClick={() => setAttachment({ id: file.id, name })}
                  >
                    Attach to card
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : query ? (
        <p className="text-sm text-muted-foreground">
          No matching recent files.
        </p>
      ) : files ? (
        <QuickToolPanelState
          title="No Recent Files"
          description="Upload files or create a folder using the actions above."
        />
      ) : null}
      <Button asChild className="w-full">
        <Link href="/files">Open File Manager</Link>
      </Button>
      {!files && !error && (
        <PendingIndicator label="Loading files" className="min-h-8" />
      )}
      <UploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        directoryPath="/"
        onSuccess={() => {
          setError("");
          setRefresh((count) => count + 1);
        }}
      />
      <CreateFolderDialog
        open={folderOpen}
        onOpenChange={setFolderOpen}
        parentPath="/"
        onSuccess={() => {
          setError("");
          setRefresh((count) => count + 1);
        }}
      />
    </div>
  );
}

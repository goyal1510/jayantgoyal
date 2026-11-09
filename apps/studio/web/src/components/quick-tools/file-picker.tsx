"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import type { DirectoryListingItem } from "@/lib/file-manager/types";
import { QuickCapture } from "./quick-capture";

type RecentFile = Pick<
  DirectoryListingItem,
  "id" | "file_name" | "display_name" | "file_path"
>;

export function QuickFilePicker() {
  const [files, setFiles] = useState<RecentFile[]>();
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [attachment, setAttachment] = useState<{ id: string; name: string }>();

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
        if (!controller.signal.aborted)
          setError("Could not load recent files.");
      });
    return () => controller.abort();
  }, [refresh]);

  if (attachment)
    return (
      <div className="space-y-3">
        <Button
          size="sm"
          variant="outline"
          onClick={() => setAttachment(undefined)}
        >
          Back to files
        </Button>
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
      {!!files?.length && (
        <Input
          aria-label="Search recent files"
          placeholder="Search recent files"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      )}
      {error ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setError("");
              setRefresh((count) => count + 1);
            }}
          >
            Retry
          </Button>
        </div>
      ) : !visibleFiles ? (
        <p role="status" className="text-sm">
          Loading files…
        </p>
      ) : visibleFiles.length ? (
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
                        setNotice("File name copied.");
                      } catch {
                        setNotice(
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
      ) : null}
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
      <Button asChild className="w-full">
        <Link href="/files">Open File Manager</Link>
      </Button>
    </div>
  );
}

"use client";

import { FileFolderIcon } from "@/components/file-manager/file-icons";
import { Button } from "@jayantgoyal/web-ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
} from "@jayantgoyal/web-ui/dropdown-menu";
import {
  ContextMenu,
  ContextMenuTrigger,
} from "@jayantgoyal/web-ui/context-menu";
import { MoreHorizontal } from "lucide-react";
import { formatFileSize, formatDate } from "@/lib/file-manager/format-utils";
import type { DirectoryListingItem } from "@/lib/file-manager/types";
import {
  FileItemDropdownContent,
  FileItemContextContent,
} from "@/components/file-manager/file-item-actions";

interface FileListViewProps {
  files: DirectoryListingItem[];
  onItemClick: (file: DirectoryListingItem) => void;
  onDownload: (e: React.MouseEvent, file: DirectoryListingItem) => void;
  onRename: (e: React.MouseEvent, file: DirectoryListingItem) => void;
  onDelete: (e: React.MouseEvent, file: DirectoryListingItem) => void;
  onMove: (e: React.MouseEvent, file: DirectoryListingItem) => void;
  onCopy: (e: React.MouseEvent, file: DirectoryListingItem) => void;
}

export function FileListView({
  files,
  onItemClick,
  onDownload,
  onRename,
  onDelete,
  onMove,
  onCopy,
}: FileListViewProps) {
  const handlers = {
    onView: onItemClick,
    onDownload,
    onRename,
    onMove,
    onCopy,
    onDelete,
  };

  return (
    <div className="min-w-0">
      <div
        aria-hidden="true"
        className="hidden grid-cols-[minmax(0,1fr)_6rem_6rem_10rem_2.75rem] gap-4 border-b py-3 text-sm text-muted-foreground lg:grid"
      >
        <span>Name</span>
        <span className="text-right">Size</span>
        <span>Type</span>
        <span>Modified</span>
        <span />
      </div>
      <div className="divide-y">
        {files.map((file) => {
          const displayName = file.display_name || file.file_name;
          const fileType = file.is_directory
            ? "Folder"
            : file.file_type || "File";
          return (
            <ContextMenu key={file.id}>
              <ContextMenuTrigger asChild>
                <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_2.75rem] items-center gap-3 py-2 transition-colors hover:bg-accent/50 lg:grid-cols-[minmax(0,1fr)_6rem_6rem_10rem_2.75rem] lg:gap-4">
                  <button
                    type="button"
                    onClick={() => onItemClick(file)}
                    className="flex min-h-12 min-w-0 items-center gap-3 rounded-lg px-2 text-left focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <FileFolderIcon
                      isFolder={file.is_directory}
                      name={file.file_name}
                      size={24}
                    />
                    <span className="min-w-0">
                      <span
                        className="block truncate text-sm font-medium"
                        title={displayName}
                      >
                        {displayName}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground lg:hidden">
                        {file.is_directory
                          ? "Folder"
                          : formatFileSize(file.size_bytes || 0)}{" "}
                        · {formatDate(file.updated_at)}
                      </span>
                    </span>
                  </button>
                  <span className="hidden text-right text-sm text-muted-foreground lg:block">
                    {file.is_directory
                      ? "—"
                      : formatFileSize(file.size_bytes || 0)}
                  </span>
                  <span className="hidden truncate text-sm capitalize text-muted-foreground lg:block">
                    {fileType}
                  </span>
                  <span className="hidden text-sm text-muted-foreground lg:block">
                    {formatDate(file.updated_at)}
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11 rounded-lg"
                        aria-label={`Actions for ${displayName}`}
                      >
                        <MoreHorizontal aria-hidden="true" className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <FileItemDropdownContent file={file} handlers={handlers} />
                  </DropdownMenu>
                </div>
              </ContextMenuTrigger>
              <FileItemContextContent file={file} handlers={handlers} />
            </ContextMenu>
          );
        })}
      </div>
    </div>
  );
}

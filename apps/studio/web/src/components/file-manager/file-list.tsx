"use client";

import { useState } from "react";
import { toast } from "@jayantgoyal/web-ui/sonner";
import { FolderPlus, Upload } from "lucide-react";

import { PendingIndicator } from "@jayantgoyal/web-ui/pending-indicator";
import { Button } from "@jayantgoyal/web-ui/button";
import { Card } from "@jayantgoyal/web-ui/card";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";
import { CreateFolderDialog } from "@/components/file-manager/create-folder-dialog";
import { RenameDialog } from "@/components/file-manager/rename-dialog";
import { DeleteDialog } from "@/components/file-manager/delete-dialog";
import { UploadDialog } from "@/components/file-manager/upload-dialog";
import { FileViewer } from "@/components/file-manager/file-viewer";
import { MoveDialog } from "@/components/file-manager/move-dialog";
import { CopyDialog } from "@/components/file-manager/copy-dialog";
import { TrashFiles } from "./trash-files";
import { FileListToolbar } from "@/components/file-manager/file-list-toolbar";
import { FileGridView } from "@/components/file-manager/file-grid-view";
import { FileListView } from "@/components/file-manager/file-list-view";
import { useFileList } from "@/components/file-manager/use-file-list";

interface FileListProps {
  initialPath?: string;
  trash?: boolean;
}

export function FileList({ initialPath = "/", trash = false }: FileListProps) {
  const {
    files,
    loadError,
    showTrash,
    currentPath,
    sortField,
    sortOrder,
    viewMode,
    loading,
    selectedFile,
    createFolderOpen,
    uploadDialogOpen,
    renameDialogOpen,
    deleteDialogOpen,
    moveDialogOpen,
    copyDialogOpen,
    fileViewerOpen,
    setViewMode,
    setCreateFolderOpen,
    setUploadDialogOpen,
    setRenameDialogOpen,
    setDeleteDialogOpen,
    setMoveDialogOpen,
    setCopyDialogOpen,
    setFileViewerOpen,
    setSelectedFile,
    handleItemClick,
    handleRefresh,
    handleRename,
    handleDelete,
    handleMove,
    handleCopy,
    handleDownload,
    handleSortFieldChange,
    handleSortOrderToggle,
    navigateToPath,
  } = useFileList({ initialPath, trash });

  const [filter, setFilter] = useState({
    path: currentPath,
    trash: showTrash,
    query: "",
  });
  const query =
    filter.path === currentPath && filter.trash === showTrash
      ? filter.query
      : "";
  const visibleFiles = files.filter((file) =>
    (file.display_name || file.file_name)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const [restoring, setRestoring] = useState<string | null>(null);
  const restore = async (id: string) => {
    setRestoring(id);
    try {
      const response = await fetch(`/api/files/${id}/restore`, {
        method: "POST",
      });
      const result = await response.json();
      if (!response.ok || !result.success)
        throw new Error(result.error || "Unable to restore file.");
      toast.success("Restored");
      setFileViewerOpen(false);
      setSelectedFile(null);
      if (currentPath !== "/") navigateToPath("/");
      else handleRefresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to restore.",
      );
    } finally {
      setRestoring(null);
    }
  };
  return (
    <div className="space-y-4">
      <CompactPageHeader
        title={showTrash ? "Trash" : "Files"}
        actions={
          !showTrash && (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="min-h-11 min-w-11 rounded-lg px-3 sm:min-h-10"
                title="New folder"
                onClick={() => setCreateFolderOpen(true)}
              >
                <FolderPlus aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">New folder</span>
              </Button>
              <Button
                type="button"
                size="sm"
                className="min-h-11 min-w-11 rounded-lg px-3 sm:min-h-10"
                title="Upload files"
                onClick={() => setUploadDialogOpen(true)}
              >
                <Upload aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Upload files</span>
              </Button>
            </>
          )
        }
      />
      <FileListToolbar
        currentPath={currentPath}
        rootLabel={showTrash ? "Trash" : "Files"}
        hideViewControls={showTrash}
        query={query}
        onQueryChange={(next) =>
          setFilter({ path: currentPath, trash: showTrash, query: next })
        }
        sortField={sortField}
        sortOrder={sortOrder}
        viewMode={viewMode}
        onSortFieldChange={handleSortFieldChange}
        onSortOrderToggle={handleSortOrderToggle}
        onViewModeChange={setViewMode}
        onBreadcrumbClick={navigateToPath}
      />

      {loading && files.length === 0 ? (
        <PendingIndicator label="Loading files" className="min-h-32" />
      ) : loadError ? (
        <Card className="space-y-3 p-6" role="alert">
          <p>{loadError}</p>
          <Button variant="outline" onClick={handleRefresh}>
            Retry loading folder
          </Button>
        </Card>
      ) : showTrash ? (
        <TrashFiles
          files={visibleFiles}
          restoring={restoring}
          onOpen={handleItemClick}
          onRestore={restore}
        />
      ) : files.length === 0 ? (
        <Card className="p-12">
          <div className="text-center space-y-2">
            <p className="text-muted-foreground">This folder is empty</p>
            <p className="text-sm text-muted-foreground">
              Upload files or create folders to get started
            </p>
          </div>
        </Card>
      ) : (
        <div className="relative">
          {loading && (
            <PendingIndicator
              label="Refreshing files"
              className="pointer-events-none absolute inset-0 z-10"
            />
          )}
          <div inert={loading}>
            {!visibleFiles.length && (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No files match your search.
              </p>
            )}
            {viewMode === "grid" && (
              <FileGridView
                files={visibleFiles}
                onItemClick={handleItemClick}
                onDownload={handleDownload}
                onRename={handleRename}
                onDelete={handleDelete}
                onMove={handleMove}
                onCopy={handleCopy}
              />
            )}

            {viewMode === "list" && (
              <FileListView
                files={visibleFiles}
                onItemClick={handleItemClick}
                onDownload={handleDownload}
                onRename={handleRename}
                onDelete={handleDelete}
                onMove={handleMove}
                onCopy={handleCopy}
              />
            )}
          </div>
        </div>
      )}

      <CreateFolderDialog
        open={createFolderOpen}
        onOpenChange={setCreateFolderOpen}
        parentPath={currentPath}
        onSuccess={handleRefresh}
      />
      <UploadDialog
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
        directoryPath={currentPath}
        onSuccess={handleRefresh}
      />
      <RenameDialog
        open={renameDialogOpen}
        onOpenChange={setRenameDialogOpen}
        file={selectedFile}
        onSuccess={handleRefresh}
      />
      <DeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        file={selectedFile}
        onSuccess={handleRefresh}
      />
      <MoveDialog
        open={moveDialogOpen}
        onOpenChange={setMoveDialogOpen}
        file={selectedFile}
        onSuccess={handleRefresh}
      />
      <CopyDialog
        open={copyDialogOpen}
        onOpenChange={setCopyDialogOpen}
        file={selectedFile}
        onSuccess={handleRefresh}
      />
      <FileViewer
        open={fileViewerOpen}
        onOpenChange={setFileViewerOpen}
        file={selectedFile}
        files={files}
        trash={showTrash}
        onRestore={
          showTrash ? () => selectedFile && restore(selectedFile.id) : undefined
        }
        restoring={!!restoring}
        onFileChange={setSelectedFile}
      />
    </div>
  );
}

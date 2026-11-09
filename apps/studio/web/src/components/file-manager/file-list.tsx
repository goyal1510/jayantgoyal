"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FolderPlus, Upload } from "lucide-react";

import { Spinner } from "@jayantgoyal/web-ui/spinner";
import { PageSpinner } from "@jayantgoyal/web-ui/page-spinner";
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
import { FileListToolbar } from "@/components/file-manager/file-list-toolbar";
import { FileGridView } from "@/components/file-manager/file-grid-view";
import { FileListView } from "@/components/file-manager/file-list-view";
import { useFileList } from "@/components/file-manager/use-file-list";

interface FileListProps {
  initialPath?: string;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function FileList({ initialPath = "/" }: FileListProps) {
  const {
    files,
    loadError,
    showTrash,
    setShowTrash,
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
  } = useFileList();

  const [restoring, setRestoring] = useState<string | null>(null);
  const restore = async (id: string) => {
    setRestoring(id);
    try {
      const response=await fetch(`/api/files/${id}/restore`,{method:"POST"});
      const result=await response.json();
      if(!response.ok || !result.success) throw new Error(result.error || "Unable to restore file.");
      toast.success("Restored");handleRefresh();
    } catch(error) {toast.error(error instanceof Error ? error.message : "Unable to restore.");}
    finally {setRestoring(null);}
  };
  return (
    <div className="space-y-4">
      <CompactPageHeader
        title="File Manager"
        actions={
          !showTrash && (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setCreateFolderOpen(true)}
              >
                <FolderPlus aria-hidden="true" />
                New folder
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setUploadDialogOpen(true)}
              >
                <Upload aria-hidden="true" />
                Upload files
              </Button>
            </>
          )
        }
      />
      <div
        role="group"
        aria-label="File view"
        className="flex gap-1 border-b pb-2"
      >
        <Button
          size="sm"
          variant={!showTrash ? "secondary" : "ghost"}
          aria-pressed={!showTrash}
          onClick={() => setShowTrash(false)}
        >
          Files
        </Button>
        <Button
          size="sm"
          variant={showTrash ? "secondary" : "ghost"}
          aria-pressed={showTrash}
          onClick={() => setShowTrash(true)}
        >
          Trash
        </Button>
      </div>
      {!showTrash && (
        <FileListToolbar
          currentPath={currentPath}
          sortField={sortField}
          sortOrder={sortOrder}
          viewMode={viewMode}
          onSortFieldChange={handleSortFieldChange}
          onSortOrderToggle={handleSortOrderToggle}
          onViewModeChange={setViewMode}
          onBreadcrumbClick={navigateToPath}
        />
      )}

      {loading && files.length === 0 ? (
        <PageSpinner />
      ) : loadError ? (
        <Card className="space-y-3 p-6" role="alert"><p>{loadError}</p><Button variant="outline" onClick={handleRefresh}>Retry loading folder</Button></Card>
      ) : showTrash ? (
        <Card className="p-5"><p className="mb-3 text-sm text-muted-foreground">Restore deleted items and their deleted parent folders. Path conflicts leave everything in trash. Showing up to 200 items.</p>{files.length === 0 ? <p>Trash is empty.</p> : <ul className="divide-y">{files.map(file => <li key={file.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="min-w-0 break-all">{file.file_path}</span><Button disabled={!!restoring} variant="outline" onClick={() => void restore(file.id)}>{restoring===file.id ? "Restoring…" : "Restore"}</Button></li>)}</ul>}</Card>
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
          {loading && files.length > 0 && (
            <div className="absolute inset-0 bg-background/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
              <Spinner size="md" />
            </div>
          )}
          <>
            <FileGridView
              files={files}
              viewMode={viewMode}
              onItemClick={handleItemClick}
              onDownload={handleDownload}
              onRename={handleRename}
              onDelete={handleDelete}
              onMove={handleMove}
              onCopy={handleCopy}
            />

            {viewMode === "list" && (
              <FileListView
                files={files}
                onItemClick={handleItemClick}
                onDownload={handleDownload}
                onRename={handleRename}
                onDelete={handleDelete}
                onMove={handleMove}
                onCopy={handleCopy}
              />
            )}
          </>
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
        onFileChange={setSelectedFile}
      />
    </div>
  );
}

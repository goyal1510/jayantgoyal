"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import type { DirectoryListingItem } from "@/lib/file-manager/types";

import { useFilePreferences } from "./use-file-preferences";

type SortField = "name" | "date" | "size" | "type";
type SortOrder = "asc" | "desc";
type ViewMode = "grid" | "list";

export function useFileList() {
  const router = useRouter();
  const pathname = usePathname();

  const [showTrash, setShowTrash] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [files, setFiles] = React.useState<DirectoryListingItem[]>([]);

  const [currentPath, setCurrentPath] = React.useState(() => {
    if (pathname.startsWith("/files")) {
      const pathPart = pathname.replace(/^\/files\/?/, "").trim();
      if (pathPart) {
        const path = pathPart.startsWith("/") ? pathPart : `/${pathPart}`;
        return path.endsWith("/") ? path : `${path}/`;
      }
    }
    return "/";
  });
  const { preferences, setPreferences } = useFilePreferences();
  const sortField = preferences.sort;
  const sortOrder = preferences.order;
  const viewMode = preferences.view;
  const setSortField = (sort: SortField) =>
    setPreferences((p) => ({ ...p, sort }));
  const setSortOrder = (
    order: SortOrder | ((previous: SortOrder) => SortOrder),
  ) =>
    setPreferences((p) => ({
      ...p,
      order: typeof order === "function" ? order(p.order) : order,
    }));
  const setViewMode = (view: ViewMode) =>
    setPreferences((p) => ({ ...p, view }));
  const [loading, setLoading] = React.useState(true);

  // Dialog states
  const [createFolderOpen, setCreateFolderOpen] = React.useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = React.useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [moveDialogOpen, setMoveDialogOpen] = React.useState(false);
  const [copyDialogOpen, setCopyDialogOpen] = React.useState(false);
  const [fileViewerOpen, setFileViewerOpen] = React.useState(false);
  const [selectedFile, setSelectedFile] =
    React.useState<DirectoryListingItem | null>(null);

  const requestRef = React.useRef<AbortController | null>(null);

  const pathToUrl = React.useCallback((path: string): string => {
    if (path === "/" || path === "") return "/files";
    const cleanPath = path.replace(/^\/+|\/+$/g, "");
    if (!cleanPath) return "/files";
    const segments = cleanPath.split("/").filter(Boolean);
    return `/files/${segments.join("/")}`;
  }, []);

  const urlToPath = React.useCallback((url: string): string => {
    if (url === "/files" || url === "/files/") return "/";
    let pathPart = url.replace(/^\/files\/?/, "").trim();
    if (!pathPart) return "/";
    try {
      if (pathPart.includes("%")) {
        pathPart = decodeURIComponent(pathPart);
      }
    } catch {
      // If decoding fails, use as-is
    }
    const path = pathPart.startsWith("/") ? pathPart : `/${pathPart}`;
    return path.endsWith("/") ? path : `${path}/`;
  }, []);

  const navigateToPath = React.useCallback(
    (path: string) => {
      const normalizedPath =
        path === "/" ? "/" : path.endsWith("/") ? path : `${path}/`;
      const url = pathToUrl(normalizedPath);
      router.push(url);
    },
    [router, pathToUrl],
  );

  React.useEffect(() => {
    if (pathname.startsWith("/files")) {
      const urlPath = urlToPath(pathname);
      setCurrentPath(urlPath);
    } else {
      setCurrentPath("/");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const fetchFiles = React.useCallback(
    async (path: string) => {
      requestRef.current?.abort();
      const controller = new AbortController();
      requestRef.current = controller;
      setLoading(true);
      setLoadError(null);
      try {
        const params = new URLSearchParams({
          path,
          sort: sortField,
          order: sortOrder,
          trash: showTrash ? "1" : "0",
        });
        const response = await fetch(`/api/files?${params}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || "Failed to fetch files");
        if (!controller.signal.aborted) setFiles(data.files || []);
      } catch (err) {
        if (!controller.signal.aborted) {
          const message =
            err instanceof Error ? err.message : "Unable to load files";
          setLoadError(message);
          setFiles([]);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [sortField, sortOrder, showTrash],
  );

  React.useEffect(() => {
    void fetchFiles(currentPath);
    return () => requestRef.current?.abort();
  }, [currentPath, fetchFiles]);

  const handleItemClick = (file: DirectoryListingItem) => {
    if (file.is_directory) {
      const folderPath = file.file_path.endsWith("/")
        ? file.file_path
        : `${file.file_path}/`;
      navigateToPath(folderPath);
    } else {
      setSelectedFile(file);
      setFileViewerOpen(true);
    }
  };

  const handleRefresh = React.useCallback(() => {
    fetchFiles(currentPath);
  }, [currentPath, fetchFiles]);

  const handleRename = (e: React.MouseEvent, file: DirectoryListingItem) => {
    e.stopPropagation();
    setSelectedFile(file);
    setRenameDialogOpen(true);
  };

  const handleDelete = (e: React.MouseEvent, file: DirectoryListingItem) => {
    e.stopPropagation();
    setSelectedFile(file);
    setDeleteDialogOpen(true);
  };

  const handleMove = (e: React.MouseEvent, file: DirectoryListingItem) => {
    e.stopPropagation();
    setSelectedFile(file);
    setMoveDialogOpen(true);
  };

  const handleCopy = (e: React.MouseEvent, file: DirectoryListingItem) => {
    e.stopPropagation();
    setSelectedFile(file);
    setCopyDialogOpen(true);
  };

  const handleDownload = async (
    e: React.MouseEvent,
    file: DirectoryListingItem,
  ) => {
    e.stopPropagation();
    if (file.is_directory) return;

    try {
      const response = await fetch(`/api/files/${file.id}`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        toast.error(data.error || "Failed to get download link");
        return;
      }

      const fileResponse = await fetch(data.file.url);
      if (!fileResponse.ok) throw new Error("Download unavailable");
      const blob = await fileResponse.blob();

      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download =
        data.file.display_name || data.file.original_filename || file.file_name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);

      toast.success("Download started");
    } catch {
      toast.error("Failed to download file");
    }
  };

  const handleSortFieldChange = (field: SortField) => {
    setSortField(field);
    setSortOrder("asc");
  };

  const handleSortOrderToggle = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  return {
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
  };
}

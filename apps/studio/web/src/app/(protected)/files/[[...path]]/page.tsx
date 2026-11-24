import type { Metadata } from "next";
import { FileList } from "@/components/file-manager/file-list";

export const metadata: Metadata = {
  title: "File Manager",
  description:
    "Cloud file manager with folders, upload, download, and file preview support.",
};

export default async function FilesPage({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  return <FileList initialPath={path.length ? `/${path.join("/")}/` : "/"} />;
}

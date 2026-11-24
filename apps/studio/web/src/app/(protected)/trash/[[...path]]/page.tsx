import type { Metadata } from "next";
import { FileList } from "@/components/file-manager/file-list";

export const metadata: Metadata = {
  title: "Trash",
  description: "Preview and restore your deleted files and folders.",
  robots: { index: false, follow: false },
};

export default async function TrashPage({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  return (
    <FileList trash initialPath={path.length ? `/${path.join("/")}/` : "/"} />
  );
}

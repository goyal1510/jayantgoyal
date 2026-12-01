import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpreadsheetClient } from "@/components/spreadsheet/lab";

export const metadata: Metadata = {
  title: "Spreadsheet",
  robots: { index: false, follow: false },
};

export default async function SpreadsheetPage({
  params,
}: {
  params: Promise<{ workbookId: string }>;
}) {
  const { workbookId } = await params;
  if (workbookId !== "new" && !/^[0-9a-f-]{36}$/i.test(workbookId)) notFound();
  return <SpreadsheetClient key={workbookId} fileId={workbookId} />;
}

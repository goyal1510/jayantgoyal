import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpreadsheetLab } from "@/components/spreadsheet/lab";

export const metadata: Metadata = {
  title: "Spreadsheet Lab",
  robots: { index: false, follow: false },
};

/** Development-only synthetic preview. Cloud operations retain normal account authorization. */
export default function SpreadsheetLabPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <SpreadsheetLab />;
}

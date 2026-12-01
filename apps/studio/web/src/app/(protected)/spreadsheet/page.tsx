import type { Metadata } from "next";
import { SpreadsheetDashboard } from "@/components/spreadsheet/dashboard";

export const metadata: Metadata = {
  title: "Spreadsheets",
  robots: { index: false, follow: false },
};
export default function SpreadsheetsPage() {
  return <SpreadsheetDashboard />;
}

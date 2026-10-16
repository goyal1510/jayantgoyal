import type { Metadata } from "next";
import { FinancePage } from "@/components/finance/finance-page";
export const metadata: Metadata = {
  title: "Categories | Expense Tracker",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <FinancePage view="categories" />;
}

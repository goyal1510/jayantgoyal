import type { Metadata } from "next";
import { FinancePage } from "@/components/finance/finance-page";
export const metadata: Metadata = {
  title: "New Record | Expense Tracker",
  description:
    "Private accounts, income, expenses, transfers and monthly budgets.",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <FinancePage view="entry" />;
}

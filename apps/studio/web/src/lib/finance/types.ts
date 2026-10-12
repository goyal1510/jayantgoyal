export type FinanceKind = "expense" | "income" | "transfer";
export interface FinanceAccount {
  id: string;
  name: string;
  kind: "bank" | "cash" | "wallet" | "savings" | "credit";
  icon: string;
  color: string;
  opening_minor: number;
  balance_minor: string;
  archived: boolean;
}
export interface FinanceCategory {
  id: string;
  parent_id: string | null;
  name: string;
  kind: "expense" | "income";
  icon: string;
  color: string;
  position: number;
  archived: boolean;
  actual_minor: string;
}
export interface FinanceRecord {
  id: string;
  kind: FinanceKind;
  account_id: string;
  destination_id: string | null;
  category_id: string | null;
  amount_minor: number;
  occurred_on: string;
  note: string;
}
export interface FinanceBudget {
  id: string;
  month: string;
  kind: "expense" | "income";
  category_id: string | null;
  amount_minor: number;
}
interface FinanceSettings {
  currency: string;
  show_decimals: boolean;
  default_account_id: string | null;
  default_view?: string;
  date_format?: string;
}
export interface FinanceData {
  accounts: FinanceAccount[];
  categories: FinanceCategory[];
  records: FinanceRecord[];
  budgets: FinanceBudget[];
  settings: FinanceSettings;
  expense_minor: string;
  income_minor: string;
  total: number;
  page: number;
}

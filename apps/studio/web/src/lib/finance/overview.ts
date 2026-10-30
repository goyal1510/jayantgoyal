import { sql } from "drizzle-orm";
import type { FinanceCategory } from "./types";

/** One statement keeps balances and category rollups on the same database snapshot. */
export function financeOverview(period: string) {
  return sql<{
    categories: FinanceCategory[];
    accounts: unknown[];
  }>`(with recursive tree as (
 select id ancestor,id descendant,user_id from studio.finance_categories where user_id=(select auth.uid())
 union all select tree.ancestor,child.id,tree.user_id from tree join studio.finance_categories child on child.parent_id=tree.descendant and child.user_id=tree.user_id
), month_records as (
 select * from studio.finance_transactions where user_id=(select auth.uid())
 and occurred_on>=date_trunc('month',${period}::date)::date and occurred_on<(date_trunc('month',${period}::date)+interval '1 month')::date
), category_totals as (
 select tree.ancestor,sum(record.amount_minor)::text total from tree join month_records record on record.category_id=tree.descendant group by tree.ancestor
)
select jsonb_build_object(
 'accounts',coalesce((select jsonb_agg(to_jsonb(account)||jsonb_build_object('balance_minor',(
   account.opening_minor+coalesce((select sum(case when record.kind='income' then record.amount_minor else -record.amount_minor end) from studio.finance_transactions record where record.user_id=account.user_id and record.account_id=account.id),0)
   +coalesce((select sum(amount_minor) from studio.finance_transactions record where record.user_id=account.user_id and record.destination_id=account.id),0)
 )::text) order by account.created_at) from studio.finance_accounts account where account.user_id=(select auth.uid())),'[]'::jsonb),
 'categories',coalesce((select jsonb_agg(to_jsonb(category)||jsonb_build_object('actual_minor',coalesce(total.total,'0')) order by category.position,category.name) from studio.finance_categories category left join category_totals total on total.ancestor=category.id where category.user_id=(select auth.uid())),'[]'::jsonb),
 'expense_minor',coalesce((select sum(amount_minor)::text from month_records where kind='expense'),'0'),
 'income_minor',coalesce((select sum(amount_minor)::text from month_records where kind='income'),'0')
))`;
}

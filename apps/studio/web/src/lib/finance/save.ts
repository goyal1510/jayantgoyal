import type { SupabaseClient } from "@supabase/supabase-js";
import { CURRENCIES } from "./money";
import { date, minor } from "./validation";
import { choice, optionalUuid, text, uuid } from "@/lib/workspaces/validation";

/** Allows only explicitly supported fields/tables, with RLS-bound owner predicates. */
export async function mutateFinance(
  client: SupabaseClient,
  userId: string,
  body: Record<string, unknown>,
) {
  const action = body.action;
  let table: string;
  let values: Record<string, unknown>;
  if (action === "settings.save") {
    const currency = choice(body.currency, CURRENCIES);
    const { error } = await client
      .schema("studio")
      .from("finance_settings")
      .upsert({
        user_id: userId,
        currency,
        show_decimals: body.show_decimals !== false,
        default_account_id: optionalUuid(body.default_account_id),
        default_view: choice(body.default_view ?? "records", [
          "records",
          "accounts",
          "categories",
          "budgets",
          "analysis",
        ]),
        date_format: choice(body.date_format ?? "dd/mm/yyyy", [
          "dd/mm/yyyy",
          "yyyy-mm-dd",
        ]),
      });
    return error;
  }
  if (action === "record.delete" || action === "budget.delete") {
    const { error } = await client
      .schema("studio")
      .from(
        action === "record.delete" ? "finance_transactions" : "finance_budgets",
      )
      .delete()
      .eq("id", uuid(body.id))
      .eq("user_id", userId)
      .select("id")
      .single();
    return error;
  }
  if (action === "account.archive" || action === "category.archive") {
    const { error } = await client
      .schema("studio")
      .from(
        action === "account.archive"
          ? "finance_accounts"
          : "finance_categories",
      )
      .update({ archived: body.archived === true })
      .eq("id", uuid(body.id))
      .eq("user_id", userId)
      .select("id")
      .single();
    return error;
  }
  if (typeof body.note === "string" && body.note.length > 2000) throw new Error("Notes must fit within 2,000 characters.");
  const appearance = {
    icon: typeof body.icon === "string" ? text(body.icon, 40) : "wallet",
    color: choice(body.color ?? "sage", [
      "sage",
      "blue",
      "lavender",
      "rose",
      "amber",
    ]),
  };
  if (action === "account.save") {
    table = "finance_accounts";
    values = {
      name: text(body.name),
      kind: choice(body.kind, ["bank", "cash", "wallet", "savings", "credit"]),
      opening_minor: minor(body.opening_minor, true),
      ...appearance,
    };
  } else if (action === "category.save") {
    table = "finance_categories";
    values = {
      name: text(body.name),
      kind: choice(body.kind, ["expense", "income"]),
      parent_id: optionalUuid(body.parent_id),
      position:
        typeof body.position === "number" && Number.isSafeInteger(body.position)
          ? body.position
          : 0,
      ...appearance,
    };
  } else if (action === "record.save") {
    table = "finance_transactions";
    const kind = choice(body.kind, ["expense", "income", "transfer"]);
    values = {
      kind,
      account_id: uuid(body.account_id),
      destination_id: kind === "transfer" ? uuid(body.destination_id) : null,
      category_id: kind !== "transfer" ? uuid(body.category_id) : null,
      amount_minor: minor(body.amount_minor),
      occurred_on: date(body.occurred_on),
      note: typeof body.note === "string" ? body.note : "",
    };
  } else if (action === "budget.save") {
    table = "finance_budgets";
    const period = date(body.month);
    if (!period.endsWith("-01"))
      throw new Error("Budgets start on the first day of a month.");
    values = {
      month: period,
      kind: choice(body.kind, ["expense", "income"]),
      category_id: optionalUuid(body.category_id),
      amount_minor: minor(body.amount_minor),
    };
  } else throw new Error("Unsupported finance action.");
  const id = optionalUuid(body.id);
  if (id) {
    const { error } = await client
      .schema("studio")
      .from(table)
      .update(values)
      .eq("id", id)
      .eq("user_id", userId)
      .select("id")
      .single();
    return error;
  }
  const clientId = optionalUuid(body.client_id);
  const { error } = await client
    .schema("studio")
    .from(table)
    .insert({
      ...values,
      user_id: userId,
      ...(clientId ? { id: clientId } : {}),
    })
    .select("id")
    .single();
  return error;
}

"use client";
import { Button } from "@jayantgoyal/web-ui/button";
import { ItemIcon } from "@/components/workspace/appearance-picker";
import { activeCategory, categoryPath } from "@/lib/finance/categories";
import type {
  FinanceData,
  FinanceAccount,
  FinanceCategory,
} from "@/lib/finance/types";
export function FinanceStructureLists({
  data,
  view,
  amount,
  archive,
  onEditAccount,
  onEditCategory,
}: {
  data: FinanceData;
  view: string;
  amount: (value: string | number) => string;
  archive: (
    type: "account" | "category",
    item: FinanceAccount | FinanceCategory,
  ) => Promise<void>;
  onEditAccount: (item?: FinanceAccount) => void;
  onEditCategory: (item?: FinanceCategory) => void;
}) {
  return (
    <>
      {" "}
      {view === "accounts" && (
        <section className="space-y-4">
          <Button onClick={() => onEditAccount()}>Create account</Button>
          <ul className="divide-y">
            {data.accounts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
                <ItemIcon icon={a.icon} color={a.color} />
                <div className="flex-1">
                  <p className="font-medium">
                    {a.name}
                    {a.archived && " (archived)"}
                  </p>
                  <p className="text-sm text-muted-foreground">{a.kind}</p>
                </div>
                <strong className="tabular-nums">
                  {amount(a.balance_minor)}
                </strong>
                <Button variant="ghost" onClick={() => onEditAccount(a)}>
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => void archive("account", a)}
                >
                  {a.archived ? "Unarchive" : "Archive"}
                </Button>
              </li>
            ))}
          </ul>
          {!data.accounts.length && (
            <p className="text-muted-foreground">
              Create the accounts where your money sits. Set the currency in
              Settings first.
            </p>
          )}
        </section>
      )}
      {view === "categories" && (
        <section className="space-y-4">
          <Button onClick={() => onEditCategory()}>
            Create category or group
          </Button>
          <p className="text-sm text-muted-foreground">
            Income and expense trees are separate. Parent totals include their
            subgroups.
          </p>
          <ul className="divide-y">
            {[...data.categories]
              .sort((a, b) =>
                categoryPath(a.id, data.categories).localeCompare(
                  categoryPath(b.id, data.categories),
                ),
              )
              .map((c) => (
                <li
                  key={c.id}
                  className="flex flex-wrap items-center gap-3 py-3"
                >
                  <ItemIcon icon={c.icon} color={c.color} />
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-medium">
                      {categoryPath(c.id, data.categories)}
                      {!activeCategory(c, data.categories) && " (archived)"}
                    </p>
                    <p className="text-sm text-muted-foreground">{c.kind}</p>
                  </div>
                  <span>{amount(c.actual_minor)}</span>
                  <Button variant="ghost" onClick={() => onEditCategory(c)}>
                    Edit / move
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => void archive("category", c)}
                  >
                    {c.archived ? "Unarchive" : "Archive"}
                  </Button>
                </li>
              ))}
          </ul>
        </section>
      )}
    </>
  );
}

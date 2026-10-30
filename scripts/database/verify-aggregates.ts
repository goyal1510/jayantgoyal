import {
  validateFinanceWrite,
  validateCurrency,
} from "../../apps/studio/web/src/lib/finance/integrity";
import assert from "node:assert/strict";
import { sql } from "drizzle-orm";
import { createDatabase } from "@jayantgoyal/database/node";
import { readExperienceTotal } from "../../apps/portfolio/web/src/lib/portfolio/experience-data";
import {
  withPublicDatabase,
  withPublicBackendDatabase,
  withUserDatabase,
  withBackendDatabase,
} from "../../packages/web/auth/src/database";
import { financeOverview } from "../../apps/studio/web/src/lib/finance/overview";
import { runStudioCommand } from "../../apps/studio/web/src/lib/database/commands";

type Client = Parameters<typeof withUserDatabase>[1];
/** Exact aggregate semantics and hidden-row boundaries, with only disposable fixtures. */
export async function verifyAggregates(
  owner: ReturnType<typeof createDatabase>,
  client: Client,
  denied: Client,
  use: (product: string) => void,
) {
  use("portfolio");
  const reset = () => owner.db.execute(sql`delete from portfolio.experience`);
  const total = async (expected: number) =>
    assert.equal((await readExperienceTotal()).total_months, expected);
  await reset();
  await total(0);
  await owner.db.execute(
    sql`insert into portfolio.experience(company,role,start_date,end_date,count_in_experience) values('Excluded','Student','2020-01-01','2020-12-31',false)`,
  );
  await total(0);
  await owner.db.execute(
    sql`insert into portfolio.experience(company,role,start_date,end_date,count_in_experience) values('First','Engineer','2020-01-01','2020-06-30',true),('Overlap','Engineer','2020-06-01','2020-12-31',true)`,
  );
  await total(12);
  await reset();
  await owner.db.execute(
    sql`insert into portfolio.experience(company,role,start_date,end_date,count_in_experience) values('Before gap','Engineer','2020-01-01','2020-01-31',true),('After gap','Engineer','2020-03-01','2020-03-31',true)`,
  );
  await total(2);
  await reset();
  await owner.db.execute(
    sql`insert into portfolio.experience(company,role,start_date,end_date,count_in_experience) values('Adjacent','Engineer','2020-01-01','2020-01-31',true),('Adjacent','Engineer','2020-02-01','2020-02-29',true)`,
  );
  await total(2);
  await reset();
  await owner.db.execute(
    sql`insert into portfolio.experience(company,role,start_date,count_in_experience) values('Future','Engineer',(now() at time zone 'UTC')::date+100,true)`,
  );
  await total(0);
  await owner.db.execute(
    sql`insert into portfolio.experience(company,role,start_date,count_in_experience,is_visible) values('Hidden','Engineer',((now() at time zone 'UTC')::date-interval '1 year')::date,true,false)`,
  );
  await total(12);
  assert.equal(
    (
      await withPublicDatabase((tx) =>
        tx.execute(
          sql`select * from portfolio.experience where not is_visible`,
        ),
      )
    ).length,
    0,
  );
  await assert.rejects(
    withPublicBackendDatabase((tx) =>
      tx.execute(sql`select company from portfolio.experience`),
    ),
  );
  await assert.rejects(
    withPublicDatabase((tx) =>
      tx.execute(sql`select * from portfolio.contact_rate_limits`),
    ),
  );
  for (const invalid of [
    sql`insert into portfolio.experience(company,role,count_in_experience) values('Invalid','Engineer',true)`,
    sql`insert into portfolio.experience(company,role,start_date,end_date) values('Invalid','Engineer','2025-03-03','2025-03-02')`,
    sql`insert into portfolio.experience(company,role,start_date) values('Invalid','Engineer','infinity')`,
  ])
    await assert.rejects(owner.db.execute(invalid));
  await reset();

  use("studio");
  await withBackendDatabase("studio", client, async (tx, user) => {
    await tx.execute(
      sql`insert into studio.finance_settings(user_id) values(${user}::uuid) on conflict do nothing`,
    );
    const [bank] = await tx.execute(
      sql`insert into studio.finance_accounts(user_id,name,kind,opening_minor) values(auth.uid(),'Bank aggregate test','bank',100000) returning id`,
    );
    const [cash] = await tx.execute(
      sql`insert into studio.finance_accounts(user_id,name,kind) values(auth.uid(),'Cash aggregate test','cash') returning id`,
    );
    const [food] = await tx.execute(
      sql`insert into studio.finance_categories(user_id,name,kind) values(auth.uid(),'Food aggregate test','expense') returning id`,
    );
    const [grocery] = await tx.execute(
      sql`insert into studio.finance_categories(user_id,parent_id,name,kind) values(auth.uid(),${food!.id}::uuid,'Groceries','expense') returning id`,
    );
    const [salary] = await tx.execute(
      sql`insert into studio.finance_categories(user_id,name,kind) values(auth.uid(),'Salary aggregate test','income') returning id`,
    );
    await tx.execute(
      sql`insert into studio.finance_transactions(user_id,kind,account_id,category_id,amount_minor,occurred_on) values(auth.uid(),'income',${bank!.id}::uuid,${salary!.id}::uuid,20000,'2026-10-12'),(auth.uid(),'expense',${bank!.id}::uuid,${grocery!.id}::uuid,5000,'2026-10-12')`,
    );
    await tx.execute(
      sql`insert into studio.finance_transactions(user_id,kind,account_id,destination_id,amount_minor,occurred_on) values(auth.uid(),'transfer',${bank!.id}::uuid,${cash!.id}::uuid,10000,'2026-10-12')`,
    );
    for (const invalid of [
      sql`delete from studio.finance_settings where user_id=auth.uid()`,
      sql`insert into studio.finance_transactions(user_id,kind,account_id,destination_id,amount_minor,occurred_on) values(auth.uid(),'transfer',${bank!.id}::uuid,${bank!.id}::uuid,100,'2026-10-12')`,
    ])
      await assert.rejects(
        tx.transaction(async (savepoint) => {
          await savepoint.execute(invalid);
        }),
      );
    await assert.rejects(
      tx.transaction((savepoint) =>
        validateFinanceWrite(
          savepoint,
          user,
          "finance_categories",
          "update",
          { parent_id: grocery!.id },
          String(food!.id),
        ),
      ),
    );
    await assert.rejects(
      tx.transaction((savepoint) => validateCurrency(savepoint, user, "EUR")),
    );
    const [row] = await tx.execute(
      sql`select ${financeOverview("2026-10-01")} as value`,
    );
    const overview = row!.value as {
      accounts: { id: string; balance_minor: string }[];
      categories: { id: string; actual_minor: string }[];
      income_minor: string;
      expense_minor: string;
    };
    assert.equal(overview.income_minor, "20000");
    assert.equal(overview.expense_minor, "5000");
    assert.equal(
      overview.accounts.find((a) => a.id === bank!.id)!.balance_minor,
      "105000",
    );
    assert.equal(
      overview.accounts.find((a) => a.id === cash!.id)!.balance_minor,
      "10000",
    );
    assert.equal(
      overview.categories.find((c) => c.id === food!.id)!.actual_minor,
      "5000",
    );
  });
  const backup = await runStudioCommand<{ finance_transactions: unknown[] }>(
    client,
    "studio.finance_backup",
  );
  assert.equal(backup.data!.finance_transactions.length, 3);
  const other = await runStudioCommand<{ finance_transactions: unknown[] }>(
    denied,
    "studio.finance_backup",
  );
  assert.equal(other.data!.finance_transactions.length, 0);
  console.log(
    "Aggregate checks passed: overlap/gaps/leap dates/future and hidden career entries, private column isolation, exact finance balances, transfers, category rollups and owner isolation.",
  );
}

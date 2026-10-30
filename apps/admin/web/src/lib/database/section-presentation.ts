import "server-only";
import { sql } from "drizzle-orm";
import { databaseError, requireCapability } from "@jayantgoyal/database";
import { runData } from "@jayantgoyal/web-auth/data";

/** Copy and navigation commit together; JSON projection preserves the API response. */
export function saveSectionPresentation(
  client: Parameters<typeof runData>[0],
  args: { p_section_key: string; p_copy: unknown; p_navigation?: unknown },
) {
  return runData(
    client,
    async (tx) => {
      await requireCapability(tx, "portfolio.content.update");
      const copy = sql`${JSON.stringify(args.p_copy)}::jsonb`;
      const [labels] = await tx.execute(
        sql`select jsonb_typeof(coalesce(${copy}->'labels','{}'::jsonb))='object' as valid`,
      );
      if (!labels!.valid) databaseError("P0001");
      const [saved] = await tx.execute(sql`with saved as (
      insert into portfolio.section_content(section_key,eyebrow,headline,accent,description,supporting_text,labels,is_visible)
      values(${args.p_section_key},${copy}->>'eyebrow',${copy}->>'headline',${copy}->>'accent',${copy}->>'description',${copy}->>'supporting_text',coalesce(${copy}->'labels','{}'::jsonb),(${copy}->>'is_visible')::boolean)
      on conflict(section_key) do update set eyebrow=excluded.eyebrow,headline=excluded.headline,accent=excluded.accent,description=excluded.description,supporting_text=excluded.supporting_text,labels=excluded.labels,is_visible=excluded.is_visible returning *
    ) select to_jsonb(saved) as value from saved`);
      let navigation: unknown = null;
      if (args.p_navigation != null) {
        const nav = sql`${JSON.stringify(args.p_navigation)}::jsonb`;
        const [row] = await tx.execute(sql`with saved as (
        insert into portfolio.nav_items(section_id,label,note,sort_order,is_visible) values(${args.p_section_key},${nav}->>'label',${nav}->>'note',(${nav}->>'sort_order')::integer,(${nav}->>'is_visible')::boolean)
        on conflict(section_id) do update set label=excluded.label,note=excluded.note,sort_order=excluded.sort_order,is_visible=excluded.is_visible returning *
      ) select to_jsonb(saved) as value from saved`);
        navigation = row!.value;
      }
      return { sectionContent: saved!.value, navigation };
    },
    true,
  );
}

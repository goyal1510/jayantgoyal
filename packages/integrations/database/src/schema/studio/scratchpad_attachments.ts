// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  foreignKey,
  index,
  primaryKey,
  pgPolicy,
  type PgTableExtraConfigValue,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";
import { studioFileEntries } from "../studio/file_entries";
import { studioScratchpadEntries } from "../studio/scratchpad_entries";

export const studioScratchpadAttachments = studio
  .table(
    "scratchpad_attachments",
    {
      user_id: uuid("user_id").notNull(),
      entry_id: uuid("entry_id").notNull(),
      file_id: uuid("file_id").notNull(),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("scratchpad_child_delete_owned", {
        as: "permissive",
        for: "delete",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND (( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.delete'::text) AS has_capability)))",
        ),
      }),
      pgPolicy("scratchpad_child_insert_owned", {
        as: "permissive",
        for: "insert",
        to: ["authenticated", "jg_studio"],
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND (( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.create'::text) AS has_capability) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability)))",
        ),
      }),
      pgPolicy("scratchpad_read_owned", {
        as: "permissive",
        for: "select",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.read'::text) AS has_capability))",
        ),
      }),
      pgPolicy("scratchpad_update_owned", {
        as: "permissive",
        for: "update",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability))",
        ),
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.scratchpad.update'::text) AS has_capability))",
        ),
      }),
      primaryKey({
        name: "scratchpad_attachments_pkey",
        columns: [t["entry_id"], t["file_id"]],
      }),
      foreignKey({
        name: "scratchpad_attachments_entry_id_user_id_fkey",
        columns: [t["entry_id"], t["user_id"]],
        foreignColumns: [
          studioScratchpadEntries["id"],
          studioScratchpadEntries["user_id"],
        ],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      foreignKey({
        name: "scratchpad_attachments_file_id_user_id_fkey",
        columns: [t["file_id"], t["user_id"]],
        foreignColumns: [studioFileEntries["id"], studioFileEntries["user_id"]],
      })
        .onDelete("no action")
        .onUpdate("no action"),
      index("scratchpad_attachment_file_owner").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["file_id"].asc().nullsLast(),
      ),
      index("scratchpad_attachment_owner").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["entry_id"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();

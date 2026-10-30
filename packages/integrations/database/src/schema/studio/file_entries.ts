import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";

export const studioFileEntries = studio
  .table(
    "file_entries",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      bucket_id: text("bucket_id")
        .notNull()
        .default(sql.raw("'studio-files'::text")),
      storage_path: text("storage_path"),
      original_filename: text("original_filename"),
      display_name: text("display_name"),
      mime_type: text("mime_type").notNull(),
      size_bytes: bigint("size_bytes", { mode: "bigint" })
        .notNull()
        .default(sql.raw("0")),
      file_path: text("file_path").notNull(),
      file_name: text("file_name").notNull(),
      is_directory: boolean("is_directory").notNull().default(sql.raw("false")),
      child_count: integer("child_count").notNull().default(sql.raw("0")),
      file_type: text("file_type").notNull(),
      user_id: uuid("user_id").notNull(),
      parent_id: uuid("parent_id"),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
      updated_at: timestamp("updated_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()"))
        .$onUpdateFn(() => sql`now()`),
      deleted_at: timestamp("deleted_at", {
        withTimezone: true,
        mode: "string",
      }),
      is_deleted: boolean("is_deleted").notNull().default(sql.raw("false")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("file_entries_delete_owned", {
        as: "permissive",
        for: "delete",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.files.delete'::text) AS has_capability))",
        ),
      }),
      pgPolicy("file_entries_insert_owned", {
        as: "permissive",
        for: "insert",
        to: ["authenticated", "jg_studio"],
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.files.create'::text) AS has_capability))",
        ),
      }),
      pgPolicy("file_entries_select_owned", {
        as: "permissive",
        for: "select",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.files.read'::text) AS has_capability))",
        ),
      }),
      pgPolicy("file_entries_update_owned", {
        as: "permissive",
        for: "update",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.files.update'::text) AS has_capability))",
        ),
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.files.update'::text) AS has_capability))",
        ),
      }),
      primaryKey({ name: "file_entries_pkey", columns: [t["id"]] }),
      unique("file_entries_owner_key").on(t.id, t.user_id),
      check("file_entries_child_count_check", sql.raw("(child_count >= 0)")),
      check(
        "file_entries_deletion_state_check",
        sql.raw("(is_deleted = (deleted_at IS NOT NULL))"),
      ),
      check("file_entries_size_check", sql.raw("(size_bytes >= 0)")),
      foreignKey({
        name: "file_manager_files_parent_id_fkey",
        columns: [t["parent_id"]],
        foreignColumns: [t["id"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      index("file_active_document_order")
        .using(
          "btree",
          t["user_id"].asc().nullsLast(),
          t["created_at"].desc().nullsFirst(),
        )
        .where(sql.raw("((NOT is_deleted) AND (NOT is_directory))")),
      uniqueIndex("file_entries_live_path_key")
        .using(
          "btree",
          t["user_id"].asc().nullsLast(),
          t["file_path"].asc().nullsLast(),
          t["is_deleted"].asc().nullsLast(),
        )
        .where(sql.raw("(NOT is_deleted)")),
      index("idx_fm_files_created_at").using(
        "btree",
        t["created_at"].asc().nullsLast(),
      ),
      index("idx_fm_files_file_path").using(
        "btree",
        t["file_path"].asc().nullsLast(),
      ),
      index("idx_fm_files_file_type").using(
        "btree",
        t["file_type"].asc().nullsLast(),
      ),
      index("idx_fm_files_is_directory").using(
        "btree",
        t["is_directory"].asc().nullsLast(),
      ),
      index("idx_fm_files_parent_id").using(
        "btree",
        t["parent_id"].asc().nullsLast(),
      ),
      index("idx_fm_files_path_prefix")
        .using(
          "btree",
          t["user_id"].asc().nullsLast(),
          t["file_path"].asc().nullsLast().op("text_pattern_ops"),
        )
        .where(sql.raw("(NOT is_deleted)")),
      index("idx_fm_files_user_id").using(
        "btree",
        t["user_id"].asc().nullsLast(),
      ),
      index("idx_fm_files_user_parent")
        .using(
          "btree",
          t["user_id"].asc().nullsLast(),
          t["parent_id"].asc().nullsLast(),
        )
        .where(sql.raw("(NOT is_deleted)")),
      index("idx_fm_files_user_parent_type")
        .using(
          "btree",
          t["user_id"].asc().nullsLast(),
          t["parent_id"].asc().nullsLast(),
          t["file_type"].asc().nullsLast(),
        )
        .where(sql.raw("(NOT is_deleted)")),
    ],
  )
  .enableRLS();

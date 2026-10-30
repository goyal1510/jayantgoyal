


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "studio";


ALTER SCHEMA "studio" OWNER TO "postgres";


CREATE TYPE "studio"."game_session_status" AS ENUM (
    'waiting',
    'active',
    'completed',
    'abandoned'
);


ALTER TYPE "studio"."game_session_status" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."assert_file_actor"("p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO ''
    AS $$
begin
  if (select auth.uid()) is null
    or p_user_id is distinct from (select auth.uid()) then
    raise exception using
      errcode = '42501',
      message = 'The file operation is not owned by the authenticated user';
  end if;

  if not (select iam_private.has_capability('studio.files.read')) then
    raise exception using
      errcode = '42501',
      message = 'Studio file access is not assigned';
  end if;
end;
$$;


ALTER FUNCTION "studio"."assert_file_actor"("p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."create_directory_path"("p_user_id" "uuid", "p_directory_path" "text") RETURNS "uuid"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  path_parts text[];
  current_path text := '/';
  parent_entry_id uuid;
  directory_entry_id uuid;
  part text;
begin
  perform studio.assert_file_actor(p_user_id);

  if not (select iam_private.has_capability('studio.files.create')) then
    raise exception using errcode = '42501', message = 'Studio file creation is not assigned';
  end if;

  path_parts := string_to_array(trim(both '/' from p_directory_path), '/');

  insert into studio.file_entries (
    user_id,
    bucket_id,
    storage_path,
    original_filename,
    file_path,
    file_name,
    display_name,
    mime_type,
    file_type,
    is_directory,
    parent_id
  )
  values (
    p_user_id,
    'studio-files',
    null,
    null,
    '/',
    '',
    'Root',
    'inode/directory',
    'directory',
    true,
    null
  )
  on conflict (user_id, file_path, is_deleted)
    where not is_deleted do nothing;

  select entry.id
  into parent_entry_id
  from studio.file_entries entry
  where entry.user_id = p_user_id
    and entry.file_path = '/'
    and not entry.is_deleted;

  if p_directory_path in ('', '/')
    or array_length(path_parts, 1) is null then
    return parent_entry_id;
  end if;

  foreach part in array path_parts loop
    if nullif(btrim(part), '') is null then
      raise exception using errcode = '22023', message = 'Directory path contains an empty segment';
    end if;

    current_path := current_path || part || '/';
    insert into studio.file_entries (
      user_id,
      bucket_id,
      storage_path,
      original_filename,
      file_path,
      file_name,
      display_name,
      mime_type,
      file_type,
      is_directory,
      parent_id
    )
    values (
      p_user_id,
      'studio-files',
      null,
      null,
      current_path,
      part,
      part,
      'inode/directory',
      'directory',
      true,
      parent_entry_id
    )
    on conflict (user_id, file_path, is_deleted)
      where not is_deleted
    do update set updated_at = now()
    returning id into directory_entry_id;

    parent_entry_id := directory_entry_id;
  end loop;

  return parent_entry_id;
end;
$$;


ALTER FUNCTION "studio"."create_directory_path"("p_user_id" "uuid", "p_directory_path" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."create_scratchpad_board"("p_name" "text") RETURNS "uuid"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare result uuid;
begin
 if (select auth.uid()) is null or not (select iam_private.has_capability('studio.scratchpad.create')) then raise exception using errcode='42501',message='Board creation is not assigned';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 insert into studio.scratchpad_boards(user_id,name,is_default) values(auth.uid(),p_name,not exists(select 1 from studio.scratchpad_boards where user_id=auth.uid())) returning id into result;
 insert into studio.scratchpad_statuses(user_id,board_id,name,color,position)
 select auth.uid(),result,status.name,status.color,status.position from(values('Inbox','sage',0),('In progress','blue',100),('Done','lavender',200)) status(name,color,position);
 return result;
end $$;


ALTER FUNCTION "studio"."create_scratchpad_board"("p_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."finance_backup"() RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO ''
    AS $_$
declare resource text;size bigint;begin
 if auth.uid() is null or not iam_private.has_capability('studio.finance.read') then raise exception using errcode='42501',message='Finance read access is not assigned';end if;
 foreach resource in array array['finance_accounts','finance_categories','finance_transactions','finance_budgets','finance_settings'] loop
   execute format('select count(*) from studio.%I where user_id=$1',resource) into size using auth.uid();
   if size>100000 then raise exception using errcode='54000',message='This export is too large; export filtered record pages instead';end if;
 end loop;
 return jsonb_build_object(
 'finance_accounts',coalesce((select jsonb_agg(to_jsonb(item) order by id) from studio.finance_accounts item where user_id=auth.uid()),'[]'::jsonb),
 'finance_categories',coalesce((select jsonb_agg(to_jsonb(item) order by id) from studio.finance_categories item where user_id=auth.uid()),'[]'::jsonb),
 'finance_transactions',coalesce((select jsonb_agg(to_jsonb(item) order by id) from studio.finance_transactions item where user_id=auth.uid()),'[]'::jsonb),
 'finance_budgets',coalesce((select jsonb_agg(to_jsonb(item) order by id) from studio.finance_budgets item where user_id=auth.uid()),'[]'::jsonb),
 'finance_settings',coalesce((select jsonb_agg(to_jsonb(item)) from studio.finance_settings item where user_id=auth.uid()),'[]'::jsonb));
end $_$;


ALTER FUNCTION "studio"."finance_backup"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."finance_overview"("p_month" "date") RETURNS "jsonb"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
with recursive tree as (
 select id ancestor,id descendant,user_id from studio.finance_categories where user_id=(select auth.uid())
 union all select tree.ancestor,child.id,tree.user_id from tree join studio.finance_categories child on child.parent_id=tree.descendant and child.user_id=tree.user_id
), month_records as (
 select * from studio.finance_transactions where user_id=(select auth.uid())
 and occurred_on>=date_trunc('month',p_month)::date and occurred_on<(date_trunc('month',p_month)+interval '1 month')::date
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
);
$$;


ALTER FUNCTION "studio"."finance_overview"("p_month" "date") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."generate_storage_path"("p_user_id" "uuid", "p_file_name" "text") RETURNS "text"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $_$
declare
  file_extension text;
begin
  perform studio.assert_file_actor(p_user_id);
  file_extension := substring(p_file_name from '\.([^\.]+)$');

  return p_user_id::text || '/' || extensions.gen_random_uuid()::text
    || case
      when file_extension is not null then '.' || file_extension
      else ''
    end;
end;
$_$;


ALTER FUNCTION "studio"."generate_storage_path"("p_user_id" "uuid", "p_file_name" "text") OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "studio"."file_entries" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "bucket_id" "text" DEFAULT 'studio-files'::"text" NOT NULL,
    "storage_path" "text",
    "original_filename" "text",
    "display_name" "text",
    "mime_type" "text" NOT NULL,
    "size_bytes" bigint DEFAULT 0 NOT NULL,
    "file_path" "text" NOT NULL,
    "file_name" "text" NOT NULL,
    "is_directory" boolean DEFAULT false NOT NULL,
    "child_count" integer DEFAULT 0 NOT NULL,
    "file_type" "text" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "parent_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "deleted_at" timestamp with time zone,
    "is_deleted" boolean DEFAULT false NOT NULL,
    CONSTRAINT "file_entries_child_count_check" CHECK (("child_count" >= 0)),
    CONSTRAINT "file_entries_deletion_state_check" CHECK (("is_deleted" = ("deleted_at" IS NOT NULL))),
    CONSTRAINT "file_entries_size_check" CHECK (("size_bytes" >= 0))
);


ALTER TABLE "studio"."file_entries" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."get_file_by_path"("p_user_id" "uuid", "p_file_path" "text") RETURNS SETOF "studio"."file_entries"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO ''
    AS $$
begin
  perform studio.assert_file_actor(p_user_id);

  return query
  select entry.*
  from studio.file_entries entry
  where entry.user_id = p_user_id
    and entry.file_path = p_file_path
    and not entry.is_deleted;
end;
$$;


ALTER FUNCTION "studio"."get_file_by_path"("p_user_id" "uuid", "p_file_path" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."handle_soft_delete"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
 if new.is_deleted and not old.is_deleted then
   if auth.uid() is distinct from new.user_id or not iam_private.has_capability('studio.files.delete') then
     raise exception using errcode='42501',message='Studio file deletion is not assigned';
   end if;
   new.deleted_at:=now();
   if new.parent_id is not null then
     update studio.file_entries set child_count=greatest(child_count-1,0),updated_at=now() where id=new.parent_id and user_id=new.user_id;
   end if;
 end if;
 return new;
end $$;


ALTER FUNCTION "studio"."handle_soft_delete"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."initialize_finance_settings"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,2));
 insert into studio.finance_settings(user_id) values(new.user_id) on conflict(user_id) do nothing;
 return new;
end $$;


ALTER FUNCTION "studio"."initialize_finance_settings"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."list_directory"("p_user_id" "uuid", "p_directory_path" "text" DEFAULT '/'::"text") RETURNS TABLE("id" "uuid", "file_path" "text", "file_name" "text", "display_name" "text", "mime_type" "text", "size_bytes" bigint, "file_type" "text", "is_directory" boolean, "child_count" integer, "created_at" timestamp with time zone, "updated_at" timestamp with time zone)
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO ''
    AS $$
declare
  directory_id uuid;
begin
  perform studio.assert_file_actor(p_user_id);

  select entry.id
  into directory_id
  from studio.file_entries entry
  where entry.user_id = p_user_id
    and entry.file_path = p_directory_path
    and entry.is_directory
    and not entry.is_deleted;

  if directory_id is null then
    raise exception using errcode = 'P0002', message = 'Directory not found';
  end if;

  return query
  select
    entry.id,
    entry.file_path,
    entry.file_name,
    entry.display_name,
    entry.mime_type,
    entry.size_bytes,
    entry.file_type,
    entry.is_directory,
    entry.child_count,
    entry.created_at,
    entry.updated_at
  from studio.file_entries entry
  where entry.user_id = p_user_id
    and entry.parent_id = directory_id
    and not entry.is_deleted
  order by entry.is_directory desc, entry.file_name;
end;
$$;


ALTER FUNCTION "studio"."list_directory"("p_user_id" "uuid", "p_directory_path" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."protect_scratchpad_structure"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
 if tg_table_name='scratchpad_boards' then
   if old.is_default and auth.uid() is not null then raise exception using errcode='22023',message='The default board cannot be deleted';end if;
 else
   perform pg_advisory_xact_lock(hashtextextended(old.board_id::text,3));
   if exists(select 1 from studio.scratchpad_boards where id=old.board_id) and (select count(*) from studio.scratchpad_statuses where board_id=old.board_id)<=1 then
     raise exception using errcode='22023',message='Keep at least one status in a board';
   end if;
 end if;
 return old;
end $$;


ALTER FUNCTION "studio"."protect_scratchpad_structure"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."record_game_action"("p_actor_user_id" "uuid", "p_session_id" "uuid", "p_participant_id" "uuid", "p_move_number" integer, "p_move_payload" "jsonb", "p_resulting_state" "jsonb", "p_next_turn_participant_id" "uuid", "p_winner_participant_id" "uuid", "p_session_status" "studio"."game_session_status", "p_completed_at" timestamp with time zone, "p_result_outcome" "text" DEFAULT NULL::"text", "p_result_winner_participant_id" "uuid" DEFAULT NULL::"uuid", "p_result_summary" "jsonb" DEFAULT NULL::"jsonb") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  current_session studio.game_sessions%rowtype;
  next_move_number integer;
begin
  if not iam_private.user_has_capability(
    p_actor_user_id,
    'studio.games.play'
  ) then
    raise exception using errcode = '42501', message = 'Studio game access is not assigned';
  end if;

  select session.*
  into current_session
  from studio.game_sessions session
  where session.id = p_session_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Game session not found';
  end if;

  if current_session.status <> 'active'::studio.game_session_status then
    raise exception using errcode = 'P0001', message = 'Game session is no longer active';
  end if;

  if not exists (
    select 1
    from studio.game_session_participants participant
    where participant.id = p_participant_id
      and participant.session_id = p_session_id
      and participant.user_id = p_actor_user_id
      and participant.left_at is null
  ) then
    raise exception using errcode = '42501', message = 'Actor is not the active participant';
  end if;

  if p_next_turn_participant_id is not null and not exists (
    select 1
    from studio.game_session_participants participant
    where participant.id = p_next_turn_participant_id
      and participant.session_id = p_session_id
      and participant.left_at is null
  ) then
    raise exception using errcode = '23503', message = 'Next participant does not belong to this session';
  end if;

  if p_winner_participant_id is not null and not exists (
    select 1
    from studio.game_session_participants participant
    where participant.id = p_winner_participant_id
      and participant.session_id = p_session_id
  ) then
    raise exception using errcode = '23503', message = 'Winner does not belong to this session';
  end if;

  if p_result_winner_participant_id is not null and not exists (
    select 1
    from studio.game_session_participants participant
    where participant.id = p_result_winner_participant_id
      and participant.session_id = p_session_id
  ) then
    raise exception using errcode = '23503', message = 'Result winner does not belong to this session';
  end if;

  select coalesce(max(move.move_number), 0) + 1
  into next_move_number
  from studio.game_session_moves move
  where move.session_id = p_session_id;

  if p_move_number <> next_move_number then
    raise exception using
      errcode = 'P0001',
      message = 'Game state changed before this action was committed';
  end if;

  insert into studio.game_session_moves (
    session_id,
    participant_id,
    move_number,
    move_payload,
    resulting_state
  )
  values (
    p_session_id,
    p_participant_id,
    p_move_number,
    p_move_payload,
    p_resulting_state
  );

  if p_result_outcome is not null then
    insert into studio.game_session_results (
      session_id,
      winner_participant_id,
      outcome,
      summary
    )
    values (
      p_session_id,
      p_result_winner_participant_id,
      p_result_outcome,
      coalesce(p_result_summary, '{}'::jsonb)
    )
    on conflict (session_id) do update
      set winner_participant_id = excluded.winner_participant_id,
          outcome = excluded.outcome,
          summary = excluded.summary;
  end if;

  update studio.game_sessions
  set state = p_resulting_state,
      current_turn_participant_id = p_next_turn_participant_id,
      winner_participant_id = p_winner_participant_id,
      status = p_session_status,
      completed_at = p_completed_at
  where id = p_session_id;

  return p_move_number;
end;
$$;


ALTER FUNCTION "studio"."record_game_action"("p_actor_user_id" "uuid", "p_session_id" "uuid", "p_participant_id" "uuid", "p_move_number" integer, "p_move_payload" "jsonb", "p_resulting_state" "jsonb", "p_next_turn_participant_id" "uuid", "p_winner_participant_id" "uuid", "p_session_status" "studio"."game_session_status", "p_completed_at" timestamp with time zone, "p_result_outcome" "text", "p_result_winner_participant_id" "uuid", "p_result_summary" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."restore_file"("p_file_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  item studio.file_entries;
  affected_ids uuid[];
begin
  perform studio.assert_file_actor((select auth.uid()));
  if not (select iam_private.has_capability('studio.files.update')) then
    raise exception using errcode='42501', message='Studio file restoration is not assigned';
  end if;
  select * into item from studio.file_entries
  where id=p_file_id and user_id=(select auth.uid()) and is_deleted for update;
  if not found then raise exception using errcode='P0002', message='Deleted entry not found'; end if;

  with recursive ancestors as (
    select id,parent_id from studio.file_entries where id=item.id and user_id=item.user_id
    union
    select parent.id,parent.parent_id from studio.file_entries parent join ancestors child on child.parent_id=parent.id
    where parent.user_id=item.user_id
  )
  select array_agg(distinct id) into affected_ids from (
    select id from ancestors
    union
    select id from studio.file_entries where user_id=item.user_id and item.is_directory
      and is_deleted and deleted_at=item.deleted_at
      and left(file_path,length(item.file_path))=item.file_path
  ) selected;

  -- A live-path conflict aborts the complete restore, including ancestors.
  update studio.file_entries set is_deleted=false,deleted_at=null,updated_at=now()
  where user_id=item.user_id and id=any(affected_ids);
  update studio.file_entries parent set child_count=(
    select count(*) from studio.file_entries child where child.parent_id=parent.id and not child.is_deleted
  ),updated_at=now()
  where parent.user_id=item.user_id and parent.is_directory and (
    parent.id=any(affected_ids) or parent.id in (select parent_id from studio.file_entries where id=any(affected_ids))
  );
  return true;
end;
$$;


ALTER FUNCTION "studio"."restore_file"("p_file_id" "uuid") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."scratchpad_entries" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "content" "text" NOT NULL,
    "entry_type" "text" NOT NULL,
    "language" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "board_id" "uuid" NOT NULL,
    "status_id" "uuid" NOT NULL,
    "title" "text" DEFAULT 'Untitled'::"text" NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    "archived" boolean DEFAULT false NOT NULL,
    "due_date" "date",
    "due_time" time(0) without time zone,
    "due_timezone" "text",
    CONSTRAINT "scratchpad_due_fields_check" CHECK (((("due_time" IS NULL) AND ("due_timezone" IS NULL)) OR (("due_time" IS NOT NULL) AND ("due_date" IS NOT NULL) AND ("due_timezone" IS NOT NULL) AND (("length"("due_timezone") >= 1) AND ("length"("due_timezone") <= 100))))),
    CONSTRAINT "scratchpad_entries_title_check" CHECK ((("length"("btrim"("title")) >= 1) AND ("length"("btrim"("title")) <= 140))),
    CONSTRAINT "scratchpad_entries_type_check" CHECK (("entry_type" = ANY (ARRAY['text'::"text", 'code'::"text"])))
);

ALTER TABLE ONLY "studio"."scratchpad_entries" REPLICA IDENTITY FULL;


ALTER TABLE "studio"."scratchpad_entries" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."save_scratchpad_card"("p_id" "uuid", "p_board_id" "uuid", "p_status_id" "uuid", "p_title" "text", "p_content" "text", "p_entry_type" "text", "p_language" "text", "p_position" integer, "p_expected" timestamp with time zone, "p_links" "jsonb", "p_files" "uuid"[], "p_tags" "uuid"[], "p_due_date" "date", "p_due_time" time without time zone, "p_due_timezone" "text") RETURNS "studio"."scratchpad_entries"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare result studio.scratchpad_entries; existing studio.scratchpad_entries; link text;
begin
 if auth.uid() is null then raise exception using errcode='42501',message='Authentication required';end if;
 if length(p_title)>140 or length(p_content)>100000 or p_entry_type not in('text','code') or length(coalesce(p_language,''))>40 or p_position<0 then raise exception using errcode='22023',message='Invalid card fields';end if;
 if p_links is null or jsonb_typeof(p_links)<>'array' or jsonb_array_length(p_links)>20 or coalesce(array_length(p_files,1),0)>20 or coalesce(array_length(p_tags,1),0)>20 then raise exception using errcode='22023',message='Use up to 20 links, files and tags';end if;
 if p_due_time is not null and (p_due_date is null or p_due_timezone is null or not exists(select 1 from pg_catalog.pg_timezone_names where name=p_due_timezone)) then raise exception using errcode='22023',message='A due time needs a date and valid time zone';end if;
 if exists(select 1 from unnest(p_tags) as requested(tag_id) where not exists(select 1 from studio.scratchpad_tags tag where tag.id=requested.tag_id and tag.board_id=p_board_id and tag.user_id=auth.uid())) then raise exception using errcode='22023',message='Tags must belong to this board';end if;
 if p_id is null or p_expected is null then
   if not iam_private.has_capability('studio.scratchpad.create') then raise exception using errcode='42501',message='Card creation is not assigned';end if;
   insert into studio.scratchpad_entries(id,user_id,board_id,status_id,title,content,entry_type,language,position,due_date,due_time,due_timezone)
   values(coalesce(p_id,foundation.uuid_v7()),auth.uid(),p_board_id,p_status_id,p_title,p_content,p_entry_type,case when p_entry_type='code' then p_language else null end,p_position,p_due_date,p_due_time,case when p_due_time is not null then p_due_timezone else null end) returning * into result;
 else
   if not iam_private.has_capability('studio.scratchpad.update') then raise exception using errcode='42501',message='Card updates are not assigned';end if;
   select * into existing from studio.scratchpad_entries where id=p_id and user_id=auth.uid() for update;
   if not found then raise exception using errcode='P0002',message='Card not found';end if;
   if existing.updated_at is distinct from p_expected then raise exception using errcode='40001',message='This card changed on another device. Reload before saving';end if;
   update studio.scratchpad_entries set board_id=p_board_id,status_id=p_status_id,title=p_title,content=p_content,entry_type=p_entry_type,
   language=case when p_entry_type='code' then p_language else null end,position=p_position,updated_at=now(),due_date=p_due_date,due_time=p_due_time,due_timezone=case when p_due_time is not null then p_due_timezone else null end
   where id=p_id and user_id=auth.uid() returning * into result;
 end if;
 if exists(select 1 from unnest(p_files) as requested(file_id) where not exists(select 1 from studio.file_entries file where file.id=requested.file_id and file.user_id=auth.uid() and not file.is_deleted and not file.is_directory)) then raise exception using errcode='22023',message='Attachments must be active files owned by you';end if;
 delete from studio.scratchpad_links where entry_id=result.id and user_id=auth.uid();
 for link in select jsonb_array_elements_text(p_links) loop
   insert into studio.scratchpad_links(user_id,entry_id,url) values(auth.uid(),result.id,link);
 end loop;
 delete from studio.scratchpad_attachments where entry_id=result.id and user_id=auth.uid();
 insert into studio.scratchpad_attachments(user_id,entry_id,file_id) select auth.uid(),result.id,id from(select distinct unnest(p_files) id) files;
 delete from studio.scratchpad_card_tags where entry_id=result.id and user_id=auth.uid();
 insert into studio.scratchpad_card_tags(user_id,board_id,entry_id,tag_id) select auth.uid(),result.board_id,result.id,id from(select distinct unnest(p_tags) id) tags;
 return result;
end $$;


ALTER FUNCTION "studio"."save_scratchpad_card"("p_id" "uuid", "p_board_id" "uuid", "p_status_id" "uuid", "p_title" "text", "p_content" "text", "p_entry_type" "text", "p_language" "text", "p_position" integer, "p_expected" timestamp with time zone, "p_links" "jsonb", "p_files" "uuid"[], "p_tags" "uuid"[], "p_due_date" "date", "p_due_time" time without time zone, "p_due_timezone" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."soft_delete_file"("p_file_id" "uuid", "p_user_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare item studio.file_entries;
begin
  perform studio.assert_file_actor(p_user_id);
  if not (select iam_private.has_capability('studio.files.delete')) then
    raise exception using errcode='42501', message='Studio file deletion is not assigned';
  end if;
  select * into item from studio.file_entries where id=p_file_id and user_id=p_user_id and not is_deleted for update;
  if not found then return false; end if;
  if item.file_path='/' then raise exception using errcode='22023',message='The root folder cannot be deleted'; end if;
  with recursive descendants as (
    select id from studio.file_entries where id=item.id and user_id=p_user_id
    union
    select child.id from studio.file_entries child join descendants parent on child.parent_id=parent.id
    where child.user_id=p_user_id
  )
  update studio.file_entries set is_deleted=true,deleted_at=now(),updated_at=now()
  where user_id=p_user_id and not is_deleted and id in(select id from descendants);
  return true;
end;
$$;


ALTER FUNCTION "studio"."soft_delete_file"("p_file_id" "uuid", "p_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."update_parent_child_count"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if tg_op = 'INSERT' and new.parent_id is not null then
    update studio.file_entries
    set child_count = child_count + 1,
        updated_at = now()
    where id = new.parent_id;
  elsif tg_op = 'DELETE' and old.parent_id is not null and not old.is_deleted then
    update studio.file_entries
    set child_count = greatest(child_count - 1, 0),
        updated_at = now()
    where id = old.parent_id;
  end if;
  return null;
end;
$$;


ALTER FUNCTION "studio"."update_parent_child_count"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."validate_file_type"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  allowed_types text[];
begin
  select category.allowed_mime_types
  into allowed_types
  from studio.file_type_categories category
  where category.type_name = new.file_type;

  if allowed_types is null then
    raise exception 'Unknown file type %', new.file_type;
  end if;

  if not (
    new.mime_type = any(allowed_types)
    or allowed_types @> array['*']
  ) then
    raise exception 'MIME type % is not allowed for file type %', new.mime_type, new.file_type;
  end if;

  return new;
end;
$$;


ALTER FUNCTION "studio"."validate_file_type"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."validate_finance_category"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare parent studio.finance_categories;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,1));
 if new.parent_id is not null then
   select * into parent from studio.finance_categories where id=new.parent_id and user_id=new.user_id;
   if not found or parent.kind<>new.kind then raise exception using errcode='22023',message='Parent category must belong to the same owner and type'; end if;
   if exists(with recursive chain as (
     select id,parent_id from studio.finance_categories where id=new.parent_id and user_id=new.user_id
     union select c.id,c.parent_id from studio.finance_categories c join chain on c.id=chain.parent_id where c.user_id=new.user_id
   ) select 1 from chain where id=new.id) then raise exception using errcode='22023',message='Category hierarchy cannot contain a cycle'; end if;
 end if;
 if tg_op='UPDATE' and new.kind<>old.kind and (
   exists(select 1 from studio.finance_categories where parent_id=old.id)
   or exists(select 1 from studio.finance_transactions where category_id=old.id)
   or exists(select 1 from studio.finance_budgets where category_id=old.id)
 ) then raise exception using errcode='22023',message='A used category cannot change income/expense type'; end if;
 return new;
end $$;


ALTER FUNCTION "studio"."validate_finance_category"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."validate_finance_currency"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,2));
 if tg_op='UPDATE' and new.currency<>old.currency and exists(select 1 from studio.finance_accounts where user_id=new.user_id) then
   raise exception using errcode='22023',message='Currency is fixed once accounts exist; amounts cannot be relabeled';
 end if;
 return new;
end $$;


ALTER FUNCTION "studio"."validate_finance_currency"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "studio"."validate_finance_record"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare category studio.finance_categories;
begin
 if new.category_id is not null then
   select * into category from studio.finance_categories where id=new.category_id and user_id=new.user_id;
   if not found or category.kind<>new.kind then raise exception using errcode='22023',message='Category type must match the transaction or budget'; end if;
   if exists(with recursive chain as(
     select id,parent_id,archived from studio.finance_categories where id=category.id and user_id=new.user_id
     union select c.id,c.parent_id,c.archived from studio.finance_categories c join chain on c.id=chain.parent_id where c.user_id=new.user_id
   )select 1 from chain where archived) then raise exception using errcode='22023',message='Archived categories cannot receive new records'; end if;
 end if;
 if tg_table_name='finance_transactions' then
 if (
   not exists(select 1 from studio.finance_accounts where id=new.account_id and user_id=new.user_id and not archived)
   or(new.destination_id is not null and not exists(select 1 from studio.finance_accounts where id=new.destination_id and user_id=new.user_id and not archived))
 ) then raise exception using errcode='22023',message='Select active accounts owned by you'; end if;
 end if;
 return new;
end $$;


ALTER FUNCTION "studio"."validate_finance_record"() OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."file_type_categories" (
    "type_name" "text" NOT NULL,
    "display_name" "text" NOT NULL,
    "icon" "text",
    "allowed_mime_types" "text"[] NOT NULL,
    "max_size_bytes" bigint DEFAULT 104857600,
    "can_preview" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "studio"."file_type_categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."finance_accounts" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "kind" "text" NOT NULL,
    "icon" "text" DEFAULT 'wallet'::"text" NOT NULL,
    "color" "text" DEFAULT 'sage'::"text" NOT NULL,
    "opening_minor" bigint DEFAULT 0 NOT NULL,
    "archived" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "finance_accounts_kind_check" CHECK (("kind" = ANY (ARRAY['bank'::"text", 'cash'::"text", 'wallet'::"text", 'savings'::"text", 'credit'::"text"]))),
    CONSTRAINT "finance_accounts_name_check" CHECK ((("length"("btrim"("name")) >= 1) AND ("length"("btrim"("name")) <= 120))),
    CONSTRAINT "finance_accounts_opening_minor_check" CHECK (("abs"("opening_minor") <= '999999999999'::bigint))
);


ALTER TABLE "studio"."finance_accounts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."finance_budgets" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "month" "date" NOT NULL,
    "kind" "text" NOT NULL,
    "category_id" "uuid",
    "amount_minor" bigint NOT NULL,
    CONSTRAINT "finance_budgets_amount_minor_check" CHECK ((("amount_minor" >= 1) AND ("amount_minor" <= '999999999999'::bigint))),
    CONSTRAINT "finance_budgets_kind_check" CHECK (("kind" = ANY (ARRAY['expense'::"text", 'income'::"text"]))),
    CONSTRAINT "finance_budgets_month_check" CHECK ((EXTRACT(day FROM "month") = (1)::numeric))
);


ALTER TABLE "studio"."finance_budgets" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."finance_categories" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "parent_id" "uuid",
    "name" "text" NOT NULL,
    "kind" "text" NOT NULL,
    "icon" "text" DEFAULT 'tag'::"text" NOT NULL,
    "color" "text" DEFAULT 'sage'::"text" NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    "archived" boolean DEFAULT false NOT NULL,
    CONSTRAINT "finance_categories_kind_check" CHECK (("kind" = ANY (ARRAY['expense'::"text", 'income'::"text"]))),
    CONSTRAINT "finance_categories_name_check" CHECK ((("length"("btrim"("name")) >= 1) AND ("length"("btrim"("name")) <= 120)))
);


ALTER TABLE "studio"."finance_categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."finance_settings" (
    "user_id" "uuid" NOT NULL,
    "currency" "text" DEFAULT 'INR'::"text" NOT NULL,
    "show_decimals" boolean DEFAULT true NOT NULL,
    "default_view" "text" DEFAULT 'records'::"text" NOT NULL,
    "date_format" "text" DEFAULT 'dd/mm/yyyy'::"text" NOT NULL,
    "default_account_id" "uuid",
    CONSTRAINT "finance_settings_currency_check" CHECK (("currency" = ANY (ARRAY['INR'::"text", 'USD'::"text", 'EUR'::"text", 'GBP'::"text", 'JPY'::"text", 'AUD'::"text", 'CAD'::"text"]))),
    CONSTRAINT "finance_settings_date_format_check" CHECK (("date_format" = ANY (ARRAY['dd/mm/yyyy'::"text", 'yyyy-mm-dd'::"text"]))),
    CONSTRAINT "finance_settings_default_view_check" CHECK (("default_view" = ANY (ARRAY['records'::"text", 'accounts'::"text", 'categories'::"text", 'budgets'::"text", 'analysis'::"text"])))
);


ALTER TABLE "studio"."finance_settings" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."finance_transactions" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "kind" "text" NOT NULL,
    "account_id" "uuid" NOT NULL,
    "destination_id" "uuid",
    "category_id" "uuid",
    "amount_minor" bigint NOT NULL,
    "occurred_on" "date" NOT NULL,
    "note" "text" DEFAULT ''::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "finance_transactions_amount_minor_check" CHECK ((("amount_minor" >= 1) AND ("amount_minor" <= '999999999999'::bigint))),
    CONSTRAINT "finance_transactions_check" CHECK (((("kind" = 'transfer'::"text") AND ("destination_id" IS NOT NULL) AND ("destination_id" <> "account_id") AND ("category_id" IS NULL)) OR (("kind" <> 'transfer'::"text") AND ("destination_id" IS NULL) AND ("category_id" IS NOT NULL)))),
    CONSTRAINT "finance_transactions_kind_check" CHECK (("kind" = ANY (ARRAY['expense'::"text", 'income'::"text", 'transfer'::"text"]))),
    CONSTRAINT "finance_transactions_note_check" CHECK (("length"("note") <= 2000))
);


ALTER TABLE "studio"."finance_transactions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."game_session_moves" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "session_id" "uuid" NOT NULL,
    "participant_id" "uuid" NOT NULL,
    "move_number" integer NOT NULL,
    "move_payload" "jsonb" NOT NULL,
    "resulting_state" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "game_hub_session_moves_move_number_check" CHECK (("move_number" > 0)),
    CONSTRAINT "game_hub_session_moves_move_payload_check" CHECK (("jsonb_typeof"("move_payload") = 'object'::"text"))
);


ALTER TABLE "studio"."game_session_moves" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."game_session_participants" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "session_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "display_name" "text" NOT NULL,
    "seat" "text" NOT NULL,
    "is_host" boolean DEFAULT false NOT NULL,
    "joined_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "last_seen_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "left_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "game_hub_session_participants_display_name_check" CHECK ((("char_length"("display_name") >= 1) AND ("char_length"("display_name") <= 80))),
    CONSTRAINT "game_hub_session_participants_seat_check" CHECK (("seat" ~ '^[A-Z0-9_-]{1,16}$'::"text"))
);


ALTER TABLE "studio"."game_session_participants" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."game_session_results" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "session_id" "uuid" NOT NULL,
    "winner_participant_id" "uuid",
    "outcome" "text" NOT NULL,
    "summary" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "game_hub_session_results_outcome_check" CHECK (("outcome" = ANY (ARRAY['win'::"text", 'draw'::"text", 'abandoned'::"text"])))
);


ALTER TABLE "studio"."game_session_results" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."game_sessions" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "room_code" "text" NOT NULL,
    "game_slug" "text" NOT NULL,
    "status" "studio"."game_session_status" DEFAULT 'waiting'::"studio"."game_session_status" NOT NULL,
    "max_players" smallint DEFAULT 2 NOT NULL,
    "created_by" "uuid" NOT NULL,
    "current_turn_participant_id" "uuid",
    "winner_participant_id" "uuid",
    "settings" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "state" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "started_at" timestamp with time zone,
    "completed_at" timestamp with time zone,
    "expires_at" timestamp with time zone DEFAULT ("now"() + '24:00:00'::interval) NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "game_hub_sessions_game_slug_check" CHECK (("game_slug" = ANY (ARRAY['rock-paper-scissors'::"text", 'tic-tac-toe'::"text", 'dare-x'::"text", 'connect-four'::"text", 'memory-match'::"text", 'wordle'::"text", 'typing-speed'::"text", 'chess'::"text", 'ludo'::"text"]))),
    CONSTRAINT "game_hub_sessions_max_players_check" CHECK ((("max_players" >= 1) AND ("max_players" <= 8))),
    CONSTRAINT "game_hub_sessions_room_code_check" CHECK (("room_code" ~ '^[A-Z0-9]{6,10}$'::"text"))
);


ALTER TABLE "studio"."game_sessions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."scratchpad_attachments" (
    "user_id" "uuid" NOT NULL,
    "entry_id" "uuid" NOT NULL,
    "file_id" "uuid" NOT NULL
);


ALTER TABLE "studio"."scratchpad_attachments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."scratchpad_boards" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "is_default" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "scratchpad_boards_name_check" CHECK ((("length"("btrim"("name")) >= 1) AND ("length"("btrim"("name")) <= 120)))
);


ALTER TABLE "studio"."scratchpad_boards" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."scratchpad_card_tags" (
    "user_id" "uuid" NOT NULL,
    "board_id" "uuid" NOT NULL,
    "entry_id" "uuid" NOT NULL,
    "tag_id" "uuid" NOT NULL
);

ALTER TABLE ONLY "studio"."scratchpad_card_tags" REPLICA IDENTITY FULL;


ALTER TABLE "studio"."scratchpad_card_tags" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."scratchpad_links" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "entry_id" "uuid" NOT NULL,
    "url" "text" NOT NULL,
    CONSTRAINT "scratchpad_links_url_check" CHECK ((("length"("url") <= 2000) AND ("url" ~ '^https?://[^/[:space:]]+'::"text")))
);


ALTER TABLE "studio"."scratchpad_links" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."scratchpad_statuses" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "board_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "color" "text" DEFAULT 'sage'::"text" NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    CONSTRAINT "scratchpad_statuses_name_check" CHECK ((("length"("btrim"("name")) >= 1) AND ("length"("btrim"("name")) <= 120)))
);

ALTER TABLE ONLY "studio"."scratchpad_statuses" REPLICA IDENTITY FULL;


ALTER TABLE "studio"."scratchpad_statuses" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."scratchpad_tags" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "board_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "icon" "text" DEFAULT 'folder'::"text" NOT NULL,
    "color" "text" DEFAULT 'sage'::"text" NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    CONSTRAINT "scratchpad_tags_name_check" CHECK ((("length"("btrim"("name")) >= 1) AND ("length"("btrim"("name")) <= 120)))
);

ALTER TABLE ONLY "studio"."scratchpad_tags" REPLICA IDENTITY FULL;


ALTER TABLE "studio"."scratchpad_tags" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."tool_favorites" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "tool_id" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "tool_favorites_tool_id_check" CHECK (("length"(TRIM(BOTH FROM "tool_id")) > 0))
);


ALTER TABLE "studio"."tool_favorites" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."tool_history" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "tool_id" "text" NOT NULL,
    "visited_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "visit_count" integer DEFAULT 1 NOT NULL,
    CONSTRAINT "tool_history_tool_id_check" CHECK (("length"(TRIM(BOTH FROM "tool_id")) > 0)),
    CONSTRAINT "tool_history_visit_count_check" CHECK (("visit_count" > 0))
);


ALTER TABLE "studio"."tool_history" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."typing_test_results" (
    "id" "uuid" DEFAULT "foundation"."uuid_v7"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "wpm" integer NOT NULL,
    "accuracy" numeric(5,2) NOT NULL,
    "duration_seconds" integer NOT NULL,
    "total_characters" integer NOT NULL,
    "correct_characters" integer NOT NULL,
    "text_length" integer NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "typing_test_results_metrics_check" CHECK ((("wpm" >= 0) AND (("accuracy" >= (0)::numeric) AND ("accuracy" <= (100)::numeric)) AND ("duration_seconds" > 0) AND ("total_characters" >= 0) AND (("correct_characters" >= 0) AND ("correct_characters" <= "total_characters")) AND ("text_length" >= 0)))
);


ALTER TABLE "studio"."typing_test_results" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "studio"."workspace_preferences" (
    "user_id" "uuid" NOT NULL,
    "surface" "text" NOT NULL,
    "preferences" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    CONSTRAINT "workspace_preferences_preferences_check" CHECK ((("jsonb_typeof"("preferences") = 'object'::"text") AND ("length"(("preferences")::"text") <= 2000))),
    CONSTRAINT "workspace_preferences_surface_check" CHECK (("surface" = ANY (ARRAY['files'::"text", 'scratchpad'::"text"])))
);


ALTER TABLE "studio"."workspace_preferences" OWNER TO "postgres";


ALTER TABLE ONLY "studio"."file_entries"
    ADD CONSTRAINT "file_entries_owner_key" UNIQUE ("id", "user_id");



ALTER TABLE ONLY "studio"."file_entries"
    ADD CONSTRAINT "file_entries_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."file_type_categories"
    ADD CONSTRAINT "file_type_categories_pkey" PRIMARY KEY ("type_name");



ALTER TABLE ONLY "studio"."finance_accounts"
    ADD CONSTRAINT "finance_accounts_id_user_id_key" UNIQUE ("id", "user_id");



ALTER TABLE ONLY "studio"."finance_accounts"
    ADD CONSTRAINT "finance_accounts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."finance_budgets"
    ADD CONSTRAINT "finance_budgets_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."finance_categories"
    ADD CONSTRAINT "finance_categories_id_user_id_key" UNIQUE ("id", "user_id");



ALTER TABLE ONLY "studio"."finance_categories"
    ADD CONSTRAINT "finance_categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."finance_settings"
    ADD CONSTRAINT "finance_settings_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "studio"."finance_transactions"
    ADD CONSTRAINT "finance_transactions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."game_session_moves"
    ADD CONSTRAINT "game_hub_session_moves_session_move_key" UNIQUE ("session_id", "move_number");



ALTER TABLE ONLY "studio"."game_session_participants"
    ADD CONSTRAINT "game_hub_session_participants_session_user_key" UNIQUE ("session_id", "user_id");



ALTER TABLE ONLY "studio"."game_session_results"
    ADD CONSTRAINT "game_hub_session_results_session_key" UNIQUE ("session_id");



ALTER TABLE ONLY "studio"."game_sessions"
    ADD CONSTRAINT "game_hub_sessions_room_code_key" UNIQUE ("room_code");



ALTER TABLE ONLY "studio"."game_session_moves"
    ADD CONSTRAINT "game_session_moves_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."game_session_participants"
    ADD CONSTRAINT "game_session_participants_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."game_session_results"
    ADD CONSTRAINT "game_session_results_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."game_sessions"
    ADD CONSTRAINT "game_sessions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."scratchpad_attachments"
    ADD CONSTRAINT "scratchpad_attachments_pkey" PRIMARY KEY ("entry_id", "file_id");



ALTER TABLE ONLY "studio"."scratchpad_boards"
    ADD CONSTRAINT "scratchpad_boards_id_user_id_key" UNIQUE ("id", "user_id");



ALTER TABLE ONLY "studio"."scratchpad_boards"
    ADD CONSTRAINT "scratchpad_boards_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."scratchpad_card_tags"
    ADD CONSTRAINT "scratchpad_card_tags_pkey" PRIMARY KEY ("entry_id", "tag_id");



ALTER TABLE ONLY "studio"."scratchpad_entries"
    ADD CONSTRAINT "scratchpad_entries_board_owner_key" UNIQUE ("id", "board_id", "user_id");



ALTER TABLE ONLY "studio"."scratchpad_entries"
    ADD CONSTRAINT "scratchpad_entries_owner_key" UNIQUE ("id", "user_id");



ALTER TABLE ONLY "studio"."scratchpad_entries"
    ADD CONSTRAINT "scratchpad_entries_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."scratchpad_links"
    ADD CONSTRAINT "scratchpad_links_entry_id_url_key" UNIQUE ("entry_id", "url");



ALTER TABLE ONLY "studio"."scratchpad_links"
    ADD CONSTRAINT "scratchpad_links_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."scratchpad_statuses"
    ADD CONSTRAINT "scratchpad_statuses_id_board_id_user_id_key" UNIQUE ("id", "board_id", "user_id");



ALTER TABLE ONLY "studio"."scratchpad_statuses"
    ADD CONSTRAINT "scratchpad_statuses_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."scratchpad_tags"
    ADD CONSTRAINT "scratchpad_tags_id_board_id_user_id_key" UNIQUE ("id", "board_id", "user_id");



ALTER TABLE ONLY "studio"."scratchpad_tags"
    ADD CONSTRAINT "scratchpad_tags_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."tool_favorites"
    ADD CONSTRAINT "tool_favorites_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."tool_favorites"
    ADD CONSTRAINT "tool_favorites_user_tool_key" UNIQUE ("user_id", "tool_id");



ALTER TABLE ONLY "studio"."tool_history"
    ADD CONSTRAINT "tool_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."tool_history"
    ADD CONSTRAINT "tool_history_user_tool_key" UNIQUE ("user_id", "tool_id");



ALTER TABLE ONLY "studio"."typing_test_results"
    ADD CONSTRAINT "typing_test_results_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "studio"."workspace_preferences"
    ADD CONSTRAINT "workspace_preferences_pkey" PRIMARY KEY ("user_id", "surface");



CREATE INDEX "file_active_document_order" ON "studio"."file_entries" USING "btree" ("user_id", "created_at" DESC) WHERE ((NOT "is_deleted") AND (NOT "is_directory"));



CREATE UNIQUE INDEX "file_entries_live_path_key" ON "studio"."file_entries" USING "btree" ("user_id", "file_path", "is_deleted") WHERE (NOT "is_deleted");



CREATE INDEX "finance_account_owner_order" ON "studio"."finance_accounts" USING "btree" ("user_id", "created_at");



CREATE UNIQUE INDEX "finance_budget_category" ON "studio"."finance_budgets" USING "btree" ("user_id", "month", "kind", "category_id") WHERE ("category_id" IS NOT NULL);



CREATE UNIQUE INDEX "finance_budget_overall" ON "studio"."finance_budgets" USING "btree" ("user_id", "month", "kind") WHERE ("category_id" IS NULL);



CREATE INDEX "finance_categories_parent" ON "studio"."finance_categories" USING "btree" ("user_id", "parent_id");



CREATE INDEX "finance_transactions_account" ON "studio"."finance_transactions" USING "btree" ("user_id", "account_id");



CREATE INDEX "finance_transactions_destination" ON "studio"."finance_transactions" USING "btree" ("user_id", "destination_id") WHERE ("destination_id" IS NOT NULL);



CREATE INDEX "finance_transactions_month" ON "studio"."finance_transactions" USING "btree" ("user_id", "occurred_on" DESC, "id");



CREATE UNIQUE INDEX "game_hub_session_participants_active_seat_key" ON "studio"."game_session_participants" USING "btree" ("session_id", "seat") WHERE ("left_at" IS NULL);



CREATE INDEX "game_session_moves_participant_idx" ON "studio"."game_session_moves" USING "btree" ("participant_id");



CREATE INDEX "game_session_results_winner_idx" ON "studio"."game_session_results" USING "btree" ("winner_participant_id") WHERE ("winner_participant_id" IS NOT NULL);



CREATE INDEX "game_sessions_current_turn_idx" ON "studio"."game_sessions" USING "btree" ("current_turn_participant_id") WHERE ("current_turn_participant_id" IS NOT NULL);



CREATE INDEX "game_sessions_winner_idx" ON "studio"."game_sessions" USING "btree" ("winner_participant_id") WHERE ("winner_participant_id" IS NOT NULL);



CREATE INDEX "idx_fm_files_created_at" ON "studio"."file_entries" USING "btree" ("created_at");



CREATE INDEX "idx_fm_files_file_path" ON "studio"."file_entries" USING "btree" ("file_path");



CREATE INDEX "idx_fm_files_file_type" ON "studio"."file_entries" USING "btree" ("file_type");



CREATE INDEX "idx_fm_files_is_directory" ON "studio"."file_entries" USING "btree" ("is_directory");



CREATE INDEX "idx_fm_files_parent_id" ON "studio"."file_entries" USING "btree" ("parent_id");



CREATE INDEX "idx_fm_files_path_prefix" ON "studio"."file_entries" USING "btree" ("user_id", "file_path" "text_pattern_ops") WHERE (NOT "is_deleted");



CREATE INDEX "idx_fm_files_user_id" ON "studio"."file_entries" USING "btree" ("user_id");



CREATE INDEX "idx_fm_files_user_parent" ON "studio"."file_entries" USING "btree" ("user_id", "parent_id") WHERE (NOT "is_deleted");



CREATE INDEX "idx_fm_files_user_parent_type" ON "studio"."file_entries" USING "btree" ("user_id", "parent_id", "file_type") WHERE (NOT "is_deleted");



CREATE INDEX "idx_game_hub_session_moves_session_number" ON "studio"."game_session_moves" USING "btree" ("session_id", "move_number");



CREATE INDEX "idx_game_hub_session_participants_session" ON "studio"."game_session_participants" USING "btree" ("session_id");



CREATE INDEX "idx_game_hub_session_participants_user" ON "studio"."game_session_participants" USING "btree" ("user_id");



CREATE INDEX "idx_game_hub_sessions_created_by" ON "studio"."game_sessions" USING "btree" ("created_by");



CREATE INDEX "idx_game_hub_sessions_room_code" ON "studio"."game_sessions" USING "btree" ("room_code");



CREATE INDEX "idx_game_hub_sessions_status_expires" ON "studio"."game_sessions" USING "btree" ("status", "expires_at");



CREATE INDEX "idx_gh_typing_created_at" ON "studio"."typing_test_results" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_gh_typing_user_id" ON "studio"."typing_test_results" USING "btree" ("user_id");



CREATE INDEX "idx_scratchpad_entries_created_at" ON "studio"."scratchpad_entries" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_scratchpad_entries_user_created" ON "studio"."scratchpad_entries" USING "btree" ("user_id", "created_at" DESC);



CREATE INDEX "idx_scratchpad_entries_user_id" ON "studio"."scratchpad_entries" USING "btree" ("user_id");



CREATE INDEX "idx_tool_favorites_user_created" ON "studio"."tool_favorites" USING "btree" ("user_id", "created_at" DESC);



CREATE INDEX "idx_tool_history_user_visited" ON "studio"."tool_history" USING "btree" ("user_id", "visited_at" DESC);



CREATE INDEX "scratchpad_attachment_file_owner" ON "studio"."scratchpad_attachments" USING "btree" ("user_id", "file_id");



CREATE INDEX "scratchpad_attachment_owner" ON "studio"."scratchpad_attachments" USING "btree" ("user_id", "entry_id");



CREATE INDEX "scratchpad_board_cards" ON "studio"."scratchpad_entries" USING "btree" ("user_id", "board_id", "archived", "position", "created_at" DESC);



CREATE INDEX "scratchpad_board_owner_order" ON "studio"."scratchpad_boards" USING "btree" ("user_id", "created_at");



CREATE INDEX "scratchpad_card_tag_owner" ON "studio"."scratchpad_card_tags" USING "btree" ("user_id", "board_id", "entry_id");



CREATE INDEX "scratchpad_card_tag_reference" ON "studio"."scratchpad_card_tags" USING "btree" ("tag_id", "board_id", "user_id");



CREATE UNIQUE INDEX "scratchpad_default_board" ON "studio"."scratchpad_boards" USING "btree" ("user_id") WHERE "is_default";



CREATE INDEX "scratchpad_link_owner" ON "studio"."scratchpad_links" USING "btree" ("user_id", "entry_id");



CREATE INDEX "scratchpad_status_order" ON "studio"."scratchpad_statuses" USING "btree" ("user_id", "board_id", "position");



CREATE INDEX "scratchpad_tag_order" ON "studio"."scratchpad_tags" USING "btree" ("user_id", "board_id", "position");



CREATE OR REPLACE TRIGGER "handle_soft_delete_trigger" BEFORE UPDATE ON "studio"."file_entries" FOR EACH ROW EXECUTE FUNCTION "studio"."handle_soft_delete"();



CREATE OR REPLACE TRIGGER "initialize_finance_settings" BEFORE INSERT ON "studio"."finance_accounts" FOR EACH ROW EXECUTE FUNCTION "studio"."initialize_finance_settings"();



CREATE OR REPLACE TRIGGER "protect_scratchpad_board" BEFORE DELETE ON "studio"."scratchpad_boards" FOR EACH ROW EXECUTE FUNCTION "studio"."protect_scratchpad_structure"();



CREATE OR REPLACE TRIGGER "protect_scratchpad_last_status" BEFORE DELETE ON "studio"."scratchpad_statuses" FOR EACH ROW EXECUTE FUNCTION "studio"."protect_scratchpad_structure"();



CREATE OR REPLACE TRIGGER "update_child_count_trigger" AFTER INSERT OR DELETE ON "studio"."file_entries" FOR EACH ROW EXECUTE FUNCTION "studio"."update_parent_child_count"();



CREATE OR REPLACE TRIGGER "update_game_hub_session_participants_updated_at" BEFORE UPDATE ON "studio"."game_session_participants" FOR EACH ROW EXECUTE FUNCTION "foundation"."set_updated_at"();



CREATE OR REPLACE TRIGGER "update_game_hub_sessions_updated_at" BEFORE UPDATE ON "studio"."game_sessions" FOR EACH ROW EXECUTE FUNCTION "foundation"."set_updated_at"();



CREATE OR REPLACE TRIGGER "update_scratchpad_entries_updated_at" BEFORE UPDATE ON "studio"."scratchpad_entries" FOR EACH ROW EXECUTE FUNCTION "foundation"."set_updated_at"();



CREATE OR REPLACE TRIGGER "validate_file_type_trigger" BEFORE INSERT OR UPDATE ON "studio"."file_entries" FOR EACH ROW EXECUTE FUNCTION "studio"."validate_file_type"();



CREATE OR REPLACE TRIGGER "validate_finance_budget" BEFORE INSERT OR UPDATE ON "studio"."finance_budgets" FOR EACH ROW EXECUTE FUNCTION "studio"."validate_finance_record"();



CREATE OR REPLACE TRIGGER "validate_finance_category" BEFORE INSERT OR UPDATE ON "studio"."finance_categories" FOR EACH ROW EXECUTE FUNCTION "studio"."validate_finance_category"();



CREATE OR REPLACE TRIGGER "validate_finance_currency" BEFORE UPDATE ON "studio"."finance_settings" FOR EACH ROW EXECUTE FUNCTION "studio"."validate_finance_currency"();



CREATE OR REPLACE TRIGGER "validate_finance_transaction" BEFORE INSERT OR UPDATE ON "studio"."finance_transactions" FOR EACH ROW EXECUTE FUNCTION "studio"."validate_finance_record"();



ALTER TABLE ONLY "studio"."file_entries"
    ADD CONSTRAINT "file_manager_files_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "studio"."file_entries"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."file_entries"
    ADD CONSTRAINT "file_manager_files_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."finance_accounts"
    ADD CONSTRAINT "finance_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."finance_budgets"
    ADD CONSTRAINT "finance_budgets_category_id_user_id_fkey" FOREIGN KEY ("category_id", "user_id") REFERENCES "studio"."finance_categories"("id", "user_id");



ALTER TABLE ONLY "studio"."finance_budgets"
    ADD CONSTRAINT "finance_budgets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."finance_categories"
    ADD CONSTRAINT "finance_categories_parent_id_user_id_fkey" FOREIGN KEY ("parent_id", "user_id") REFERENCES "studio"."finance_categories"("id", "user_id");



ALTER TABLE ONLY "studio"."finance_categories"
    ADD CONSTRAINT "finance_categories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."finance_settings"
    ADD CONSTRAINT "finance_settings_default_account_id_user_id_fkey" FOREIGN KEY ("default_account_id", "user_id") REFERENCES "studio"."finance_accounts"("id", "user_id");



ALTER TABLE ONLY "studio"."finance_settings"
    ADD CONSTRAINT "finance_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."finance_transactions"
    ADD CONSTRAINT "finance_transactions_account_id_user_id_fkey" FOREIGN KEY ("account_id", "user_id") REFERENCES "studio"."finance_accounts"("id", "user_id");



ALTER TABLE ONLY "studio"."finance_transactions"
    ADD CONSTRAINT "finance_transactions_category_id_user_id_fkey" FOREIGN KEY ("category_id", "user_id") REFERENCES "studio"."finance_categories"("id", "user_id");



ALTER TABLE ONLY "studio"."finance_transactions"
    ADD CONSTRAINT "finance_transactions_destination_id_user_id_fkey" FOREIGN KEY ("destination_id", "user_id") REFERENCES "studio"."finance_accounts"("id", "user_id");



ALTER TABLE ONLY "studio"."finance_transactions"
    ADD CONSTRAINT "finance_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."game_session_moves"
    ADD CONSTRAINT "game_hub_session_moves_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "studio"."game_session_participants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."game_session_moves"
    ADD CONSTRAINT "game_hub_session_moves_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "studio"."game_sessions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."game_session_participants"
    ADD CONSTRAINT "game_hub_session_participants_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "studio"."game_sessions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."game_session_participants"
    ADD CONSTRAINT "game_hub_session_participants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."game_session_results"
    ADD CONSTRAINT "game_hub_session_results_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "studio"."game_sessions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."game_session_results"
    ADD CONSTRAINT "game_hub_session_results_winner_participant_id_fkey" FOREIGN KEY ("winner_participant_id") REFERENCES "studio"."game_session_participants"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "studio"."game_sessions"
    ADD CONSTRAINT "game_hub_sessions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."game_sessions"
    ADD CONSTRAINT "game_hub_sessions_current_turn_participant_id_fkey" FOREIGN KEY ("current_turn_participant_id") REFERENCES "studio"."game_session_participants"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "studio"."game_sessions"
    ADD CONSTRAINT "game_hub_sessions_winner_participant_id_fkey" FOREIGN KEY ("winner_participant_id") REFERENCES "studio"."game_session_participants"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "studio"."typing_test_results"
    ADD CONSTRAINT "game_hub_typing_speed_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."scratchpad_attachments"
    ADD CONSTRAINT "scratchpad_attachments_entry_id_user_id_fkey" FOREIGN KEY ("entry_id", "user_id") REFERENCES "studio"."scratchpad_entries"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."scratchpad_attachments"
    ADD CONSTRAINT "scratchpad_attachments_file_id_user_id_fkey" FOREIGN KEY ("file_id", "user_id") REFERENCES "studio"."file_entries"("id", "user_id");



ALTER TABLE ONLY "studio"."scratchpad_boards"
    ADD CONSTRAINT "scratchpad_boards_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."scratchpad_card_tags"
    ADD CONSTRAINT "scratchpad_card_tags_entry_id_board_id_user_id_fkey" FOREIGN KEY ("entry_id", "board_id", "user_id") REFERENCES "studio"."scratchpad_entries"("id", "board_id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."scratchpad_card_tags"
    ADD CONSTRAINT "scratchpad_card_tags_tag_id_board_id_user_id_fkey" FOREIGN KEY ("tag_id", "board_id", "user_id") REFERENCES "studio"."scratchpad_tags"("id", "board_id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."scratchpad_entries"
    ADD CONSTRAINT "scratchpad_entries_board_id_user_id_fkey" FOREIGN KEY ("board_id", "user_id") REFERENCES "studio"."scratchpad_boards"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."scratchpad_entries"
    ADD CONSTRAINT "scratchpad_entries_status_id_board_id_user_id_fkey" FOREIGN KEY ("status_id", "board_id", "user_id") REFERENCES "studio"."scratchpad_statuses"("id", "board_id", "user_id");



ALTER TABLE ONLY "studio"."scratchpad_entries"
    ADD CONSTRAINT "scratchpad_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."scratchpad_links"
    ADD CONSTRAINT "scratchpad_links_entry_id_user_id_fkey" FOREIGN KEY ("entry_id", "user_id") REFERENCES "studio"."scratchpad_entries"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."scratchpad_statuses"
    ADD CONSTRAINT "scratchpad_statuses_board_id_user_id_fkey" FOREIGN KEY ("board_id", "user_id") REFERENCES "studio"."scratchpad_boards"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."scratchpad_tags"
    ADD CONSTRAINT "scratchpad_tags_board_id_user_id_fkey" FOREIGN KEY ("board_id", "user_id") REFERENCES "studio"."scratchpad_boards"("id", "user_id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."tool_favorites"
    ADD CONSTRAINT "tool_favorites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."tool_history"
    ADD CONSTRAINT "tool_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "studio"."workspace_preferences"
    ADD CONSTRAINT "workspace_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE "studio"."file_entries" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "file_entries_delete_owned" ON "studio"."file_entries" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.files.delete'::"text") AS "has_capability")));



CREATE POLICY "file_entries_insert_owned" ON "studio"."file_entries" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.files.create'::"text") AS "has_capability")));



CREATE POLICY "file_entries_select_owned" ON "studio"."file_entries" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.files.read'::"text") AS "has_capability")));



CREATE POLICY "file_entries_update_owned" ON "studio"."file_entries" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.files.update'::"text") AS "has_capability"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.files.update'::"text") AS "has_capability")));



ALTER TABLE "studio"."file_type_categories" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "file_type_categories_select_members" ON "studio"."file_type_categories" FOR SELECT TO "authenticated" USING (( SELECT "iam_private"."has_capability"('studio.files.read'::"text") AS "has_capability"));



ALTER TABLE "studio"."finance_accounts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "studio"."finance_budgets" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "studio"."finance_categories" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "finance_create_owned" ON "studio"."finance_accounts" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.create'::"text") AS "has_capability")));



CREATE POLICY "finance_create_owned" ON "studio"."finance_budgets" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.create'::"text") AS "has_capability")));



CREATE POLICY "finance_create_owned" ON "studio"."finance_categories" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.create'::"text") AS "has_capability")));



CREATE POLICY "finance_create_owned" ON "studio"."finance_settings" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.create'::"text") AS "has_capability")));



CREATE POLICY "finance_create_owned" ON "studio"."finance_transactions" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.create'::"text") AS "has_capability")));



CREATE POLICY "finance_delete_owned" ON "studio"."finance_accounts" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.delete'::"text") AS "has_capability")));



CREATE POLICY "finance_delete_owned" ON "studio"."finance_budgets" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.delete'::"text") AS "has_capability")));



CREATE POLICY "finance_delete_owned" ON "studio"."finance_categories" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.delete'::"text") AS "has_capability")));



CREATE POLICY "finance_delete_owned" ON "studio"."finance_transactions" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.delete'::"text") AS "has_capability")));



CREATE POLICY "finance_read_owned" ON "studio"."finance_accounts" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.read'::"text") AS "has_capability")));



CREATE POLICY "finance_read_owned" ON "studio"."finance_budgets" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.read'::"text") AS "has_capability")));



CREATE POLICY "finance_read_owned" ON "studio"."finance_categories" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.read'::"text") AS "has_capability")));



CREATE POLICY "finance_read_owned" ON "studio"."finance_settings" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.read'::"text") AS "has_capability")));



CREATE POLICY "finance_read_owned" ON "studio"."finance_transactions" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.read'::"text") AS "has_capability")));



ALTER TABLE "studio"."finance_settings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "studio"."finance_transactions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "finance_update_owned" ON "studio"."finance_accounts" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.update'::"text") AS "has_capability"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.update'::"text") AS "has_capability")));



CREATE POLICY "finance_update_owned" ON "studio"."finance_budgets" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.update'::"text") AS "has_capability"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.update'::"text") AS "has_capability")));



CREATE POLICY "finance_update_owned" ON "studio"."finance_categories" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.update'::"text") AS "has_capability"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.update'::"text") AS "has_capability")));



CREATE POLICY "finance_update_owned" ON "studio"."finance_settings" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.update'::"text") AS "has_capability"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.update'::"text") AS "has_capability")));



CREATE POLICY "finance_update_owned" ON "studio"."finance_transactions" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.update'::"text") AS "has_capability"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.finance.update'::"text") AS "has_capability")));



CREATE POLICY "game_moves_select_participant" ON "studio"."game_session_moves" FOR SELECT TO "authenticated" USING ((( SELECT "iam_private"."has_capability"('studio.games.read'::"text") AS "has_capability") AND ( SELECT "iam_private"."is_active_game_participant"("game_session_moves"."session_id") AS "is_active_game_participant")));



CREATE POLICY "game_participants_select_joined_session" ON "studio"."game_session_participants" FOR SELECT TO "authenticated" USING ((( SELECT "iam_private"."has_capability"('studio.games.read'::"text") AS "has_capability") AND ( SELECT "iam_private"."is_active_game_participant"("game_session_participants"."session_id") AS "is_active_game_participant")));



CREATE POLICY "game_results_select_participant" ON "studio"."game_session_results" FOR SELECT TO "authenticated" USING ((( SELECT "iam_private"."has_capability"('studio.games.read'::"text") AS "has_capability") AND ( SELECT "iam_private"."is_active_game_participant"("game_session_results"."session_id") AS "is_active_game_participant")));



ALTER TABLE "studio"."game_session_moves" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "game_session_moves_backend_select" ON "studio"."game_session_moves" FOR SELECT TO "jg_studio" USING (( SELECT "iam"."has_capability"('studio.games.read'::"text") AS "has_capability"));



CREATE POLICY "game_session_moves_transaction_insert" ON "studio"."game_session_moves" FOR INSERT TO "jg_studio" WITH CHECK (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability"));



CREATE POLICY "game_session_moves_transaction_select" ON "studio"."game_session_moves" FOR SELECT TO "jg_studio" USING (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability"));



ALTER TABLE "studio"."game_session_participants" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "game_session_participants_backend_delete" ON "studio"."game_session_participants" FOR DELETE TO "jg_studio" USING (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability"));



CREATE POLICY "game_session_participants_backend_insert" ON "studio"."game_session_participants" FOR INSERT TO "jg_studio" WITH CHECK (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability"));



CREATE POLICY "game_session_participants_backend_select" ON "studio"."game_session_participants" FOR SELECT TO "jg_studio" USING (( SELECT "iam"."has_capability"('studio.games.read'::"text") AS "has_capability"));



CREATE POLICY "game_session_participants_backend_update" ON "studio"."game_session_participants" FOR UPDATE TO "jg_studio" USING (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability")) WITH CHECK (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability"));



CREATE POLICY "game_session_participants_transaction_select" ON "studio"."game_session_participants" FOR SELECT TO "jg_studio" USING (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability"));



ALTER TABLE "studio"."game_session_results" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "game_session_results_backend_select" ON "studio"."game_session_results" FOR SELECT TO "jg_studio" USING (( SELECT "iam"."has_capability"('studio.games.read'::"text") AS "has_capability"));



CREATE POLICY "game_session_results_transaction_insert" ON "studio"."game_session_results" FOR INSERT TO "jg_studio" WITH CHECK (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability"));



CREATE POLICY "game_session_results_transaction_select" ON "studio"."game_session_results" FOR SELECT TO "jg_studio" USING (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability"));



CREATE POLICY "game_session_results_transaction_update" ON "studio"."game_session_results" FOR UPDATE TO "jg_studio" USING (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability")) WITH CHECK (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability"));



ALTER TABLE "studio"."game_sessions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "game_sessions_backend_delete" ON "studio"."game_sessions" FOR DELETE TO "jg_studio" USING (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability"));



CREATE POLICY "game_sessions_backend_insert" ON "studio"."game_sessions" FOR INSERT TO "jg_studio" WITH CHECK (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability"));



CREATE POLICY "game_sessions_backend_select" ON "studio"."game_sessions" FOR SELECT TO "jg_studio" USING (( SELECT "iam"."has_capability"('studio.games.read'::"text") AS "has_capability"));



CREATE POLICY "game_sessions_backend_update" ON "studio"."game_sessions" FOR UPDATE TO "jg_studio" USING (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability")) WITH CHECK (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability"));



CREATE POLICY "game_sessions_select_accessible" ON "studio"."game_sessions" FOR SELECT TO "authenticated" USING ((( SELECT "iam_private"."has_capability"('studio.games.read'::"text") AS "has_capability") AND (("created_by" = ( SELECT "auth"."uid"() AS "uid")) OR ("status" = 'waiting'::"studio"."game_session_status") OR ( SELECT "iam_private"."is_active_game_participant"("game_sessions"."id") AS "is_active_game_participant"))));



CREATE POLICY "game_sessions_transaction_select" ON "studio"."game_sessions" FOR SELECT TO "jg_studio" USING (( SELECT "iam"."has_capability"('studio.games.play'::"text") AS "has_capability"));



CREATE POLICY "preferences_create_owned" ON "studio"."workspace_preferences" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = "auth"."uid"()) AND "iam_private"."has_capability"((('studio.'::"text" || "surface") || '.create'::"text"))));



CREATE POLICY "preferences_read_owned" ON "studio"."workspace_preferences" FOR SELECT TO "authenticated" USING ((("user_id" = "auth"."uid"()) AND "iam_private"."has_capability"((('studio.'::"text" || "surface") || '.read'::"text"))));



CREATE POLICY "preferences_update_owned" ON "studio"."workspace_preferences" FOR UPDATE TO "authenticated" USING ((("user_id" = "auth"."uid"()) AND "iam_private"."has_capability"((('studio.'::"text" || "surface") || '.update'::"text")))) WITH CHECK ((("user_id" = "auth"."uid"()) AND "iam_private"."has_capability"((('studio.'::"text" || "surface") || '.update'::"text"))));



ALTER TABLE "studio"."scratchpad_attachments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "studio"."scratchpad_boards" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "studio"."scratchpad_card_tags" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "scratchpad_child_delete_owned" ON "studio"."scratchpad_attachments" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND (( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability") OR ( SELECT "iam_private"."has_capability"('studio.scratchpad.delete'::"text") AS "has_capability"))));



CREATE POLICY "scratchpad_child_delete_owned" ON "studio"."scratchpad_links" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND (( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability") OR ( SELECT "iam_private"."has_capability"('studio.scratchpad.delete'::"text") AS "has_capability"))));



CREATE POLICY "scratchpad_child_insert_owned" ON "studio"."scratchpad_attachments" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND (( SELECT "iam_private"."has_capability"('studio.scratchpad.create'::"text") AS "has_capability") OR ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability"))));



CREATE POLICY "scratchpad_child_insert_owned" ON "studio"."scratchpad_links" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND (( SELECT "iam_private"."has_capability"('studio.scratchpad.create'::"text") AS "has_capability") OR ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability"))));



CREATE POLICY "scratchpad_create_owned" ON "studio"."scratchpad_boards" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.create'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_create_owned" ON "studio"."scratchpad_statuses" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.create'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_create_owned" ON "studio"."scratchpad_tags" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.create'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_delete_owned" ON "studio"."scratchpad_boards" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.delete'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_delete_owned" ON "studio"."scratchpad_entries" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.delete'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_delete_owned" ON "studio"."scratchpad_statuses" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.delete'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_delete_owned" ON "studio"."scratchpad_tags" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.delete'::"text") AS "has_capability")));



ALTER TABLE "studio"."scratchpad_entries" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "scratchpad_insert_owned" ON "studio"."scratchpad_entries" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.create'::"text") AS "has_capability")));



ALTER TABLE "studio"."scratchpad_links" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "scratchpad_read_owned" ON "studio"."scratchpad_attachments" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.read'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_read_owned" ON "studio"."scratchpad_boards" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.read'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_read_owned" ON "studio"."scratchpad_links" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.read'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_read_owned" ON "studio"."scratchpad_statuses" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.read'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_read_owned" ON "studio"."scratchpad_tags" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.read'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_select_owned" ON "studio"."scratchpad_entries" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.read'::"text") AS "has_capability")));



ALTER TABLE "studio"."scratchpad_statuses" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "scratchpad_tag_delete_owned" ON "studio"."scratchpad_card_tags" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND (( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability") OR ( SELECT "iam_private"."has_capability"('studio.scratchpad.delete'::"text") AS "has_capability"))));



CREATE POLICY "scratchpad_tag_insert_owned" ON "studio"."scratchpad_card_tags" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND (( SELECT "iam_private"."has_capability"('studio.scratchpad.create'::"text") AS "has_capability") OR ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability"))));



CREATE POLICY "scratchpad_tag_read_owned" ON "studio"."scratchpad_card_tags" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.read'::"text") AS "has_capability")));



ALTER TABLE "studio"."scratchpad_tags" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "scratchpad_update_owned" ON "studio"."scratchpad_attachments" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_update_owned" ON "studio"."scratchpad_boards" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_update_owned" ON "studio"."scratchpad_entries" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_update_owned" ON "studio"."scratchpad_links" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_update_owned" ON "studio"."scratchpad_statuses" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability")));



CREATE POLICY "scratchpad_update_owned" ON "studio"."scratchpad_tags" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.scratchpad.update'::"text") AS "has_capability")));



ALTER TABLE "studio"."tool_favorites" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "tool_favorites_delete_owned" ON "studio"."tool_favorites" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.tools.delete'::"text") AS "has_capability")));



CREATE POLICY "tool_favorites_insert_owned" ON "studio"."tool_favorites" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.tools.create'::"text") AS "has_capability")));



CREATE POLICY "tool_favorites_select_owned" ON "studio"."tool_favorites" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.tools.read'::"text") AS "has_capability")));



ALTER TABLE "studio"."tool_history" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "tool_history_delete_owned" ON "studio"."tool_history" FOR DELETE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.tools.delete'::"text") AS "has_capability")));



CREATE POLICY "tool_history_insert_owned" ON "studio"."tool_history" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.tools.create'::"text") AS "has_capability")));



CREATE POLICY "tool_history_select_owned" ON "studio"."tool_history" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.tools.read'::"text") AS "has_capability")));



CREATE POLICY "tool_history_update_owned" ON "studio"."tool_history" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.tools.update'::"text") AS "has_capability"))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.tools.update'::"text") AS "has_capability")));



CREATE POLICY "typing_results_insert_owned" ON "studio"."typing_test_results" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.typing.create'::"text") AS "has_capability")));



CREATE POLICY "typing_results_select_owned" ON "studio"."typing_test_results" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "iam_private"."has_capability"('studio.typing.read'::"text") AS "has_capability")));



ALTER TABLE "studio"."typing_test_results" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "studio"."workspace_preferences" ENABLE ROW LEVEL SECURITY;


GRANT USAGE ON SCHEMA "studio" TO "authenticated";
GRANT USAGE ON SCHEMA "studio" TO "service_role";
GRANT USAGE ON SCHEMA "studio" TO "jg_studio";



GRANT ALL ON TYPE "studio"."game_session_status" TO "authenticated";
GRANT ALL ON TYPE "studio"."game_session_status" TO "service_role";
GRANT ALL ON TYPE "studio"."game_session_status" TO "jg_studio";



REVOKE ALL ON FUNCTION "studio"."assert_file_actor"("p_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."assert_file_actor"("p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "studio"."assert_file_actor"("p_user_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "studio"."create_directory_path"("p_user_id" "uuid", "p_directory_path" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."create_directory_path"("p_user_id" "uuid", "p_directory_path" "text") TO "service_role";
GRANT ALL ON FUNCTION "studio"."create_directory_path"("p_user_id" "uuid", "p_directory_path" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "studio"."create_scratchpad_board"("p_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."create_scratchpad_board"("p_name" "text") TO "authenticated";
GRANT ALL ON FUNCTION "studio"."create_scratchpad_board"("p_name" "text") TO "service_role";



REVOKE ALL ON FUNCTION "studio"."finance_backup"() FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."finance_backup"() TO "authenticated";
GRANT ALL ON FUNCTION "studio"."finance_backup"() TO "service_role";



REVOKE ALL ON FUNCTION "studio"."finance_overview"("p_month" "date") FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."finance_overview"("p_month" "date") TO "authenticated";
GRANT ALL ON FUNCTION "studio"."finance_overview"("p_month" "date") TO "service_role";



REVOKE ALL ON FUNCTION "studio"."generate_storage_path"("p_user_id" "uuid", "p_file_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."generate_storage_path"("p_user_id" "uuid", "p_file_name" "text") TO "authenticated";
GRANT ALL ON FUNCTION "studio"."generate_storage_path"("p_user_id" "uuid", "p_file_name" "text") TO "service_role";



GRANT ALL ON TABLE "studio"."file_entries" TO "service_role";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."file_entries" TO "authenticated";



REVOKE ALL ON FUNCTION "studio"."get_file_by_path"("p_user_id" "uuid", "p_file_path" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."get_file_by_path"("p_user_id" "uuid", "p_file_path" "text") TO "service_role";
GRANT ALL ON FUNCTION "studio"."get_file_by_path"("p_user_id" "uuid", "p_file_path" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "studio"."handle_soft_delete"() FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."handle_soft_delete"() TO "service_role";



REVOKE ALL ON FUNCTION "studio"."initialize_finance_settings"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "studio"."list_directory"("p_user_id" "uuid", "p_directory_path" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."list_directory"("p_user_id" "uuid", "p_directory_path" "text") TO "service_role";
GRANT ALL ON FUNCTION "studio"."list_directory"("p_user_id" "uuid", "p_directory_path" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "studio"."protect_scratchpad_structure"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "studio"."record_game_action"("p_actor_user_id" "uuid", "p_session_id" "uuid", "p_participant_id" "uuid", "p_move_number" integer, "p_move_payload" "jsonb", "p_resulting_state" "jsonb", "p_next_turn_participant_id" "uuid", "p_winner_participant_id" "uuid", "p_session_status" "studio"."game_session_status", "p_completed_at" timestamp with time zone, "p_result_outcome" "text", "p_result_winner_participant_id" "uuid", "p_result_summary" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."record_game_action"("p_actor_user_id" "uuid", "p_session_id" "uuid", "p_participant_id" "uuid", "p_move_number" integer, "p_move_payload" "jsonb", "p_resulting_state" "jsonb", "p_next_turn_participant_id" "uuid", "p_winner_participant_id" "uuid", "p_session_status" "studio"."game_session_status", "p_completed_at" timestamp with time zone, "p_result_outcome" "text", "p_result_winner_participant_id" "uuid", "p_result_summary" "jsonb") TO "service_role";
GRANT ALL ON FUNCTION "studio"."record_game_action"("p_actor_user_id" "uuid", "p_session_id" "uuid", "p_participant_id" "uuid", "p_move_number" integer, "p_move_payload" "jsonb", "p_resulting_state" "jsonb", "p_next_turn_participant_id" "uuid", "p_winner_participant_id" "uuid", "p_session_status" "studio"."game_session_status", "p_completed_at" timestamp with time zone, "p_result_outcome" "text", "p_result_winner_participant_id" "uuid", "p_result_summary" "jsonb") TO "jg_studio";



REVOKE ALL ON FUNCTION "studio"."restore_file"("p_file_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."restore_file"("p_file_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "studio"."restore_file"("p_file_id" "uuid") TO "service_role";



GRANT ALL ON TABLE "studio"."scratchpad_entries" TO "service_role";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."scratchpad_entries" TO "authenticated";



REVOKE ALL ON FUNCTION "studio"."save_scratchpad_card"("p_id" "uuid", "p_board_id" "uuid", "p_status_id" "uuid", "p_title" "text", "p_content" "text", "p_entry_type" "text", "p_language" "text", "p_position" integer, "p_expected" timestamp with time zone, "p_links" "jsonb", "p_files" "uuid"[], "p_tags" "uuid"[], "p_due_date" "date", "p_due_time" time without time zone, "p_due_timezone" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."save_scratchpad_card"("p_id" "uuid", "p_board_id" "uuid", "p_status_id" "uuid", "p_title" "text", "p_content" "text", "p_entry_type" "text", "p_language" "text", "p_position" integer, "p_expected" timestamp with time zone, "p_links" "jsonb", "p_files" "uuid"[], "p_tags" "uuid"[], "p_due_date" "date", "p_due_time" time without time zone, "p_due_timezone" "text") TO "authenticated";
GRANT ALL ON FUNCTION "studio"."save_scratchpad_card"("p_id" "uuid", "p_board_id" "uuid", "p_status_id" "uuid", "p_title" "text", "p_content" "text", "p_entry_type" "text", "p_language" "text", "p_position" integer, "p_expected" timestamp with time zone, "p_links" "jsonb", "p_files" "uuid"[], "p_tags" "uuid"[], "p_due_date" "date", "p_due_time" time without time zone, "p_due_timezone" "text") TO "service_role";



REVOKE ALL ON FUNCTION "studio"."soft_delete_file"("p_file_id" "uuid", "p_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."soft_delete_file"("p_file_id" "uuid", "p_user_id" "uuid") TO "service_role";
GRANT ALL ON FUNCTION "studio"."soft_delete_file"("p_file_id" "uuid", "p_user_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "studio"."update_parent_child_count"() FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."update_parent_child_count"() TO "service_role";



REVOKE ALL ON FUNCTION "studio"."validate_file_type"() FROM PUBLIC;
GRANT ALL ON FUNCTION "studio"."validate_file_type"() TO "service_role";



REVOKE ALL ON FUNCTION "studio"."validate_finance_category"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "studio"."validate_finance_currency"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "studio"."validate_finance_record"() FROM PUBLIC;



GRANT ALL ON TABLE "studio"."file_type_categories" TO "service_role";
GRANT SELECT ON TABLE "studio"."file_type_categories" TO "authenticated";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."finance_accounts" TO "authenticated";
GRANT ALL ON TABLE "studio"."finance_accounts" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."finance_budgets" TO "authenticated";
GRANT ALL ON TABLE "studio"."finance_budgets" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."finance_categories" TO "authenticated";
GRANT ALL ON TABLE "studio"."finance_categories" TO "service_role";



GRANT SELECT,INSERT,UPDATE ON TABLE "studio"."finance_settings" TO "authenticated";
GRANT ALL ON TABLE "studio"."finance_settings" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."finance_transactions" TO "authenticated";
GRANT ALL ON TABLE "studio"."finance_transactions" TO "service_role";



GRANT ALL ON TABLE "studio"."game_session_moves" TO "service_role";
GRANT SELECT ON TABLE "studio"."game_session_moves" TO "authenticated";
GRANT SELECT,INSERT ON TABLE "studio"."game_session_moves" TO "jg_studio";



GRANT ALL ON TABLE "studio"."game_session_participants" TO "service_role";
GRANT SELECT ON TABLE "studio"."game_session_participants" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."game_session_participants" TO "jg_studio";



GRANT ALL ON TABLE "studio"."game_session_results" TO "service_role";
GRANT SELECT ON TABLE "studio"."game_session_results" TO "authenticated";
GRANT SELECT,INSERT,UPDATE ON TABLE "studio"."game_session_results" TO "jg_studio";



GRANT ALL ON TABLE "studio"."game_sessions" TO "service_role";
GRANT SELECT ON TABLE "studio"."game_sessions" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."game_sessions" TO "jg_studio";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."scratchpad_attachments" TO "authenticated";
GRANT ALL ON TABLE "studio"."scratchpad_attachments" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."scratchpad_boards" TO "authenticated";
GRANT ALL ON TABLE "studio"."scratchpad_boards" TO "service_role";



GRANT SELECT,INSERT,DELETE ON TABLE "studio"."scratchpad_card_tags" TO "authenticated";
GRANT ALL ON TABLE "studio"."scratchpad_card_tags" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."scratchpad_links" TO "authenticated";
GRANT ALL ON TABLE "studio"."scratchpad_links" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."scratchpad_statuses" TO "authenticated";
GRANT ALL ON TABLE "studio"."scratchpad_statuses" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."scratchpad_tags" TO "authenticated";
GRANT ALL ON TABLE "studio"."scratchpad_tags" TO "service_role";



GRANT ALL ON TABLE "studio"."tool_favorites" TO "service_role";
GRANT SELECT,INSERT,DELETE ON TABLE "studio"."tool_favorites" TO "authenticated";



GRANT ALL ON TABLE "studio"."tool_history" TO "service_role";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "studio"."tool_history" TO "authenticated";



GRANT ALL ON TABLE "studio"."typing_test_results" TO "service_role";
GRANT SELECT,INSERT ON TABLE "studio"."typing_test_results" TO "authenticated";



GRANT SELECT,INSERT,UPDATE ON TABLE "studio"."workspace_preferences" TO "authenticated";
GRANT ALL ON TABLE "studio"."workspace_preferences" TO "service_role";

create table studio.scratchpad_boards (
 id uuid primary key default foundation.uuid_v7(),user_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(length(btrim(name)) between 1 and 120),is_default boolean not null default false,
 created_at timestamptz not null default now(),unique(id,user_id)
);
create unique index scratchpad_default_board on studio.scratchpad_boards(user_id) where is_default;
create table studio.scratchpad_statuses (
 id uuid primary key default foundation.uuid_v7(),user_id uuid not null,board_id uuid not null,
 name text not null check(length(btrim(name)) between 1 and 120),color text not null default 'sage',position integer not null default 0,
 unique(id,board_id,user_id),foreign key(board_id,user_id) references studio.scratchpad_boards(id,user_id) on delete cascade
);
create table studio.scratchpad_groups (
 id uuid primary key default foundation.uuid_v7(),user_id uuid not null,board_id uuid not null,
 name text not null check(length(btrim(name)) between 1 and 120),icon text not null default 'folder',color text not null default 'sage',position integer not null default 0,
 unique(id,board_id,user_id),foreign key(board_id,user_id) references studio.scratchpad_boards(id,user_id) on delete cascade
);
alter table studio.scratchpad_entries add column board_id uuid;
alter table studio.scratchpad_entries add column status_id uuid;
alter table studio.scratchpad_entries add column group_id uuid;
alter table studio.scratchpad_entries add column title text not null default 'Untitled' check(length(btrim(title)) between 1 and 140);
alter table studio.scratchpad_entries add column position integer not null default 0;
alter table studio.scratchpad_entries add column archived boolean not null default false;
alter table studio.scratchpad_entries add constraint scratchpad_entries_owner_key unique(id,user_id);

-- Preserve existing private notes/code and read state when initializing boards.
insert into studio.scratchpad_boards(user_id,name,is_default) select distinct user_id,'Inbox',true from studio.scratchpad_entries;
insert into studio.scratchpad_statuses(user_id,board_id,name,color,position)
select board.user_id,board.id,status.name,status.color,status.position
from studio.scratchpad_boards board cross join(values('Inbox','sage',0),('In progress','blue',100),('Done','lavender',200)) status(name,color,position);
update studio.scratchpad_entries entry set board_id=board.id,
 status_id=(select status.id from studio.scratchpad_statuses status where status.board_id=board.id and status.name=case when coalesce(entry.is_read,false) then 'Done' else 'Inbox' end),
 title=coalesce(nullif(btrim(left(regexp_replace(entry.content,E'[\\n\\r]+',' ','g'),80)),''),'Untitled')
from studio.scratchpad_boards board where board.user_id=entry.user_id and board.is_default;
alter table studio.scratchpad_entries alter column board_id set not null;
alter table studio.scratchpad_entries alter column status_id set not null;
alter table studio.scratchpad_entries drop column is_read;
alter table studio.scratchpad_entries add foreign key(board_id,user_id) references studio.scratchpad_boards(id,user_id) on delete cascade;
alter table studio.scratchpad_entries add foreign key(status_id,board_id,user_id) references studio.scratchpad_statuses(id,board_id,user_id);
alter table studio.scratchpad_entries add foreign key(group_id,board_id,user_id) references studio.scratchpad_groups(id,board_id,user_id);
create index scratchpad_board_cards on studio.scratchpad_entries(user_id,board_id,archived,position,created_at desc);

alter table studio.file_entries add constraint file_entries_owner_key unique(id,user_id);
create table studio.scratchpad_links (
 id uuid primary key default foundation.uuid_v7(),user_id uuid not null,entry_id uuid not null,
 url text not null check(length(url)<=2000 and url ~ '^https?://[^/[:space:]]+'),
 unique(entry_id,url),foreign key(entry_id,user_id) references studio.scratchpad_entries(id,user_id) on delete cascade
);
create table studio.scratchpad_attachments (
 user_id uuid not null,entry_id uuid not null,file_id uuid not null,primary key(entry_id,file_id),
 foreign key(entry_id,user_id) references studio.scratchpad_entries(id,user_id) on delete cascade,
 foreign key(file_id,user_id) references studio.file_entries(id,user_id)
);
create table studio.workspace_preferences (
 user_id uuid not null references auth.users(id) on delete cascade,surface text not null check(surface in('files','scratchpad')),
 preferences jsonb not null default '{}'::jsonb check(jsonb_typeof(preferences)='object' and length(preferences::text)<=2000),
 primary key(user_id,surface)
);

create function studio.create_scratchpad_board(p_name text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare result uuid;
begin
 if (select auth.uid()) is null or not (select iam_private.has_capability('studio.scratchpad.create')) then raise exception using errcode='42501',message='Board creation is not assigned';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 insert into studio.scratchpad_boards(user_id,name,is_default) values(auth.uid(),p_name,not exists(select 1 from studio.scratchpad_boards where user_id=auth.uid())) returning id into result;
 insert into studio.scratchpad_statuses(user_id,board_id,name,color,position)
 select auth.uid(),result,status.name,status.color,status.position from(values('Inbox','sage',0),('In progress','blue',100),('Done','lavender',200)) status(name,color,position);
 return result;
end $$;

create function studio.save_scratchpad_card(
 p_id uuid,p_board_id uuid,p_status_id uuid,p_group_id uuid,p_title text,p_content text,p_entry_type text,p_language text,p_position integer,
 p_expected timestamptz,p_links jsonb,p_files uuid[]
) returns studio.scratchpad_entries language plpgsql security invoker set search_path='' as $$
declare result studio.scratchpad_entries; existing studio.scratchpad_entries; link text;
begin
 if auth.uid() is null then raise exception using errcode='42501',message='Authentication required';end if;
 if length(p_title)>140 or length(p_content)>100000 or p_entry_type not in('text','code') or length(coalesce(p_language,''))>40 then raise exception using errcode='22023',message='Invalid card fields';end if;
 if p_links is null or jsonb_typeof(p_links)<>'array' or jsonb_array_length(p_links)>20 or coalesce(array_length(p_files,1),0)>20 then raise exception using errcode='22023',message='Use up to 20 links and attachments';end if;
 if p_id is null or p_expected is null then
   if not iam_private.has_capability('studio.scratchpad.create') then raise exception using errcode='42501',message='Card creation is not assigned';end if;
   insert into studio.scratchpad_entries(id,user_id,board_id,status_id,group_id,title,content,entry_type,language,position)
   values(coalesce(p_id,foundation.uuid_v7()),auth.uid(),p_board_id,p_status_id,p_group_id,p_title,p_content,p_entry_type,case when p_entry_type='code' then p_language else null end,p_position) returning * into result;
 else
   if not iam_private.has_capability('studio.scratchpad.update') then raise exception using errcode='42501',message='Card updates are not assigned';end if;
   select * into existing from studio.scratchpad_entries where id=p_id and user_id=auth.uid() for update;
   if not found then raise exception using errcode='P0002',message='Card not found';end if;
   if existing.updated_at is distinct from p_expected then raise exception using errcode='40001',message='This card changed on another device. Reload before saving';end if;
   update studio.scratchpad_entries set board_id=p_board_id,status_id=p_status_id,group_id=p_group_id,title=p_title,content=p_content,entry_type=p_entry_type,
   language=case when p_entry_type='code' then p_language else null end,position=p_position,updated_at=now()
   where id=p_id and user_id=auth.uid() returning * into result;
 end if;
 if exists(select 1 from unnest(p_files) id where not exists(select 1 from studio.file_entries file where file.id=id and file.user_id=auth.uid() and not file.is_deleted and not file.is_directory)) then raise exception using errcode='22023',message='Attachments must be active files owned by you';end if;
 delete from studio.scratchpad_links where entry_id=result.id and user_id=auth.uid();
 for link in select jsonb_array_elements_text(p_links) loop
   insert into studio.scratchpad_links(user_id,entry_id,url) values(auth.uid(),result.id,link);
 end loop;
 delete from studio.scratchpad_attachments where entry_id=result.id and user_id=auth.uid();
 insert into studio.scratchpad_attachments(user_id,entry_id,file_id) select auth.uid(),result.id,id from(select distinct unnest(p_files) id) files;
 return result;
end $$;

-- Link/attachment replacement is an update operation on a card. The child
-- policies intentionally let update-only roles replace these owned children.
do $$ declare object text;begin
 foreach object in array array['scratchpad_boards','scratchpad_statuses','scratchpad_groups','scratchpad_links','scratchpad_attachments'] loop
   execute format('alter table studio.%I enable row level security',object);
   execute format('create policy scratchpad_read_owned on studio.%I for select to authenticated using(user_id=(select auth.uid()) and (select iam_private.has_capability(''studio.scratchpad.read'')))',object);
   execute format('create policy scratchpad_create_owned on studio.%I for insert to authenticated with check(user_id=(select auth.uid()) and (select iam_private.has_capability(''studio.scratchpad.create'')))',object);
   execute format('create policy scratchpad_update_owned on studio.%I for update to authenticated using(user_id=(select auth.uid()) and (select iam_private.has_capability(''studio.scratchpad.update''))) with check(user_id=(select auth.uid()) and (select iam_private.has_capability(''studio.scratchpad.update'')))',object);
   execute format('create policy scratchpad_delete_owned on studio.%I for delete to authenticated using(user_id=(select auth.uid()) and (select iam_private.has_capability(''studio.scratchpad.delete'')))',object);
   execute format('grant select,insert,update,delete on studio.%I to authenticated',object);
   execute format('grant all on studio.%I to service_role',object);
 end loop;
end $$;
drop policy scratchpad_create_owned on studio.scratchpad_links;
drop policy scratchpad_delete_owned on studio.scratchpad_links;
drop policy scratchpad_create_owned on studio.scratchpad_attachments;
drop policy scratchpad_delete_owned on studio.scratchpad_attachments;
create policy scratchpad_child_insert_owned on studio.scratchpad_links for insert to authenticated with check(user_id=(select auth.uid()) and ((select iam_private.has_capability('studio.scratchpad.create')) or (select iam_private.has_capability('studio.scratchpad.update'))));
create policy scratchpad_child_delete_owned on studio.scratchpad_links for delete to authenticated using(user_id=(select auth.uid()) and ((select iam_private.has_capability('studio.scratchpad.update')) or (select iam_private.has_capability('studio.scratchpad.delete'))));
create policy scratchpad_child_insert_owned on studio.scratchpad_attachments for insert to authenticated with check(user_id=(select auth.uid()) and ((select iam_private.has_capability('studio.scratchpad.create')) or (select iam_private.has_capability('studio.scratchpad.update'))));
create policy scratchpad_child_delete_owned on studio.scratchpad_attachments for delete to authenticated using(user_id=(select auth.uid()) and ((select iam_private.has_capability('studio.scratchpad.update')) or (select iam_private.has_capability('studio.scratchpad.delete'))));

alter table studio.workspace_preferences enable row level security;
create policy preferences_read_owned on studio.workspace_preferences for select to authenticated using(user_id=auth.uid() and iam_private.has_capability('studio.'||surface||'.read'));
create policy preferences_create_owned on studio.workspace_preferences for insert to authenticated with check(user_id=auth.uid() and iam_private.has_capability('studio.'||surface||'.create'));
create policy preferences_update_owned on studio.workspace_preferences for update to authenticated using(user_id=auth.uid() and iam_private.has_capability('studio.'||surface||'.update')) with check(user_id=auth.uid() and iam_private.has_capability('studio.'||surface||'.update'));
grant select,insert,update on studio.workspace_preferences to authenticated;
grant all on studio.workspace_preferences to service_role;

create function studio.protect_scratchpad_structure() returns trigger language plpgsql security invoker set search_path='' as $$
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
create trigger protect_scratchpad_board before delete on studio.scratchpad_boards for each row execute function studio.protect_scratchpad_structure();
create trigger protect_scratchpad_last_status before delete on studio.scratchpad_statuses for each row execute function studio.protect_scratchpad_structure();
revoke all on function studio.create_scratchpad_board(text),studio.save_scratchpad_card(uuid,uuid,uuid,uuid,text,text,text,text,integer,timestamptz,jsonb,uuid[]),studio.protect_scratchpad_structure() from public,anon;
grant execute on function studio.create_scratchpad_board(text),studio.save_scratchpad_card(uuid,uuid,uuid,uuid,text,text,text,text,integer,timestamptz,jsonb,uuid[]) to authenticated,service_role;

-- Realtime is limited to owned product tables and RLS-bound subscribers.
alter table studio.scratchpad_statuses replica identity full;
alter table studio.scratchpad_groups replica identity full;
do $$ begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') then
   alter publication supabase_realtime add table studio.scratchpad_statuses,studio.scratchpad_groups,studio.scratchpad_links,studio.scratchpad_attachments;
 end if;
end $$;

create index scratchpad_status_order on studio.scratchpad_statuses(user_id,board_id,position);
create index scratchpad_group_order on studio.scratchpad_groups(user_id,board_id,position);
create index scratchpad_link_owner on studio.scratchpad_links(user_id,entry_id);
create index scratchpad_attachment_owner on studio.scratchpad_attachments(user_id,entry_id);
create index scratchpad_board_owner_order on studio.scratchpad_boards(user_id,created_at);
create index scratchpad_attachment_file_owner on studio.scratchpad_attachments(user_id,file_id);
create index file_active_document_order on studio.file_entries(user_id,created_at desc) where not is_deleted and not is_directory;

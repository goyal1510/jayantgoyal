-- Preserve every existing group and assignment as a reusable, board-owned tag.
alter table studio.scratchpad_groups rename to scratchpad_tags;
do $$ declare item record; begin
 for item in select conname from pg_constraint where conrelid='studio.scratchpad_tags'::regclass loop
   execute format('alter table studio.scratchpad_tags rename constraint %I to %I',item.conname,replace(item.conname,'scratchpad_groups','scratchpad_tags'));
 end loop;
end $$;
alter index studio.scratchpad_group_order rename to scratchpad_tag_order;
alter table studio.scratchpad_entries add constraint scratchpad_entries_board_owner_key unique(id,board_id,user_id);
create table studio.scratchpad_card_tags (
 user_id uuid not null, board_id uuid not null, entry_id uuid not null, tag_id uuid not null,
 primary key(entry_id,tag_id),
 foreign key(entry_id,board_id,user_id) references studio.scratchpad_entries(id,board_id,user_id) on delete cascade,
 foreign key(tag_id,board_id,user_id) references studio.scratchpad_tags(id,board_id,user_id) on delete cascade
);
insert into studio.scratchpad_card_tags(user_id,board_id,entry_id,tag_id)
 select user_id,board_id,id,group_id from studio.scratchpad_entries where group_id is not null;
drop function studio.save_scratchpad_card(uuid,uuid,uuid,uuid,text,text,text,text,integer,timestamptz,jsonb,uuid[]);
alter table studio.scratchpad_entries drop column group_id;
alter table studio.scratchpad_entries add column due_date date, add column due_time time(0), add column due_timezone text;
alter table studio.scratchpad_entries add constraint scratchpad_due_fields_check check (
 (due_time is null and due_timezone is null) or
 (due_time is not null and due_date is not null and due_timezone is not null and length(due_timezone) between 1 and 100)
);
-- Grouping is now always by status; retain unrelated account preferences.
update studio.workspace_preferences set preferences=preferences-'group_by' where surface='scratchpad';
create index scratchpad_card_tag_owner on studio.scratchpad_card_tags(user_id,board_id,entry_id);
create index scratchpad_card_tag_reference on studio.scratchpad_card_tags(tag_id,board_id,user_id);
alter table studio.scratchpad_card_tags enable row level security;
revoke all on studio.scratchpad_card_tags from public,anon;
grant select,insert,delete on studio.scratchpad_card_tags to authenticated;
grant all on studio.scratchpad_card_tags to service_role;
create policy scratchpad_tag_read_owned on studio.scratchpad_card_tags for select to authenticated
 using(user_id=(select auth.uid()) and (select iam_private.has_capability('studio.scratchpad.read')));
create policy scratchpad_tag_insert_owned on studio.scratchpad_card_tags for insert to authenticated
 with check(user_id=(select auth.uid()) and ((select iam_private.has_capability('studio.scratchpad.create')) or (select iam_private.has_capability('studio.scratchpad.update'))));
create policy scratchpad_tag_delete_owned on studio.scratchpad_card_tags for delete to authenticated
 using(user_id=(select auth.uid()) and ((select iam_private.has_capability('studio.scratchpad.update')) or (select iam_private.has_capability('studio.scratchpad.delete'))));

create function studio.save_scratchpad_card(
 p_id uuid,p_board_id uuid,p_status_id uuid,p_title text,p_content text,p_entry_type text,p_language text,p_position integer,
 p_expected timestamptz,p_links jsonb,p_files uuid[],p_tags uuid[],p_due_date date,p_due_time time,p_due_timezone text
) returns studio.scratchpad_entries language plpgsql security invoker set search_path='' as $$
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
revoke all on function studio.save_scratchpad_card(uuid,uuid,uuid,text,text,text,text,integer,timestamptz,jsonb,uuid[],uuid[],date,time,text) from public,anon;
grant execute on function studio.save_scratchpad_card(uuid,uuid,uuid,text,text,text,text,integer,timestamptz,jsonb,uuid[],uuid[],date,time,text) to authenticated,service_role;
alter table studio.scratchpad_card_tags replica identity full;
do $$ begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') then
   alter publication supabase_realtime add table studio.scratchpad_card_tags;
 end if;
end $$;

-- Owners may read their trash metadata. Normal listing/download paths explicitly
-- exclude deleted entries; ownership and live IAM capability checks remain intact.
alter policy file_entries_select_owned on studio.file_entries
using (user_id = (select auth.uid()) and (select iam_private.has_capability('studio.files.read')));

-- Keep live paths unique, while permitting more than one deleted version.
alter table studio.file_entries drop constraint file_manager_files_user_id_file_path_is_deleted_key;
create unique index file_entries_live_path_key on studio.file_entries(user_id, file_path, is_deleted) where not is_deleted;

create function studio.restore_file(p_file_id uuid) returns boolean
language plpgsql security invoker set search_path = '' as $$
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
revoke all on function studio.restore_file(uuid) from public, anon;
grant execute on function studio.restore_file(uuid) to authenticated, service_role;
create or replace function studio.soft_delete_file(p_file_id uuid,p_user_id uuid) returns boolean
language plpgsql security invoker set search_path='' as $$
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

-- Direct Data API updates must enforce the same deletion capability as the RPC.
create or replace function studio.handle_soft_delete() returns trigger
language plpgsql security invoker set search_path='' as $$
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

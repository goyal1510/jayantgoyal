begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ declare folder uuid; child uuid; replacement uuid; begin
  folder := studio.create_directory_path(auth.uid(),'/docs/');
  child := studio.create_directory_path(auth.uid(),'/docs/child/');
  perform studio.soft_delete_file(folder,auth.uid());
  if not (select is_deleted from studio.file_entries where id=child) then raise exception 'Child was not trashed'; end if;
  perform studio.restore_file(folder);
  if (select is_deleted from studio.file_entries where id=child) then raise exception 'Child was not restored'; end if;
  if (select child_count from studio.file_entries where id=folder) <> 1 then raise exception 'Restored child count mismatch'; end if;
  perform studio.soft_delete_file(folder,auth.uid());
  replacement := studio.create_directory_path(auth.uid(),'/docs/');
  begin
    perform studio.restore_file(folder);
    raise exception 'Conflicting path restored';
  exception when unique_violation then null;
  end;
  if not (select is_deleted from studio.file_entries where id=folder) then raise exception 'Conflicting restore partially committed'; end if;
  perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
  begin
    perform studio.restore_file(folder);
    raise exception 'Cross-owner restore allowed';
  exception when no_data_found then null;
  end;
end $$;
rollback;

begin;
delete from iam.role_capabilities where role_key='studio.member' and capability_key='studio.files.delete';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ declare folder uuid;begin
 folder:=studio.create_directory_path(auth.uid(),'/update-only/');
 begin update studio.file_entries set is_deleted=true,deleted_at=now() where id=folder;raise exception 'Update-only role could delete';exception when insufficient_privilege then null;end;
end $$;
rollback;

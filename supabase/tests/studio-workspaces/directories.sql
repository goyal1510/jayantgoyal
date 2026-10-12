begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select studio.create_directory_path(auth.uid(),'/');
select studio.create_directory_path(auth.uid(),'/documents/personal/');
do $$ begin
  if (select count(*) from studio.list_directory(auth.uid(),'/')) <> 1 then raise exception 'Root listing mismatch'; end if;
  begin
    perform studio.create_directory_path('00000000-0000-4000-8000-000000000002','/');
    raise exception 'Cross-owner creation was allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;

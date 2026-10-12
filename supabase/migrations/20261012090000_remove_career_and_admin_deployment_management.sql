begin;

delete from iam.role_capabilities
where capability_key in (
  'admin.career.read',
  'admin.career.create',
  'admin.career.update',
  'admin.deployments.read',
  'admin.deployments.create',
  'admin.deployments.update',
  'admin.deployments.delete'
);

delete from iam.capabilities
where key in (
  'admin.career.read',
  'admin.career.create',
  'admin.career.update',
  'admin.deployments.read',
  'admin.deployments.create',
  'admin.deployments.update',
  'admin.deployments.delete'
);

drop schema if exists career cascade;

alter role authenticator set pgrst.db_schemas =
  'public,graphql_public,iam,studio,portfolio';
notify pgrst, 'reload config';
notify pgrst, 'reload schema';

commit;

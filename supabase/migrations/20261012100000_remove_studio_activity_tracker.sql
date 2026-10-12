begin;

delete from iam.role_capabilities
where capability_key in (
  'studio.activity.read',
  'studio.activity.create',
  'studio.activity.update',
  'studio.activity.delete'
);

delete from iam.capabilities
where key in (
  'studio.activity.read',
  'studio.activity.create',
  'studio.activity.update',
  'studio.activity.delete'
);

drop table if exists studio.activity_tracker_entries;
drop table if exists studio.activity_tracker_activities;

notify pgrst, 'reload schema';

commit;

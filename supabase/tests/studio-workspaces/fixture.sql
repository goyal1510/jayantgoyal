insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
insert into iam.profiles(user_id) select id from auth.users;
insert into iam.products(key,name) values ('studio','Studio');
insert into iam.product_memberships(product_key,user_id) select 'studio',id from auth.users;
insert into iam.roles(key,name,scope_type,product_key) values ('studio.member','Member','product','studio');
insert into iam.capabilities(key,product_key,resource,action) select 'studio.'||resource||'.'||action,'studio',resource,action from unnest(array['files','scratchpad','finance']) resource cross join unnest(array['read','create','update','delete']) action;
insert into iam.role_capabilities(role_key,capability_key) select 'studio.member',key from iam.capabilities;
insert into iam.product_role_assignments(product_key,user_id,role_key) select 'studio',id,'studio.member' from auth.users;

insert into studio.file_type_categories(type_name,display_name,icon,allowed_mime_types,max_size_bytes,can_preview) values ('directory','Folder','folder',array['inode/directory'],0,false);

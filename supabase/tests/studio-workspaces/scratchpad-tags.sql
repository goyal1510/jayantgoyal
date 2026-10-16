-- Exercise the forward data conversion against the hosted baseline, when needed.
select (to_regclass('studio.scratchpad_groups') is not null) as needs_tags_migration \gset
\if :needs_tags_migration
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $$ declare board uuid;status uuid;tag uuid;begin
 board:=studio.create_scratchpad_board('Migration fixture');
 select id into status from studio.scratchpad_statuses where board_id=board order by position limit 1;
 insert into studio.scratchpad_groups(user_id,board_id,name) values(auth.uid(),board,'Preserved group') returning id into tag;
 perform studio.save_scratchpad_card(null,board,status,tag,'Preserved assignment','','text',null,0,null,'[]','{}');
end $$;
reset role;
\ir ../../migrations/20261016074937_scratchpad_tags_due_dates.sql
\endif
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ declare board uuid;status uuid;tag1 uuid;tag2 uuid;other_tag uuid;other_board uuid;card studio.scratchpad_entries;previous_version timestamptz;folder uuid;begin
 if to_regclass('studio.scratchpad_groups') is not null or exists(select 1 from information_schema.columns where table_schema='studio' and table_name='scratchpad_entries' and column_name='group_id') then raise exception 'Groups remain';end if;
 if exists(select 1 from studio.scratchpad_entries where title='Preserved assignment') and not exists(select 1 from studio.scratchpad_card_tags ct join studio.scratchpad_entries saved on saved.id=ct.entry_id join studio.scratchpad_tags tag on tag.id=ct.tag_id where saved.title='Preserved assignment' and tag.name='Preserved group') then raise exception 'Legacy assignment lost';end if;
 board:=studio.create_scratchpad_board('Tags and deadlines');select id into status from studio.scratchpad_statuses where board_id=board order by position limit 1;
 insert into studio.scratchpad_tags(user_id,board_id,name) values(auth.uid(),board,'Personal') returning id into tag1;
 insert into studio.scratchpad_tags(user_id,board_id,name) values(auth.uid(),board,'Urgent') returning id into tag2;
 select * into card from studio.save_scratchpad_card(null,board,status,'Multiple tags','Private content','text',null,0,null,'["https://example.com"]','{}',array[tag1,tag2,tag1],'2026-10-20','09:30','Asia/Kolkata');
 if (select count(*) from studio.scratchpad_card_tags where entry_id=card.id)<>2 or card.due_date<>'2026-10-20'::date or card.due_time<>'09:30'::time or card.due_timezone<>'Asia/Kolkata' then raise exception 'Tags/deadline not saved';end if;
 previous_version:=card.updated_at;
 select * into card from studio.save_scratchpad_card(card.id,board,status,'Date only','Private content','text',null,0,card.updated_at,'[]','{}',array[tag2],'2026-10-21',null,null);
 if card.due_time is not null or (select count(*) from studio.scratchpad_card_tags where entry_id=card.id)<>1 then raise exception 'Atomic replacement failed';end if;
 begin perform studio.save_scratchpad_card(card.id,board,status,'Stale','','text',null,0,'2000-01-01','[]','{}','{}',null,null,null);raise exception 'Stale update allowed';exception when serialization_failure then null;end;
 other_board:=studio.create_scratchpad_board('Other board');
 insert into studio.scratchpad_tags(user_id,board_id,name) values(auth.uid(),other_board,'Other') returning id into other_tag;
 begin perform studio.save_scratchpad_card(card.id,board,status,'Wrong board','','text',null,0,card.updated_at,'[]','{}',array[other_tag],null,null,null);raise exception 'Cross-board tag allowed';exception when invalid_parameter_value then null;end;
 begin insert into studio.scratchpad_card_tags(user_id,board_id,entry_id,tag_id) values(auth.uid(),board,card.id,other_tag);raise exception 'Direct cross-board tag allowed';exception when foreign_key_violation then null;end;
 begin perform studio.save_scratchpad_card(card.id,board,status,'Bad deadline','','text',null,0,card.updated_at,'[]','{}','{}',null,'09:30','UTC');raise exception 'Time without date allowed';exception when invalid_parameter_value then null;end;
 begin perform studio.save_scratchpad_card(card.id,board,status,'Bad zone','','text',null,0,card.updated_at,'[]','{}','{}','2026-10-21','09:30','Mars/Time');raise exception 'Invalid zone allowed';exception when invalid_parameter_value then null;end;
 folder:=studio.create_directory_path(auth.uid(),'/tag-files/');
 begin perform studio.save_scratchpad_card(card.id,board,status,'Broken attachment','','text',null,0,card.updated_at,'[]',array[folder],array[tag1],null,null,null);raise exception 'Directory attachment allowed';exception when invalid_parameter_value then null;end;
 if (select title from studio.scratchpad_entries where id=card.id)<>'Date only' or not exists(select 1 from studio.scratchpad_card_tags where entry_id=card.id and tag_id=tag2) then raise exception 'Failed save partially replaced card/tags';end if;
 delete from studio.scratchpad_tags where id=tag2;
 if not exists(select 1 from studio.scratchpad_entries where id=card.id) or exists(select 1 from studio.scratchpad_card_tags where entry_id=card.id) then raise exception 'Tag removal damaged card';end if;
 begin delete from studio.scratchpad_statuses where id=status;raise exception 'Used status deleted';exception when foreign_key_violation then null;end;
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
 if exists(select 1 from studio.scratchpad_tags where board_id=board) or exists(select 1 from studio.scratchpad_card_tags where entry_id=card.id) then raise exception 'Tag ownership leaked';end if;
 begin insert into studio.scratchpad_card_tags(user_id,board_id,entry_id,tag_id) values(auth.uid(),board,card.id,tag1);raise exception 'Cross-owner attachment allowed';exception when foreign_key_violation then null;end;
end $$;
rollback;

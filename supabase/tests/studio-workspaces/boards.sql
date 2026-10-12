begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ declare board uuid;status uuid;card studio.scratchpad_entries;other_board uuid;folder uuid;before_count integer;begin
 board:=studio.create_scratchpad_board('Personal');select id into status from studio.scratchpad_statuses where board_id=board order by position limit 1;
 select * into card from studio.save_scratchpad_card(null,board,status,null,'Task','Private content','text',null,0,null,'["https://example.com"]','{}');
 if (select count(*) from studio.scratchpad_links where entry_id=card.id)<>1 then raise exception 'Link not saved';end if;
 begin perform studio.save_scratchpad_card(card.id,board,status,null,'Changed','Changed','text',null,0,'2000-01-01','[]','{}');raise exception 'Stale update permitted';exception when serialization_failure then null;end;
 folder:=studio.create_directory_path(auth.uid(),'/board-files/');
 begin perform studio.save_scratchpad_card(card.id,board,status,null,'Changed','Changed','text',null,0,card.updated_at,'[]',array[folder]);raise exception 'Directory attachment allowed';exception when invalid_parameter_value then null;end;
 if (select title from studio.scratchpad_entries where id=card.id)<>'Task' or (select count(*) from studio.scratchpad_links where entry_id=card.id)<>1 then raise exception 'Failed attachment partially saved';end if;
 begin delete from studio.scratchpad_boards where id=board;raise exception 'Default board deleted';exception when invalid_parameter_value then null;end;
 other_board:=studio.create_scratchpad_board('Temporary');delete from studio.scratchpad_boards where id=other_board;
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
 if exists(select 1 from studio.scratchpad_entries where id=card.id) or exists(select 1 from studio.scratchpad_links where entry_id=card.id) then raise exception 'Card ownership leaked';end if;
 begin perform studio.save_scratchpad_card(null,board,status,null,'Intruder','','text',null,0,null,'[]','{}');raise exception 'Cross-owner board allowed';exception when foreign_key_violation then null;end;
end $$;
rollback;

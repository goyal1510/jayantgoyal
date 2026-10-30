-- Apply only after all production applications run the Drizzle transaction code.
-- No CASCADE: an unexpected database dependency must block retirement.
DROP FUNCTION IF EXISTS portfolio.consume_contact_rate_limit(text);
--> statement-breakpoint
DROP FUNCTION IF EXISTS portfolio.save_section_presentation(text,jsonb,jsonb);
--> statement-breakpoint
DROP FUNCTION IF EXISTS portfolio.experience_total();
--> statement-breakpoint
DROP FUNCTION IF EXISTS iam.set_admin_access(uuid,uuid,text);
--> statement-breakpoint
DROP FUNCTION IF EXISTS iam.revoke_admin_access(uuid,uuid);
--> statement-breakpoint
DROP FUNCTION IF EXISTS studio.create_directory_path(uuid,text);
--> statement-breakpoint
DROP FUNCTION IF EXISTS studio.create_scratchpad_board(text);
--> statement-breakpoint
DROP FUNCTION IF EXISTS studio.finance_backup();
--> statement-breakpoint
DROP FUNCTION IF EXISTS studio.finance_overview(date);
--> statement-breakpoint
DROP FUNCTION IF EXISTS studio.generate_storage_path(uuid,text);
--> statement-breakpoint
DROP FUNCTION IF EXISTS studio.get_file_by_path(uuid,text);
--> statement-breakpoint
DROP FUNCTION IF EXISTS studio.list_directory(uuid,text);
--> statement-breakpoint
DROP FUNCTION IF EXISTS studio.record_game_action(uuid,uuid,uuid,integer,jsonb,jsonb,uuid,uuid,studio.game_session_status,timestamptz,text,uuid,jsonb);
--> statement-breakpoint
DROP FUNCTION IF EXISTS studio.restore_file(uuid);
--> statement-breakpoint
DROP FUNCTION IF EXISTS studio.save_scratchpad_card(uuid,uuid,uuid,text,text,text,text,integer,timestamptz,jsonb,uuid[],uuid[],date,time,text);
--> statement-breakpoint
DROP FUNCTION IF EXISTS studio.soft_delete_file(uuid,uuid);
--> statement-breakpoint
DROP FUNCTION IF EXISTS studio.assert_file_actor(uuid);
--> statement-breakpoint
NOTIFY pgrst, 'reload schema';

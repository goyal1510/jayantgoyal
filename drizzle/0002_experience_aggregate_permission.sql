CREATE POLICY "experience_aggregate_backend_select" ON "portfolio"."experience" AS PERMISSIVE FOR SELECT TO "jg_portfolio" USING (true);
--> statement-breakpoint
-- The backend can aggregate dates; anonymous users cannot read hidden career records.
GRANT SELECT(start_date,end_date,count_in_experience) ON portfolio.experience TO jg_portfolio;

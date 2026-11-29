-- The API and tracker use these tables through PostgREST as service_role.
-- New Supabase projects have no default Data API grants on public tables.
grant select, insert, delete on public.profiles to service_role;
grant select on public.usage_daily, public.usage_global_daily to service_role;
grant select, insert on public.tracked_links to service_role;
grant select, insert, update on public.tracked_emails, public.tracking_events, public.tracking_self_view_claims to service_role;

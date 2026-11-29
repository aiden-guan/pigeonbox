-- The standalone tracker manages these tables through PostgREST as service_role.
grant select, insert on public.tracked_links to service_role;
grant select, insert, update on public.tracked_emails, public.tracking_events, public.tracking_self_view_claims to service_role;

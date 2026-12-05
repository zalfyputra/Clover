-- Realtime only streams tables in the supabase_realtime publication.
alter publication supabase_realtime add table public.tasks;

-- Full old row on UPDATE/DELETE. Note: with RLS on, DELETE payloads may still lack sprint_id, and
-- Realtime cannot filter deletes, so delete delivery is verified end to end in the sync e2e test.
alter table public.tasks replica identity full;

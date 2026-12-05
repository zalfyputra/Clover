-- Revert to the default replica identity: DELETE payloads carry only the primary key,
-- so the full old row (other fields of a deleted task) is not broadcast to every subscriber.
-- Deletes are not filtered by sprint_id; the client removes by id.
alter table public.tasks replica identity default;

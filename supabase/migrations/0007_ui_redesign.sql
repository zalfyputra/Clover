-- Destructive: drops carry-over columns and nulls unmappable priorities. No down script; restore a backup to roll back.
alter table public.tasks add column created_at timestamptz not null default now();

update public.tasks set priority = lower(trim(priority)) where priority is not null;
update public.tasks set priority = null where priority is not null and priority not in ('urgent','high','normal','low');
alter table public.tasks add constraint tasks_priority_check check (priority in ('urgent','high','normal','low'));

drop function public.carry_over_sprint(uuid);
alter table public.tasks drop column carried_from_task_id, drop column origin_sprint_id;
alter table public.sprints drop column carried_over_at;

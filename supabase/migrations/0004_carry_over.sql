-- Carries unfinished tasks of a sprint into the next sprint of the same project.
-- A function body runs in one transaction: any exception rolls back every insert and update.
-- security invoker: RLS applies, so a caller only sees and changes their own rows.
alter table public.sprints add column carried_over_at timestamptz;

create function public.carry_over_sprint(p_sprint_id uuid)
returns int
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_sprint public.sprints%rowtype;
  v_next_id uuid;
  v_count int;
begin
  -- Row lock serializes concurrent carries of the same sprint.
  select * into v_sprint from public.sprints where id = p_sprint_id for update;
  if not found then
    raise exception 'sprint not found';
  end if;

  if v_sprint.carried_over_at is not null then
    raise exception 'already carried over';
  end if;

  select id into v_next_id
  from public.sprints
  where project_id = v_sprint.project_id and start_date > v_sprint.start_date
  order by start_date
  limit 1;
  if v_next_id is null then
    raise exception 'no next sprint';
  end if;

  -- Same fields as successorFields in src/lib/carry-over.ts.
  insert into public.tasks (
    owner_id, sprint_id, title, description, status, due_date, assignees,
    priority, tags, story_points, origin_sprint_id, carried_from_task_id
  )
  select
    owner_id, v_next_id, title, description, 'todo', due_date, assignees,
    priority, tags, 0.5, origin_sprint_id, id
  from public.tasks
  where sprint_id = p_sprint_id and status in ('todo', 'in_progress');
  get diagnostics v_count = row_count;

  -- Close exactly the originals that got a successor; story_points stay as they are.
  update public.tasks parent
  set status = 'done'
  where parent.sprint_id = p_sprint_id
    and exists (select 1 from public.tasks child where child.carried_from_task_id = parent.id);

  update public.sprints set carried_over_at = now() where id = p_sprint_id;

  return v_count;
end;
$$;

revoke execute on function public.carry_over_sprint(uuid) from public, anon;
grant execute on function public.carry_over_sprint(uuid) to authenticated;

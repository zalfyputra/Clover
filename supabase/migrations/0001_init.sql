create table projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users,
  name text not null,
  unique (id, owner_id)
);

create table sprints (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users,
  project_id uuid not null,
  name text not null,
  start_date date not null,
  end_date date not null, -- inclusive
  check (end_date >= start_date),
  unique (id, owner_id),
  foreign key (project_id, owner_id) references projects (id, owner_id) on delete restrict
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users,
  sprint_id uuid not null,
  title text not null,
  description text,
  status text not null default 'todo' check (status in ('todo','in_progress','done','cancelled')),
  start_date date,
  due_date date,
  assignees text[] not null default '{}',
  priority text,
  tags text[] not null default '{}',
  story_points numeric(4,1) not null default 0,
  origin_sprint_id uuid,
  carried_from_task_id uuid,
  unique (id, owner_id),
  foreign key (sprint_id, owner_id) references sprints (id, owner_id) on delete restrict,
  foreign key (origin_sprint_id, owner_id) references sprints (id, owner_id),
  foreign key (carried_from_task_id, owner_id) references tasks (id, owner_id) on delete restrict
);

alter table projects enable row level security;
alter table sprints enable row level security;
alter table tasks enable row level security;

create policy projects_select on projects for select using (owner_id = auth.uid());
create policy projects_insert on projects for insert with check (owner_id = auth.uid());
create policy projects_update on projects for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy projects_delete on projects for delete using (owner_id = auth.uid());

create policy sprints_select on sprints for select using (owner_id = auth.uid());
create policy sprints_insert on sprints for insert with check (owner_id = auth.uid());
create policy sprints_update on sprints for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy sprints_delete on sprints for delete using (owner_id = auth.uid());

create policy tasks_select on tasks for select using (owner_id = auth.uid());
create policy tasks_insert on tasks for insert with check (owner_id = auth.uid());
create policy tasks_update on tasks for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy tasks_delete on tasks for delete using (owner_id = auth.uid());

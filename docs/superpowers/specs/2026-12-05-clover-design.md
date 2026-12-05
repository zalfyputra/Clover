# Clover: Design

## Intent

A personal task manager for tracking work across several personal projects, usually organized by sprint. Built to be used daily on multiple devices and to serve as a portfolio piece. Simpler than ClickUp, with its own design.

## Goals

- Per-project sprints with date ranges.
- Tasks grouped by sprint, viewable across all projects.
- Same data on every device, updated live.
- Responsive: usable on phone and desktop.
- Carry unfinished work into the next sprint with a clear, traceable chain.

## Non-goals

- Workspaces, teams, multi-user collaboration, sharing.
- Notifications, integrations, time tracking, attachments.

## Anti-goals

- Silent data changes. Closing or moving a task never happens without the user's explicit action.
- Losing sprint history. Closed sprints stay readable and editable. Their tasks are never deleted by carry-over.

## Constraints

- Single user. Auth still required so RLS can enforce per-row ownership.
- Stack: Next.js (App Router), TypeScript, Tailwind CSS, Supabase (Postgres, Auth, Realtime), Vercel hosting, Zod validation, @supabase/ssr, dnd-kit, Vitest, Playwright.

## Approaches considered

1. **Live sync across devices (chosen).** Supabase backend, Realtime updates. Shows backend and data design. More work.
2. **Local-first, sync later.** Browser storage, offline use. Faster to ship. Weaker server-side story.

Chosen: approach 1. Reason: multi-device use is a requirement, and the backend is part of the portfolio value.

## Data model

- **project**: id, owner_id, name.
- **sprint**: id, owner_id, project_id, name, start_date, end_date (inclusive). Date ranges within a project do not overlap.
- **task**: id, owner_id, sprint_id, title, description, status, start_date, due_date, assignees, priority, tags, story_points (default 0.5 for carried tasks, 0 for new tasks unless set), origin_sprint_id, carried_from_task_id. `due_date` is informational only: a task past its due date stays open, and no behavior depends on it.

Rules:
- `origin_sprint_id` is set once, when a task is first created in a sprint. Carried copies copy it from the parent and never change it.
- `carried_from_task_id` links a successor to the task it continues. Null for tasks not carried.
- Tasks inherit project through their sprint.
- RLS on every table: owner_id = auth.uid().

## Carry-over behavior

- Triggered by an explicit "Carry over unfinished" action at sprint end, per sprint. Never automatic.
- For each unfinished task in the sprint:
  - Original: status set to done, story points kept at full value.
  - Successor: created in the next sprint of the same project, title/description/fields editable, story_points = 0.5 by default, origin_sprint_id copied from parent, carried_from_task_id = parent id.
- Velocity counts each task's story points in the sprint where it sits. The chain double-counts work by design (full points in the closed sprint, 0.5 in the next). Accepted.
- If no next sprint exists, the action asks the user to create one first.
- Carry-over runs once per sprint. A second run is blocked, so duplicate successors cannot be created.
- Closed sprints remain editable. Velocity is a live sum of current story points, so edits change it.
- Statuses: Todo, In progress, Done, Cancelled. Only Todo and In progress carry over.
- Delete: a task in a carry-chain, or a sprint or project containing tasks, cannot be deleted. The app shows a message instead.

## Sprint rules

- Sprint date ranges use inclusive end dates.
- Dec 1-14 is 14 days. Dec 15-29 is 15 days. Both are valid; the app shows the actual range.

## Views

- Project view: sprints for one project, tasks per sprint.
- Cross-project view: current sprint across all projects, default landing page.
- Mobile: single column, sprint switcher at top.

## Error handling

- Failed writes show an inline error and do not change local state.
- Realtime disconnect shows a small banner; changes resume on reconnect.

## Testing

- Unit (Vitest): carry-over logic, origin propagation, story point defaults, date range rules.
- End-to-end (Playwright): create project, create sprint, add task, carry over, verify chain.

## Left to the builder

- Exact UI layout and component breakdown.
- Drag-and-drop details beyond moving tasks between sprints.
- Schema migration file structure and naming.
- Realtime subscription granularity.

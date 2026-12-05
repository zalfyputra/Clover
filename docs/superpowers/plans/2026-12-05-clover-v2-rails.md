# Clover v2 (Rails) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Clover's core (projects, sprints, tasks, drag between sprints, live sync, email sign-in) as a Rails 8 app on branch `v2`, replacing the Next.js app at repo root.

**Architecture:** Rails 8 defaults. Rails 8 authentication generator for sign-in. Postgres exclusion constraint for sprint overlap. Turbo Streams for live sync. Stimulus plus SortableJS for drag between sprints. Minitest with system tests.

**Tech Stack:** Ruby 3.3+, Rails 8 (latest 8.x), PostgreSQL, Hotwire (Turbo, Stimulus), importmap, Propshaft, SortableJS (pinned via importmap), Minitest.

**Spec:** `docs/superpowers/specs/2026-12-05-clover-v2-rails-design.md`

## Global Constraints

- Ruby 3.3 or newer. System Ruby 2.6.10 is too old.
- PostgreSQL. Required for the `btree_gist` sprint overlap exclusion constraint.
- Delete is `on_delete: :restrict`. Deleting a project with sprints, or a sprint with tasks, is blocked with an error. Never cascade.
- No in-sprint task reordering. Same-sprint drops are a no-op on the client.
- Every row has `user_id`. Records of other users return 404.
- No Tailwind. No Node build step. No RSpec.
- Git state changes (`git add`, `git commit`, `git rm`, `git checkout`) need owner approval first. Each commit step below is a checkpoint: ask the owner, wait for yes.

## Review Focus

1. **Single-day sprint** (`start_date == end_date`): valid, and occupies that one day for overlap checks.
2. **Boundary touch** (sprint A ends 2026-12-10, sprint B starts 2026-12-10): overlap, rejected. Inclusive ranges.
3. **Empty or malformed date from form** (`""`, `"2026-02-30"`): validation error shown, no 500.
4. **Cross-user move** (task id of user A, sprint id of user B, or the reverse): 404, nothing changes.
5. **Delete with children**: blocked with a message; the database `RESTRICT` also holds if the model check is bypassed.

Each line is pinned by a test in the task that owns the code (Tasks 3, 4, 5, 7, 8).

---

## File Structure

Rails generator output, plus these app files:

- Create: `app/models/project.rb`, `app/models/sprint.rb`, `app/models/task.rb`
- Create: `app/models/current.rb` (generator provides this; reuse)
- Create: `app/controllers/projects_controller.rb`, `app/controllers/sprints_controller.rb`, `app/controllers/tasks_controller.rb`
- Create: `app/views/projects/*`, `app/views/sprints/*`, `app/views/tasks/*`
- Create: `app/javascript/controllers/sortable_controller.js`
- Modify: `config/importmap.rb` (pin `sortablejs`)
- Modify: `config/routes.rb`
- Create: `db/migrate/*_create_projects.rb`, `*_create_sprints.rb`, `*_create_tasks.rb`
- Create: `test/models/*_test.rb`, `test/controllers/*_test.rb`, `test/system/drag_test.rb`
- Delete (Task 1): Next.js files at repo root (`src/`, `e2e/`, `supabase/`, `package.json`, `package-lock.json`, `next.config.ts`, `next-env.d.ts`, `tsconfig*.json`, `vitest.config.ts`, `playwright.config.ts`, `eslint.config.mjs`, `node_modules/`, `public/`, `test-results/`, `AGENTS.md`). Keep `README.md` and `docs/`.

---

### Task 1: Scaffold Rails app and remove Next.js

**Files:**
- Delete: Next.js files listed in File Structure (owner-approved replacement on `v2`)
- Create: Rails app at repo root (`rails new .`, keep the default Minitest test framework)

**Interfaces:**
- Consumes: none
- Produces: runnable Rails app with Hotwire, importmap, Propshaft, Postgres database config.

- [ ] **Step 1: Confirm toolchain**

Run: `ruby -v && rails -v && pg_isready`
Expected: Ruby 3.3+, Rails 8.x, `accepting connections`. If Ruby is 2.6, install a newer one (for example `mise install ruby@3.3`) and use it for this repo. If Postgres is missing, install it (`brew install postgresql@16`, `brew services start postgresql@16`).

- [ ] **Step 2: Remove Next.js files**

Run the Delete list from File Structure, after confirming `git status` is clean. Keep `README.md` and `docs/`.
Expected: `ls` shows only `README.md`, `docs/`, and `.git`.

- [ ] **Step 3: Generate the app in place**

Run: `rails new . --database=postgresql --css=plain --force`
Expected: Rails files created, no error. Default Rails 8 gems: turbo-rails, stimulus-rails, importmap-rails, propshaft.

- [ ] **Step 4: Create and migrate databases**

Run: `bin/rails db:create db:migrate`
Expected: development and test databases created, no migrations pending.

- [ ] **Step 5: Verify the default app boots**

Run: `bin/rails test && bin/rails server -d && curl -s -o /dev/null -w "%{http_code}" localhost:3000 && bin/rails server stop`
Expected: `bin/rails test` passes (0 failures); curl prints `200`.

- [ ] **Step 6: Checkpoint: commit (owner approval required)**

Ask the owner: "Commit the Rails scaffold and removal of Next.js on `v2`?" Wait for yes. Then:

```bash
git add -A
git commit -m "chore: replace Next.js app with Rails 8 scaffold"
```

---

### Task 2: Email and password sign-in

**Files:**
- Create: generator output (`app/models/user.rb`, `app/models/session.rb`, `app/models/current.rb`, `app/controllers/sessions_controller.rb`, `app/controllers/registrations_controller.rb` if generated, `app/controllers/concerns/authentication.rb`, `app/views/sessions/new.html.erb`, `test/...`)
- Modify: `config/routes.rb`, `app/controllers/application_controller.rb` (include `Authentication` concern, the generator adds this)

**Interfaces:**
- Consumes: Task 1 app.
- Produces: `User` (`email_address`, `password_digest`); `Current.user`; `require_authentication` before_action (generator default); `User#sessions`.

- [ ] **Step 1: Generate authentication**

Run: `bin/rails generate authentication`
Expected: `User`, `Session`, `Current`, `Authentication` concern, sessions controller, sign-in view, password reset mailer/views, migrations created.

- [ ] **Step 2: Migrate**

Run: `bin/rails db:migrate`
Expected: `users` and `sessions` tables created.

- [ ] **Step 3: Add sign-up**

The generator omits sign-up. Add `RegistrationsController#create` with `User.new(email_address:, password:, password_confirmation:)`, route `resource :registration, only: [:new, :create]`, and a sign-up view with the same form style as sign-in. On success, start a session and redirect to `root_path`.

- [ ] **Step 4: Test sign-in and scoping gate**

Write `test/controllers/sessions_controller_test.rb` with: valid credentials redirect to `root_url`; wrong password shows an error; a request to `/` with no session redirects to sign-in.
Run: `bin/rails test test/controllers/sessions_controller_test.rb`
Expected: all pass.

- [ ] **Step 5: Checkpoint: commit (owner approval required)**

Ask the owner, wait for yes, then `git add -A && git commit -m "feat: email and password sign-in"`.

---

### Task 3: Projects with user scoping

**Files:**
- Create: `db/migrate/*_create_projects.rb`, `app/models/project.rb`, `app/controllers/projects_controller.rb`, `app/views/projects/index.html.erb`, `app/views/projects/_project.html.erb`, `app/views/projects/show.html.erb`
- Modify: `config/routes.rb` (`root "projects#index"`, `resources :projects, only: [:index, :show, :create, :update, :destroy]`), `app/models/user.rb` (`has_many :projects, dependent: :restrict_with_error`)
- Test: `test/models/project_test.rb`, `test/controllers/projects_controller_test.rb`

**Interfaces:**
- Consumes: `Current.user` (Task 2).
- Produces: `Project` (`user_id` not null, FK; `name` not null, presence validated, trimmed, max 200); `Current.user.projects` used for all lookups.

- [ ] **Step 1: Write failing tests**

Model: presence and 200-char max on `name`; `user_id` required.
Controller: `GET /projects/:id` of another user's project returns 404; `POST /projects` with blank name re-renders with error; `DELETE` a project of another user returns 404.
Run: `bin/rails test test/models/project_test.rb test/controllers/projects_controller_test.rb`
Expected: FAIL (no model/controller yet).

- [ ] **Step 2: Migration**

`create_table :projects` with `user_id` (references users, null false, foreign_key, `on_delete: :restrict`), `name` (string, null false). Run `bin/rails db:migrate`.

- [ ] **Step 3: Model and controller**

`Project` with `belongs_to :user` and validations. Controller loads via `Current.user.projects.find(params[:id])`; index lists `Current.user.projects`; create/update/destroy use the same scoped lookups. Turbo: create and update respond with Turbo Stream for the list.

- [ ] **Step 4: Run tests**

Run: `bin/rails test test/models/project_test.rb test/controllers/projects_controller_test.rb`
Expected: PASS.

- [ ] **Step 5: Checkpoint: commit (owner approval required)**

---

### Task 4: Sprints with overlap rule

**Files:**
- Create: `db/migrate/*_create_sprints.rb`, `app/models/sprint.rb`
- Modify: `app/models/project.rb` (`has_many :sprints, dependent: :restrict_with_error`)
- Test: `test/models/sprint_test.rb`

**Interfaces:**
- Consumes: `Project` (Task 3).
- Produces: `Sprint` (`user_id`, `project_id`, `name`, `start_date`, `end_date`); `Sprint#overlaps?`; database constraint `sprints_no_overlap`.

- [ ] **Step 1: Write failing tests**

- `end_date < start_date` is invalid.
- Single-day sprint (`start == end`) is valid.
- Sprint ending on the next sprint's start date in the same project is invalid (inclusive ranges).
- Overlapping sprint in a different project is valid.
- Bypassing the model (`save(validate: false)`) with an overlapping range raises `ActiveRecord::StatementInvalid`.

Run: `bin/rails test test/models/sprint_test.rb`
Expected: FAIL.

- [ ] **Step 2: Migration with constraint**

```ruby
enable_extension "btree_gist"
create_table :sprints do |t|
  t.references :user, null: false, foreign_key: { on_delete: :restrict }
  t.references :project, null: false, foreign_key: { on_delete: :restrict }
  t.string :name, null: false
  t.date :start_date, null: false
  t.date :end_date, null: false
  t.timestamps
end
add_check_constraint :sprints, "end_date >= start_date", name: "sprints_dates_order"
execute <<~SQL
  ALTER TABLE sprints ADD CONSTRAINT sprints_no_overlap
  EXCLUDE USING gist (project_id WITH =, daterange(start_date, end_date, '[]') WITH &&);
SQL
```

Run: `bin/rails db:migrate`.

- [ ] **Step 3: Model**

`Sprint` with `belongs_to :user`, `belongs_to :project`, `has_many :tasks, dependent: :restrict_with_error`. Validate presence of name and dates, `end_date >= start_date`, and a model-level overlap check within the same project (so the user sees a message instead of a database error). Keep the database constraint as the final guard.

- [ ] **Step 4: Run tests**

Run: `bin/rails test test/models/sprint_test.rb`
Expected: PASS.

- [ ] **Step 5: Checkpoint: commit (owner approval required)**

---

### Task 5: Tasks and delete restrictions

**Files:**
- Create: `db/migrate/*_create_tasks.rb`, `app/models/task.rb`
- Test: `test/models/task_test.rb`

**Interfaces:**
- Consumes: `Sprint` (Task 4).
- Produces: `Task` (`user_id`, `sprint_id`, `title`, `description`, `status` enum-like string with values `todo`, `in_progress`, `done`, `cancelled`, default `todo`, `due_date`, `priority`, `story_points` numeric(4,1) default 0, `assignees` and `tags` text arrays default `[]`).

- [ ] **Step 1: Write failing tests**

- Title required, max 500.
- Status must be one of the four values.
- `story_points` must be 0 to 999.9; negative rejected.
- Destroying a sprint with tasks is blocked (`restrict_with_error`) and the DB FK also rejects it.
- Destroying a project with sprints is blocked.
- Destroying an empty sprint or project succeeds.

Run: `bin/rails test test/models/task_test.rb`
Expected: FAIL.

- [ ] **Step 2: Migration**

`create_table :tasks` with the columns above. `user_id` and `sprint_id` references with `foreign_key: { on_delete: :restrict }`. `status` string default `"todo"`, null false. `story_points` decimal precision 4, scale 1, default 0, null false. `assignees` and `tags` as `string, array: true, default: []`.

- [ ] **Step 3: Model**

`Task` with validations listed in Step 1. Status validated with `inclusion`. `belongs_to :user`, `belongs_to :sprint`.

- [ ] **Step 4: Run tests**

Run: `bin/rails test test/models/task_test.rb test/models/sprint_test.rb test/models/project_test.rb`
Expected: PASS.

- [ ] **Step 5: Checkpoint: commit (owner approval required)**

---

### Task 6: Live sync for projects, sprints, tasks

**Files:**
- Modify: `app/models/project.rb`, `app/models/sprint.rb`, `app/models/task.rb` (`broadcasts_to`)
- Modify: `app/views/projects/index.html.erb` (`turbo_stream_from "user_#{Current.user.id}_projects"`), `app/views/projects/show.html.erb` (`turbo_stream_from "project_#{@project.id}"`)
- Test: `test/models/broadcast_test.rb`

**Interfaces:**
- Consumes: Tasks 3 to 5.
- Produces: stream names `user_<id>_projects` (project create, update, destroy) and `project_<id>` (sprint and task create, update, destroy, move). Partials `projects/_project`, `sprints/_sprint`, `tasks/_task` used both by views and broadcasts.

- [ ] **Step 1: Write failing test**

Use `assert_turbo_stream_broadcasts` on: project create (user stream), sprint create and destroy (project stream), task create and update (project stream).

Run: `bin/rails test test/models/broadcast_test.rb`
Expected: FAIL.

- [ ] **Step 2: Add broadcasts**

`broadcasts_to ->(project) { "user_#{project.user_id}_projects" }` on `Project`. `broadcasts_to ->(sprint) { "project_#{sprint.project_id}" }` on `Sprint`. `broadcasts_to ->(task) { "project_#{task.sprint.project_id}" }` on `Task`. Use `inserts_by`/`replaces`/`removes` defaults.

- [ ] **Step 3: Run tests**

Run: `bin/rails test test/models/broadcast_test.rb`
Expected: PASS.

- [ ] **Step 4: Checkpoint: commit (owner approval required)**

---

### Task 7: Sprint and task forms and controllers

**Files:**
- Create: `app/controllers/sprints_controller.rb`, `app/controllers/tasks_controller.rb`, `app/views/sprints/_form.html.erb`, `app/views/tasks/_form.html.erb`, `app/views/sprints/_sprint.html.erb`, `app/views/tasks/_task.html.erb`
- Modify: `config/routes.rb` (`resources :projects do resources :sprints, only: [:create, :update, :destroy] end`; `resources :sprints, only: [] do resources :tasks, only: [:create] end`; `resources :tasks, only: [:update, :destroy]`), `app/views/projects/show.html.erb` (render sprints and tasks)
- Test: `test/controllers/sprints_controller_test.rb`, `test/controllers/tasks_controller_test.rb`

**Interfaces:**
- Consumes: Tasks 3 to 6.
- Produces: `POST /projects/:project_id/sprints`, `PATCH/DELETE /sprints/:id` (sprint lookup via `Current.user.sprints`), `POST /sprints/:sprint_id/tasks`, `PATCH/DELETE /tasks/:id` (via `Current.user.tasks`).

- [ ] **Step 1: Write failing tests**

- Sprint create with overlapping dates re-renders with the overlap error (422 status).
- Sprint create with empty date string re-renders with error (no 500).
- Task update of another user's task returns 404.
- Sprint delete with tasks is blocked with an alert message.
- Task create with `title` blank re-renders with error.

Run: `bin/rails test test/controllers/sprints_controller_test.rb test/controllers/tasks_controller_test.rb`
Expected: FAIL.

- [ ] **Step 2: Implement controllers and views**

Scoped lookups through `Current.user`. Create/update respond with Turbo Stream or redirect; failures render with `status: :unprocessable_entity`. Destroy failures set `flash[:alert]` from model errors. Forms use `form_with` and the field set from the spec's data model.

- [ ] **Step 3: Run tests**

Run: `bin/rails test test/controllers`
Expected: PASS.

- [ ] **Step 4: Checkpoint: commit (owner approval required)**

---

### Task 8: Drag a task between sprints

**Files:**
- Modify: `config/importmap.rb` (`pin "sortablejs", to: "https://cdn.jsdelivr.net/npm/sortablejs@1.15.6/modular/sortable.esm.js"`), `app/views/projects/show.html.erb` (`data-controller="sortable"` on each sprint's task list, `data-sortable-group-value`, `data-sortable-url-value` on each task `li`)
- Create: `app/javascript/controllers/sortable_controller.js`
- Modify: `app/controllers/tasks_controller.rb` (add `move` action), `config/routes.rb` (`resources :tasks, only: [:update, :destroy] do member { patch :move } end`)
- Test: `test/controllers/tasks_controller_test.rb` (move cases)

**Interfaces:**
- Consumes: Tasks 6, 7.
- Produces: `PATCH /tasks/:id/move` with param `sprint_id`. Returns 200 on success, 404 when the task or target sprint is not the current user's, 422 when target sprint is in a different project.

- [ ] **Step 1: Write failing controller tests**

- Move to a sprint in the same project: 200, `task.reload.sprint_id` updated.
- Move to another user's sprint: 404, task unchanged.
- Move to a sprint in another of the user's projects: 422, task unchanged.

Run: `bin/rails test test/controllers/tasks_controller_test.rb`
Expected: FAIL.

- [ ] **Step 2: Implement move action**

`@task = Current.user.tasks.find(params[:id])`; `target = Current.user.sprints.find(params[:sprint_id])`; if `target.project_id != @task.sprint.project_id` → 422; else `@task.update!(sprint: target)` and `head :ok`.

- [ ] **Step 3: Implement Stimulus controller**

`sortable_controller.js`: on connect, `new Sortable(this.element, { group: "tasks", animation: 150, onAdd: ... })` and `onEnd` with `evt.from === evt.to` treated as no-op. On cross-list drop, `fetch(url, { method: "PATCH", headers: { "X-CSRF-Token": csrfToken, "Content-Type": "application/json" }, body: JSON.stringify({ sprint_id }) })`. On non-OK response, move the element back to `evt.from` at `evt.oldIndex`.

- [ ] **Step 4: Run tests**

Run: `bin/rails test test/controllers/tasks_controller_test.rb`
Expected: PASS.

- [ ] **Step 5: Checkpoint: commit (owner approval required)**

---

### Task 9: System test for drag and live sync

**Files:**
- Create: `test/system/drag_test.rb`

**Interfaces:**
- Consumes: Tasks 2 to 8.
- Produces: one system test that covers the full flow.

- [ ] **Step 1: Write the system test**

Sign in as a fixture user. Create a project, two sprints (non-overlapping dates), and a task in sprint one. Drag the task card to sprint two (`drag_to`). Assert the task appears under sprint two after the drop and that the database `sprint_id` changed. Use the drag helper with Selenium or Cuprite as available in the Rails default setup; if neither is configured, add `cuprite` via `bundle add cuprite --group test` only after owner approval.

Run: `bin/rails test:system test/system/drag_test.rb`
Expected: PASS.

- [ ] **Step 2: Live sync check**

Add a second session window in the same test (second Capybara session) and assert a task created in one session appears in the other without reload.
Run: `bin/rails test:system test/system/drag_test.rb`
Expected: PASS.

- [ ] **Step 3: Checkpoint: commit (owner approval required)**

---

### Task 10: Full verification

**Files:** none changed unless a check fails.

- [ ] **Step 1: Run all tests**

Run: `bin/rails test && bin/rails test:system`
Expected: 0 failures, 0 errors.

- [ ] **Step 2: Check Review Focus items**

Confirm each Review Focus line has a passing test: single-day sprint, boundary touch, malformed date, cross-user move, delete with children.

- [ ] **Step 3: Lint**

Run: `bin/rubocop` (generated by Rails 8)
Expected: no offenses. If offenses, fix them in the touched files only.

- [ ] **Step 4: Checkpoint: commit (owner approval required)**

Report the three commands and their output to the owner.

import { execSync } from "node:child_process";
import { expect, type Page } from "@playwright/test";

// Keys come from the running local stack at test time; nothing secret is stored in the repo.
function localSupabase() {
  const env = Object.fromEntries(
    execSync("supabase status -o env", { encoding: "utf8" })
      .split("\n")
      .map((line) => line.match(/^(\w+)="?(.*?)"?$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map((m) => [m[1], m[2]]),
  );
  return { url: env.API_URL as string, key: env.SECRET_KEY as string };
}

async function admin(path: string, init: RequestInit = {}) {
  const { url, key } = localSupabase();
  const res = await fetch(`${url}${path}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...init.headers },
  });
  if (!res.ok) throw new Error(`${init.method ?? "GET"} ${path}: ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

export type TestUser = { id: string; email: string; password: string };

export async function createTestUser(prefix: string): Promise<TestUser> {
  const email = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.local`;
  const password = "e2e-password-1";
  const user = await admin("/auth/v1/admin/users", {
    method: "POST",
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  return { id: user.id, email, password };
}

// owner_id has no cascade, so remove the user's rows first.
export async function deleteTestUser(user: TestUser) {
  const owner = `owner_id=eq.${user.id}`;
  for (const table of ["tasks", "sprints", "projects"]) {
    await admin(`/rest/v1/${table}?${owner}`, { method: "DELETE" });
  }
  await admin(`/auth/v1/admin/users/${user.id}`, { method: "DELETE" });
}

export const sidebar = (page: Page) => page.getByRole("navigation", { name: "Sidebar" });

export async function signIn(page: Page, user: TestUser) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  // Desktop shows the sidebar; below `md` only its "Open menu" button.
  await expect(sidebar(page).or(page.getByRole("button", { name: "Open menu" })).filter({ visible: true })).toHaveCount(1);
}

export async function createProject(page: Page, name: string) {
  await sidebar(page).getByRole("button", { name: "New project" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill(name);
  await dialog.getByRole("button", { name: "Create project" }).click();
  await expect(dialog).toBeHidden();
  await sidebar(page).getByRole("link", { name, exact: true }).click();
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
}

// Adds the sprint to the project whose page (or sprint page) is open, as createProject leaves it.
export async function createSprint(page: Page, name: string, start: string, end: string) {
  const openProject = sidebar(page).getByRole("listitem").filter({ has: page.locator("[aria-current=page]") }).first();
  await openProject.getByRole("button", { name: "New sprint" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Sprint name").fill(name);
  await dialog.getByLabel("Start date").fill(start);
  await dialog.getByLabel("End date (inclusive)").fill(end);
  await dialog.getByRole("button", { name: "Create sprint" }).click();
  await expect(dialog).toBeHidden();
  await expect(sidebar(page).getByRole("link", { name })).toBeVisible();
}

// Test-only shortcut for fields the list cannot edit inline (due date etc.); writes with the service key.
export async function setTaskFields(user: TestUser, title: string, fields: Record<string, unknown>) {
  await admin(`/rest/v1/tasks?owner_id=eq.${user.id}&title=eq.${encodeURIComponent(title)}`, {
    method: "PATCH",
    body: JSON.stringify(fields),
  });
}

export const deleteTaskByTitle = (user: TestUser, title: string) =>
  admin(`/rest/v1/tasks?owner_id=eq.${user.id}&title=eq.${encodeURIComponent(title)}`, { method: "DELETE" });

export const group = (page: Page, label: string) => page.getByRole("region", { name: label, exact: true });

export const row = (page: Page, title: string) => page.getByRole("main").getByRole("link", { name: title });

// Adds a task through the inline row of the group (default "To do") on the open sprint page.
export async function addTask(page: Page, title: string, label = "To do") {
  const g = group(page, label);
  await g.getByRole("button", { name: "Add task" }).click();
  const input = g.getByRole("textbox", { name: "Task title" });
  await input.fill(title);
  await input.press("Enter");
  await expect(g.getByRole("link", { name: title })).toBeVisible({ timeout: 5000 });
  await input.press("Escape");
}

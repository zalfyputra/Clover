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

// owner_id has no cascade, so remove the user's rows first; successors before the tasks they reference.
export async function deleteTestUser(user: TestUser) {
  const owner = `owner_id=eq.${user.id}`;
  await admin(`/rest/v1/tasks?${owner}&carried_from_task_id=not.is.null`, { method: "DELETE" });
  for (const table of ["tasks", "sprints", "projects"]) {
    await admin(`/rest/v1/${table}?${owner}`, { method: "DELETE" });
  }
  await admin(`/auth/v1/admin/users/${user.id}`, { method: "DELETE" });
}

export async function signIn(page: Page, user: TestUser) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
}

export async function createProject(page: Page, name: string) {
  await page.getByLabel("New project").fill(name);
  await page.getByRole("button", { name: "Create project" }).click();
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
}

export async function createSprint(page: Page, name: string, start: string, end: string) {
  await page.getByLabel("Sprint name").fill(name);
  await page.getByLabel("Start date").fill(start);
  await page.getByLabel("End date (inclusive)").fill(end);
  await page.getByRole("button", { name: "Create sprint" }).click();
  await expect(board(page, name)).toBeVisible();
}

export const board = (page: Page, sprintName: string) =>
  page.getByRole("region", { name: sprintName, exact: true });

export const card = (page: Page, sprintName: string, title: string) =>
  board(page, sprintName).getByRole("article").filter({ hasText: title });

export async function addTask(page: Page, sprintName: string, title: string) {
  const b = board(page, sprintName);
  await b.getByText("Add task", { exact: true }).first().click();
  await b.getByLabel("Title").fill(title);
  await b.getByRole("button", { name: "Add task" }).click();
  await expect(card(page, sprintName, title)).toBeVisible();
  await b.getByText("Add task", { exact: true }).first().click(); // close the form again
}

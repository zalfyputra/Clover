import { expect, test } from "@playwright/test";
import {
  addTask,
  createProject,
  createSprint,
  createTestUser,
  deleteTestUser,
  group,
  row,
  setTaskFields,
  sidebar,
  signIn,
  type TestUser,
} from "./helpers";

let user: TestUser;
test.beforeEach(async () => {
  user = await createTestUser("sprint-flow");
});
test.afterEach(async () => {
  await deleteTestUser(user);
});

test("add task appears without reload", async ({ page }) => {
  await signIn(page, user);
  await createProject(page, "List project");
  await createSprint(page, "Sprint 1", "2026-12-01", "2026-12-14");
  await sidebar(page).getByRole("link", { name: "Sprint 1" }).click();

  const todo = group(page, "To do");
  await todo.getByRole("button", { name: "Add task" }).click();
  await todo.getByRole("textbox", { name: "Task title" }).fill("Download button");
  await todo.getByRole("textbox", { name: "Task title" }).press("Enter");

  await expect(todo.getByRole("link", { name: "Download button" })).toBeVisible({ timeout: 5000 });
  await expect(todo.getByRole("button", { name: "To do 1", exact: true })).toBeVisible();
  await expect(page.getByRole("main").getByText("0 pts", { exact: true })).toBeVisible();
  await expect(row(page, "Download button")).toHaveAttribute("href", /^\/tasks\/[0-9a-f-]{36}$/);
});

test("sort by due date", async ({ page }) => {
  await signIn(page, user);
  await createProject(page, "Sort project");
  await createSprint(page, "Sprint 1", "2026-12-01", "2026-12-14");
  await sidebar(page).getByRole("link", { name: "Sprint 1" }).click();
  await addTask(page, "Later");
  await addTask(page, "Sooner");
  await setTaskFields(user, "Later", { due_date: "2026-12-12" });
  await setTaskFields(user, "Sooner", { due_date: "2026-12-03" });
  await expect(row(page, "Sooner")).toContainText("Dec 3", { timeout: 5000 });

  await page.getByRole("button", { name: /^Sort/ }).click();
  await page.getByRole("menuitemradio", { name: "Due date" }).click();

  await expect(page).toHaveURL(/sort=due/);
  await expect(group(page, "To do").getByRole("link")).toHaveText([/Sooner/, /Later/]);
});

test("project redirect", async ({ page }) => {
  await signIn(page, user);
  await createProject(page, "Empty project");
  const main = page.getByRole("main");
  await expect(main.getByText("No sprints yet")).toBeVisible();
  await expect(main.getByRole("button", { name: "New sprint" })).toBeVisible();

  await createProject(page, "Old project");
  const projectUrl = new URL(page.url()).pathname;
  await createSprint(page, "January", "2026-01-01", "2026-01-14");
  const sprintHref = await sidebar(page).getByRole("link", { name: "January" }).getAttribute("href");
  expect(sprintHref).toMatch(new RegExp(`^${projectUrl}/sprints/[0-9a-f-]{36}$`));

  await page.goto(projectUrl);
  await expect(page).toHaveURL(new RegExp(`${sprintHref}$`));
  await expect(group(page, "To do")).toBeVisible();
});

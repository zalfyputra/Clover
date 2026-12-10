import { expect, test } from "@playwright/test";
import {
  addTask,
  createProject,
  createSprint,
  createTestUser,
  deleteTaskByTitle,
  deleteTestUser,
  row,
  setTaskFields,
  sidebar,
  signIn,
  type TestUser,
} from "./helpers";

let user: TestUser;
test.beforeEach(async () => {
  user = await createTestUser("sync");
});
test.afterEach(async () => {
  await deleteTestUser(user);
});

test("a second browser sees title changes and deletes without reload", async ({ browser, page }) => {
  await signIn(page, user);
  await createProject(page, "Sync project");
  await createSprint(page, "Sprint 1", "2026-12-01", "2026-12-14");
  await sidebar(page).getByRole("link", { name: "Sprint 1" }).click();
  await addTask(page, "Old title");

  const other = await browser.newContext();
  try {
    const watcher = await other.newPage();
    await signIn(watcher, user);
    await watcher.goto(page.url());
    await expect(row(watcher, "Old title")).toBeVisible();

    // The list has no edit or delete UI until the task detail lands (Task 5), so write with the service key.
    await setTaskFields(user, "Old title", { title: "New title" });
    await expect(row(watcher, "New title")).toBeVisible({ timeout: 5000 });
    await expect(row(watcher, "Old title")).toHaveCount(0);

    await deleteTaskByTitle(user, "New title");
    await expect(row(watcher, "New title")).toHaveCount(0, { timeout: 5000 });
  } finally {
    await other.close();
  }
});

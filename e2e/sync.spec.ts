import { expect, test } from "@playwright/test";
import {
  addTask,
  board,
  card,
  createProject,
  createSprint,
  createTestUser,
  deleteTestUser,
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
  await addTask(page, "Sprint 1", "Old title");

  const other = await browser.newContext();
  try {
    const watcher = await other.newPage();
    await signIn(watcher, user);
    await watcher.goto(page.url());
    await expect(card(watcher, "Sprint 1", "Old title")).toBeVisible();

    // UPDATE: edit the title in the first browser.
    await card(page, "Sprint 1", "Old title").getByRole("button", { name: "Edit" }).click();
    const form = board(page, "Sprint 1").getByRole("article");
    await form.getByRole("textbox", { name: "Title" }).fill("New title");
    await form.getByRole("button", { name: "Save task" }).click();
    await expect(card(watcher, "Sprint 1", "New title")).toBeVisible({ timeout: 5000 });
    await expect(card(watcher, "Sprint 1", "Old title")).toHaveCount(0);

    // DELETE: remove the task in the first browser.
    page.once("dialog", (d) => d.accept());
    await card(page, "Sprint 1", "New title").getByRole("button", { name: "Delete" }).click();
    await expect(card(watcher, "Sprint 1", "New title")).toHaveCount(0, { timeout: 5000 });
  } finally {
    await other.close();
  }
});

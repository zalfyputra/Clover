import { expect, test } from "@playwright/test";
import { createProject, createTestUser, deleteTestUser, sidebar, signIn, type TestUser } from "./helpers";

let user: TestUser;

test.beforeEach(async () => {
  user = await createTestUser("shell");
});

test.afterEach(async () => {
  await deleteTestUser(user);
});

test("creates a project and a sprint from the sidebar", async ({ page }) => {
  await signIn(page, user);

  await sidebar(page).getByRole("button", { name: "New project" }).click();
  const projectDialog = page.getByRole("dialog");
  await projectDialog.getByLabel("Name").fill("Shell project");
  await projectDialog.getByRole("button", { name: "Create project" }).click();
  await expect(projectDialog).toBeHidden();
  await expect(sidebar(page).getByRole("link", { name: "Shell project" })).toBeVisible();

  await sidebar(page).getByRole("button", { name: "New sprint" }).click();
  const sprintDialog = page.getByRole("dialog");
  await sprintDialog.getByLabel("Sprint name").fill("Sprint 1");
  await sprintDialog.getByLabel("Start date").fill("2026-12-01");
  await sprintDialog.getByLabel("End date (inclusive)").fill("2026-12-14");
  await sprintDialog.getByRole("button", { name: "Create sprint" }).click();
  await expect(sprintDialog).toBeHidden();
  const sprintLink = sidebar(page).getByRole("link", { name: "Sprint 1" });
  await expect(sprintLink).toBeVisible();
  await expect(sprintLink).toContainText("0");
});

test("sprint dialog shows a validation error and stays open", async ({ page }) => {
  await signIn(page, user);
  await createProject(page, "Shell project");

  await sidebar(page).getByRole("button", { name: "New sprint" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Sprint name").fill("Backwards");
  await dialog.getByLabel("Start date").fill("2026-12-14");
  await dialog.getByLabel("End date (inclusive)").fill("2026-12-01");
  await dialog.getByRole("button", { name: "Create sprint" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("End date must be on or after start date");
  await expect(dialog).toBeVisible();
});

test("mobile menu reveals the sidebar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page, user);
  await expect(sidebar(page)).toBeHidden();
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(sidebar(page)).toBeVisible();
  await expect(sidebar(page).getByRole("link", { name: "Current" })).toBeVisible();
});

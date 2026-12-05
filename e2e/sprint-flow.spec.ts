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
  user = await createTestUser("sprint-flow");
});
test.afterEach(async () => {
  await deleteTestUser(user);
});

test("carry over moves unfinished work into the next sprint and keeps the chain", async ({ page }) => {
  await signIn(page, user);
  await createProject(page, "Flow project");
  await createSprint(page, "Sprint 1", "2026-12-01", "2026-12-14");
  await createSprint(page, "Sprint 2", "2026-12-15", "2026-12-29");
  await addTask(page, "Sprint 1", "Download button");

  await board(page, "Sprint 1").getByRole("button", { name: "Carry over unfinished" }).click();

  const successor = card(page, "Sprint 2", "Download button");
  await expect(successor).toBeVisible();
  await expect(successor).toContainText("Origin: Sprint 1");
  await expect(successor).toContainText("0.5 pts");
  await expect(card(page, "Sprint 1", "Download button")).toContainText("Done");
  await expect(board(page, "Sprint 1").getByRole("button", { name: "Carry over unfinished" })).toBeDisabled();
});

test("dragging a task onto another sprint moves it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1600 }); // both boards on screen for the pointer drag
  await signIn(page, user);
  await createProject(page, "Drag project");
  await createSprint(page, "Sprint 1", "2026-12-01", "2026-12-14");
  await createSprint(page, "Sprint 2", "2026-12-15", "2026-12-29");
  await addTask(page, "Sprint 1", "Drag me");

  const handle = card(page, "Sprint 1", "Drag me").getByRole("button", { name: "Drag Drag me" });
  const target = await board(page, "Sprint 2").boundingBox();
  await handle.hover();
  await page.mouse.down();
  await page.mouse.move(target!.x + target!.width / 2, target!.y + 40, { steps: 10 });
  await page.mouse.up();

  await expect(card(page, "Sprint 2", "Drag me")).toBeVisible();
  await expect(card(page, "Sprint 1", "Drag me")).toHaveCount(0);
  await expect(card(page, "Sprint 2", "Drag me")).toContainText("Origin: Sprint 1");
});

test("dropping a task onto another project's sprint is rejected inline", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1600 });
  // Sprints around today, so both show on /current side by side.
  const day = (offset: number) => new Date(Date.now() + offset * 86400000).toLocaleDateString("en-CA");
  await signIn(page, user);
  await createProject(page, "Alpha");
  await createSprint(page, "Alpha sprint", day(-3), day(3));
  await page.goto("/");
  await createProject(page, "Beta");
  await createSprint(page, "Beta sprint", day(-3), day(3));
  await page.goto("/current");

  // On /current each board is labelled by its sprint name and headed by its project name.
  await addTask(page, "Alpha sprint", "Stay here");
  const handle = card(page, "Alpha sprint", "Stay here").getByRole("button", { name: "Drag Stay here" });
  const target = await board(page, "Beta sprint").boundingBox();
  await handle.hover();
  await page.mouse.down();
  await page.mouse.move(target!.x + target!.width / 2, target!.y + 40, { steps: 10 });
  await page.mouse.up();

  await expect(page.getByRole("alert").filter({ hasText: "Tasks can only" })).toHaveText("Tasks can only move to a sprint in the same project.");
  await expect(card(page, "Alpha sprint", "Stay here")).toBeVisible();
  await expect(card(page, "Beta sprint", "Stay here")).toHaveCount(0);
});

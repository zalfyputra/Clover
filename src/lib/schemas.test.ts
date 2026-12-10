import { describe, expect, it } from "vitest";
import { projectInput, sprintInput, taskFields, taskInput } from "./schemas";

describe("sprintInput", () => {
  it("rejects end_date before start_date", () => {
    expect(
      sprintInput.safeParse({ name: "S1", start_date: "2026-12-14", end_date: "2026-12-01" }).success,
    ).toBe(false);
  });

  it("rejects end_date before start_date via the refine, with an end_date issue", () => {
    const result = sprintInput.safeParse({
      project_id: "00000000-0000-4000-8000-000000000000",
      name: "S1",
      start_date: "2026-12-14",
      end_date: "2026-12-01",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.path.join("."))).toEqual(["end_date"]);
  });

  it("accepts a same-day sprint", () => {
    expect(
      sprintInput.safeParse({
        project_id: "00000000-0000-4000-8000-000000000000",
        name: "S1",
        start_date: "2026-12-01",
        end_date: "2026-12-01",
      }).success,
    ).toBe(true);
  });

  it("rejects non YYYY-MM-DD dates", () => {
    expect(
      sprintInput.safeParse({
        project_id: "00000000-0000-4000-8000-000000000000",
        name: "S1",
        start_date: "12/01/2026",
        end_date: "2026-12-14",
      }).success,
    ).toBe(false);
  });
});

describe("projectInput", () => {
  it("rejects a blank name", () => {
    expect(projectInput.safeParse({ name: "   " }).success).toBe(false);
  });
});

describe("taskInput", () => {
  const sprint_id = "00000000-0000-4000-8000-000000000000";

  it("defaults story_points to 0 and drops server-only fields", () => {
    const result = taskInput.safeParse({
      sprint_id,
      title: "T1",
      owner_id: "evil",
    });
    expect(result.success).toBe(true);
    expect(result.data?.story_points).toBe(0);
    expect(result.data).not.toHaveProperty("owner_id");
  });

  it("rejects a blank title and an unknown status", () => {
    expect(taskInput.safeParse({ sprint_id, title: " " }).success).toBe(false);
    expect(taskInput.safeParse({ sprint_id, title: "T", status: "open" }).success).toBe(false);
  });

  it("accepts only the four lowercase priority levels", () => {
    expect(taskFields.safeParse({ title: "x", priority: "high" }).success).toBe(true);
    expect(taskFields.safeParse({ title: "x", priority: "High" }).success).toBe(false);
    expect(taskFields.safeParse({ title: "x", priority: "p1" }).success).toBe(false);
  });

  it("taskFields does not carry sprint_id", () => {
    expect(taskFields.parse({ title: "T", sprint_id })).not.toHaveProperty("sprint_id");
  });
});

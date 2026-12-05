import { describe, expect, it } from "vitest";
import { projectInput, sprintInput } from "./schemas";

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

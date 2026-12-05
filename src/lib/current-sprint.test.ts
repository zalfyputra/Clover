import { describe, expect, it } from "vitest";
import { findCurrentSprint } from "@/lib/current-sprint";

describe("findCurrentSprint", () => {
  const a = { id: "a", start_date: "2026-12-01", end_date: "2026-12-14" };
  const b = { id: "b", start_date: "2026-12-15", end_date: "2026-12-29" };
  const list = [a, b];

  it("includes the end date", () => {
    expect(findCurrentSprint(list, "2026-12-14")).toBe(a);
  });

  it("includes the start date", () => {
    expect(findCurrentSprint(list, "2026-12-15")).toBe(b);
  });

  it("returns null when no sprint covers today", () => {
    expect(findCurrentSprint(list, "2026-12-30")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import type { Task } from "./task";
import { groupTasks, nextStatus, parseSort, sortTasks, sumPoints } from "./task-list";

let n = 0;
function task(over: Partial<Task>): Task {
  n++;
  return {
    id: `t${n}`,
    sprint_id: "s1",
    title: `task ${n}`,
    description: null,
    status: "todo",
    due_date: null,
    assignees: [],
    priority: null,
    tags: [],
    story_points: 0,
    created_at: "2026-12-01T00:00:00Z",
    ...over,
  };
}
const titles = (ts: Task[]) => ts.map((t) => t.title);

describe("parseSort", () => {
  it("defaults to created/asc", () => {
    expect(parseSort({})).toEqual({ field: "created", dir: "asc" });
  });
  it("falls back on bad values", () => {
    expect(parseSort({ sort: "bogus", dir: "up" })).toEqual({ field: "created", dir: "asc" });
  });
  it("reads valid values", () => {
    expect(parseSort({ sort: "due", dir: "desc" })).toEqual({ field: "due", dir: "desc" });
  });
  it("falls back per param independently", () => {
    expect(parseSort({ sort: "name", dir: "up" })).toEqual({ field: "name", dir: "asc" });
    expect(parseSort({ sort: "bogus", dir: "desc" })).toEqual({ field: "created", dir: "desc" });
  });
  it("takes the first value of array params", () => {
    expect(parseSort({ sort: ["due", "name"] })).toEqual({ field: "due", dir: "asc" });
    expect(parseSort({ sort: ["bogus", "name"], dir: ["desc", "asc"] })).toEqual({
      field: "created",
      dir: "desc",
    });
  });
});

describe("sortTasks", () => {
  it("sorts by due with nulls last in both directions", () => {
    const ts = [
      task({ title: "A", due_date: "2026-12-12" }),
      task({ title: "B", due_date: null }),
      task({ title: "C", due_date: "2026-12-03" }),
    ];
    expect(titles(sortTasks(ts, { field: "due", dir: "asc" }))).toEqual(["C", "A", "B"]);
    expect(titles(sortTasks(ts, { field: "due", dir: "desc" }))).toEqual(["A", "C", "B"]);
    expect(titles(ts)).toEqual(["A", "B", "C"]);
  });
  it("sorts by priority rank, null last", () => {
    const ts = [
      task({ title: "urgent", priority: "urgent" }),
      task({ title: "null", priority: null }),
      task({ title: "low", priority: "low" }),
      task({ title: "high", priority: "high" }),
    ];
    expect(titles(sortTasks(ts, { field: "priority", dir: "asc" }))).toEqual([
      "urgent",
      "high",
      "low",
      "null",
    ]);
    expect(titles(sortTasks(ts, { field: "priority", dir: "desc" }))).toEqual([
      "low",
      "high",
      "urgent",
      "null",
    ]);
  });
  it("ties two null due dates by title, case-insensitive", () => {
    const ts = [task({ title: "beta" }), task({ title: "Alpha" })];
    expect(titles(sortTasks(ts, { field: "due", dir: "asc" }))).toEqual(["Alpha", "beta"]);
    expect(titles(sortTasks(ts, { field: "due", dir: "desc" }))).toEqual(["Alpha", "beta"]);
  });
  it("treats 0 points as empty, last in both directions", () => {
    const ts = [
      task({ title: "zero", story_points: 0 }),
      task({ title: "two", story_points: 2 }),
      task({ title: "five", story_points: 5 }),
    ];
    expect(titles(sortTasks(ts, { field: "points", dir: "asc" }))).toEqual(["two", "five", "zero"]);
    expect(titles(sortTasks(ts, { field: "points", dir: "desc" }))).toEqual(["five", "two", "zero"]);
  });
  it("sorts by name case-insensitively", () => {
    const ts = [task({ title: "beta" }), task({ title: "Alpha" })];
    expect(titles(sortTasks(ts, { field: "name", dir: "asc" }))).toEqual(["Alpha", "beta"]);
  });
  it("breaks equal points by title", () => {
    const ts = [task({ title: "b", story_points: 2 }), task({ title: "A", story_points: 2 })];
    expect(titles(sortTasks(ts, { field: "points", dir: "desc" }))).toEqual(["A", "b"]);
  });
  it("sorts created asc by created_at", () => {
    const ts = [
      task({ title: "late", created_at: "2026-12-05T00:00:00Z" }),
      task({ title: "early", created_at: "2026-12-01T00:00:00Z" }),
    ];
    expect(titles(sortTasks(ts, { field: "created", dir: "asc" }))).toEqual(["early", "late"]);
  });
});

describe("groupTasks", () => {
  it("returns four groups in status order, each sorted", () => {
    const ts = [
      task({ title: "b", status: "todo" }),
      task({ title: "a", status: "todo" }),
      task({ title: "x", status: "done" }),
    ];
    const groups = groupTasks(ts, { field: "name", dir: "asc" });
    expect(groups.map((g) => g.status)).toEqual(["in_progress", "todo", "done", "cancelled"]);
    expect(groups.map((g) => titles(g.tasks))).toEqual([[], ["a", "b"], ["x"], []]);
  });
});

describe("nextStatus", () => {
  it("advances todo to in_progress to done and stops", () => {
    expect(nextStatus("todo")).toBe("in_progress");
    expect(nextStatus("in_progress")).toBe("done");
    expect(nextStatus("done")).toBe("done");
    expect(nextStatus("cancelled")).toBe("cancelled");
  });
});

describe("sumPoints", () => {
  it("shows at most one decimal", () => {
    expect(sumPoints([task({ story_points: 3 }), task({ story_points: 0.5 })])).toBe("3.5");
    expect(sumPoints([task({ story_points: 2 }), task({ story_points: 2 })])).toBe("4");
    expect(sumPoints([])).toBe("0");
  });
});

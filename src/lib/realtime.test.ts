import { describe, expect, it, vi } from "vitest";

// Mock the Supabase client boundary so importing the hook module never opens a socket.
vi.mock("@/lib/supabase/client", () => ({ createBrowserClient: vi.fn() }));

import { mergeTaskChange, replayChanges } from "@/lib/realtime";
import type { Task } from "@/components/TaskForm";

const task = (id: string, title: string, sprint_id = "s1"): Task => ({
  id,
  sprint_id,
  title,
  description: null,
  status: "todo",
  due_date: null,
  assignees: [],
  priority: null,
  tags: [],
  story_points: 1,
  origin_sprint_id: sprint_id,
  carried_from_task_id: null,
});

describe("mergeTaskChange", () => {
  const a = task("a", "A");
  const b = task("b", "B");

  it("replaces the matching task on UPDATE", () => {
    const next = mergeTaskChange([a, b], "s1", { eventType: "UPDATE", new: { ...a, title: "A2" }, old: { id: "a" } });
    expect(next).toEqual([{ ...a, title: "A2" }, b]);
  });

  it("appends on INSERT and ignores a duplicate id", () => {
    const c = task("c", "C");
    expect(mergeTaskChange([a], "s1", { eventType: "INSERT", new: c, old: {} })).toEqual([a, c]);
    expect(mergeTaskChange([a], "s1", { eventType: "INSERT", new: a, old: {} })).toEqual([a]);
  });

  it("removes by id on DELETE", () => {
    expect(mergeTaskChange([a, b], "s1", { eventType: "DELETE", new: {}, old: { id: "a" } })).toEqual([b]);
  });

  it("drops a task moved to another sprint", () => {
    const moved = { ...a, sprint_id: "s2" };
    expect(mergeTaskChange([a, b], "s1", { eventType: "UPDATE", new: moved, old: { id: "a" } })).toEqual([b]);
  });
});

describe("replayChanges", () => {
  const a = task("a", "A");
  const b = task("b", "B");
  const c = task("c", "C");

  it("applies events buffered during the snapshot load, in order, over the snapshot", () => {
    const next = replayChanges([a, b], "s1", [
      { eventType: "UPDATE", new: { ...a, title: "A2" }, old: { id: "a" } },
      { eventType: "INSERT", new: c, old: {} },
      { eventType: "DELETE", new: {}, old: { id: "b" } },
      { eventType: "UPDATE", new: { ...a, title: "A3" }, old: { id: "a" } },
    ]);
    expect(next).toEqual([{ ...a, title: "A3" }, c]);
  });

  it("is idempotent for events the snapshot already reflects", () => {
    // The INSERT and DELETE happened before the snapshot read, so the snapshot already has c and lacks b.
    const next = replayChanges([a, c], "s1", [
      { eventType: "INSERT", new: c, old: {} },
      { eventType: "DELETE", new: {}, old: { id: "b" } },
    ]);
    expect(next).toEqual([a, c]);
  });

  it("returns the snapshot when nothing was buffered", () => {
    expect(replayChanges([a], "s1", [])).toEqual([a]);
  });
});

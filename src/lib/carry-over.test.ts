import { describe, expect, it } from "vitest";
import { successorFields } from "./carry-over";

describe("successorFields", () => {
  it("copies fields, resets status, sets 0.5 points, keeps origin, links to the original", () => {
    const original = {
      id: "t1",
      title: "Download button",
      description: "Add a download button",
      origin_sprint_id: "s2",
      carried_from_task_id: null,
      status: "in_progress" as const,
      story_points: 3,
      assignees: ["me"],
      tags: ["web"],
      priority: "high",
      due_date: "2026-12-29",
    };

    expect(successorFields(original, "s3")).toEqual({
      title: "Download button",
      description: "Add a download button",
      status: "todo",
      story_points: 0.5,
      origin_sprint_id: "s2",
      carried_from_task_id: "t1",
      sprint_id: "s3",
      assignees: ["me"],
      tags: ["web"],
      priority: "high",
      due_date: "2026-12-29",
    });
  });

  it("does not share array references with the original", () => {
    const original = {
      id: "t1",
      title: "x",
      description: null,
      origin_sprint_id: "s1",
      carried_from_task_id: null,
      status: "todo" as const,
      story_points: 0,
      assignees: ["me"],
      tags: [],
      priority: null,
      due_date: null,
    };
    const next = successorFields(original, "s2");
    expect(next.assignees).not.toBe(original.assignees);
    expect(next.tags).not.toBe(original.tags);
  });
});

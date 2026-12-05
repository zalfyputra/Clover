import { describe, expect, it } from "vitest";
import { canDeleteContainer, canDeleteTask } from "./task-rules";

describe("canDeleteTask", () => {
  it("blocks a carried successor", () => {
    expect(canDeleteTask({ carried_from_task_id: "x", hasSuccessor: false })).toBe(false);
  });

  it("blocks a task that has a successor", () => {
    expect(canDeleteTask({ carried_from_task_id: null, hasSuccessor: true })).toBe(false);
  });

  it("allows a task outside any chain", () => {
    expect(canDeleteTask({ carried_from_task_id: null, hasSuccessor: false })).toBe(true);
  });
});

describe("canDeleteContainer", () => {
  it("allows an empty container", () => {
    expect(canDeleteContainer(0)).toBe(true);
  });

  it("blocks a container with children", () => {
    expect(canDeleteContainer(2)).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { canDeleteContainer } from "./task-rules";

describe("canDeleteContainer", () => {
  it("allows an empty container", () => {
    expect(canDeleteContainer(0)).toBe(true);
  });

  it("blocks a container with children", () => {
    expect(canDeleteContainer(2)).toBe(false);
  });
});

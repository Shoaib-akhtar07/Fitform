import { describe, expect, it } from "vitest";
import { calculateJointAngle, distanceBetween } from "./geometry.js";

describe("calculateJointAngle", () => {
  it("calculates a right angle at the middle point", () => {
    expect(calculateJointAngle({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 })).toBe(90);
  });

  it("calculates a straight joint", () => {
    expect(calculateJointAngle({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 })).toBe(180);
  });

  it("returns null for missing or non-finite landmarks", () => {
    expect(calculateJointAngle(null, { x: 0, y: 0 }, { x: 1, y: 1 })).toBeNull();
    expect(calculateJointAngle({ x: NaN, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 1 })).toBeNull();
  });

  it("avoids division by zero for coincident points", () => {
    expect(calculateJointAngle({ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 2 })).toBeNull();
  });

  it("returns a Euclidean distance only for valid points", () => {
    expect(distanceBetween({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
    expect(distanceBetween(null, { x: 3, y: 4 })).toBeNull();
  });
});

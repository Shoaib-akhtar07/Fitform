import { describe, expect, it } from "vitest";
import { cameraErrorMessage } from "./useCameraPose.js";

describe("camera error guidance", () => {
  it("explains how to recover from denied permission", () => {
    expect(cameraErrorMessage({ name: "NotAllowedError" })).toMatch(/allow camera access/i);
  });

  it("explains when a camera is unavailable", () => {
    expect(cameraErrorMessage({ name: "NotFoundError" })).toMatch(/no webcam was found/i);
  });

  it("provides a safe fallback for unexpected camera errors", () => {
    expect(cameraErrorMessage(new Error("internal browser details"))).not.toContain(
      "internal browser details",
    );
  });
});

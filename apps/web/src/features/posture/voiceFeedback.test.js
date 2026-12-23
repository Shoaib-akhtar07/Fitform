import { describe, expect, it } from "vitest";
import { canSpeakFeedback } from "./useVoiceFeedback.js";

describe("voice feedback policy", () => {
  const feedback = {
    code: "SQUAT_DEPTH",
    message: "Move through a fuller range.",
    level: "warning",
  };

  it("does not speak when muted or unsupported", () => {
    expect(canSpeakFeedback(feedback, false, true, { at: 0 }, 10_000)).toBe(false);
    expect(canSpeakFeedback(feedback, true, false, { at: 0 }, 10_000)).toBe(false);
  });

  it("speaks corrections, repeats persistent issues after the cooldown, and skips praise", () => {
    expect(canSpeakFeedback(feedback, true, true, { at: 9_000 }, 10_000)).toBe(false);
    expect(canSpeakFeedback(feedback, true, true, { at: 4_000 }, 10_000)).toBe(true);
    expect(
      canSpeakFeedback(
        { code: "GOOD_FORM", message: "Good form.", level: "good" },
        true,
        true,
        { at: 0 },
        10_000,
      ),
    ).toBe(false);
  });
});

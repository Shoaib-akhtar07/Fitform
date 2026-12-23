import { describe, expect, it } from "vitest";
import { createExerciseDetector } from "./exerciseEngine.js";
import { LANDMARK } from "./landmarks.js";

function makeLandmarks(points) {
  const landmarks = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  for (const [index, point] of Object.entries(points)) {
    landmarks[index] = { ...point, visibility: point.visibility ?? 1 };
  }
  return landmarks;
}

function pointAtJointAngle(vertex, angleDegrees, length = 0.15) {
  const radians = ((180 - angleDegrees) * Math.PI) / 180;
  return {
    x: vertex.x + Math.sin(radians) * length,
    y: vertex.y + Math.cos(radians) * length,
  };
}

function squatPose(angle, visibility = 1) {
  const hip = { x: 0.45, y: 0.42 };
  const knee = { x: 0.45, y: 0.62 };
  const ankle = pointAtJointAngle(knee, angle);
  return makeLandmarks({
    [LANDMARK.LEFT_SHOULDER]: { x: 0.45, y: 0.2, visibility },
    [LANDMARK.LEFT_HIP]: { ...hip, visibility },
    [LANDMARK.LEFT_KNEE]: { ...knee, visibility },
    [LANDMARK.LEFT_ANKLE]: { ...ankle, visibility },
  });
}

function pushUpPose(armAngle, bodyAngle = 175) {
  const shoulder = { x: 0.3, y: 0.3 };
  const elbow = { x: 0.3, y: 0.42 };
  const wrist = pointAtJointAngle(elbow, armAngle, 0.12);
  const hip = { x: 0.3, y: 0.48 };
  const ankle = pointAtJointAngle(hip, bodyAngle, 0.22);
  return makeLandmarks({
    [LANDMARK.LEFT_SHOULDER]: shoulder,
    [LANDMARK.LEFT_ELBOW]: elbow,
    [LANDMARK.LEFT_WRIST]: wrist,
    [LANDMARK.LEFT_HIP]: hip,
    [LANDMARK.LEFT_ANKLE]: ankle,
  });
}

function jumpingJackPose(position) {
  const open = position === "open";
  const points = {
    [LANDMARK.LEFT_SHOULDER]: { x: 0.35, y: 0.3 },
    [LANDMARK.RIGHT_SHOULDER]: { x: 0.65, y: 0.3 },
    [LANDMARK.LEFT_ELBOW]: open ? { x: 0.24, y: 0.2 } : { x: 0.25, y: 0.45 },
    [LANDMARK.RIGHT_ELBOW]: open ? { x: 0.76, y: 0.2 } : { x: 0.75, y: 0.45 },
    [LANDMARK.LEFT_WRIST]: open ? { x: 0.13, y: 0.1 } : { x: 0.25, y: 0.65 },
    [LANDMARK.RIGHT_WRIST]: open ? { x: 0.87, y: 0.1 } : { x: 0.75, y: 0.65 },
    [LANDMARK.LEFT_HIP]: { x: 0.45, y: 0.55 },
    [LANDMARK.RIGHT_HIP]: { x: 0.55, y: 0.55 },
    [LANDMARK.LEFT_ANKLE]: { x: open ? 0.34 : 0.45, y: 0.9 },
    [LANDMARK.RIGHT_ANKLE]: { x: open ? 0.66 : 0.55, y: 0.9 },
  };
  return makeLandmarks(points);
}

describe("exercise rep detectors", () => {
  it("counts a squat only after a standing-to-bottom-to-standing cycle", () => {
    const detector = createExerciseDetector("squats");
    detector.update(squatPose(170));
    detector.update(squatPose(140));
    detector.update(squatPose(90));
    detector.update(squatPose(125));
    expect(detector.update(squatPose(170)).repetitions).toBe(1);
  });

  it("does not count an incomplete squat or duplicate a completed stand", () => {
    const detector = createExerciseDetector("squats");
    detector.update(squatPose(170));
    detector.update(squatPose(140));
    detector.update(squatPose(170));
    detector.update(squatPose(170));
    expect(detector.repetitions).toBe(0);
  });

  it("resets squat movement when required landmarks are unreliable", () => {
    const detector = createExerciseDetector("squats");
    detector.update(squatPose(170));
    detector.update(squatPose(130));
    const result = detector.update(squatPose(90, 0.1));
    expect(result.phase).toBe("POSITIONING");
    expect(result.repetitions).toBe(0);
  });

  it("counts a complete push-up and reports body alignment corrections", () => {
    const detector = createExerciseDetector("push-ups");
    detector.update(pushUpPose(170));
    detector.update(pushUpPose(125));
    detector.update(pushUpPose(85));
    detector.update(pushUpPose(120));
    expect(detector.update(pushUpPose(170)).repetitions).toBe(1);

    const misaligned = createExerciseDetector("push-ups").update(pushUpPose(170, 105));
    expect(misaligned.feedback.code).toBe("PUSH_UP_ALIGNMENT");
  });

  it("does not count an incomplete push-up", () => {
    const detector = createExerciseDetector("push-ups");
    detector.update(pushUpPose(170));
    detector.update(pushUpPose(125));
    detector.update(pushUpPose(170));
    expect(detector.repetitions).toBe(0);
  });

  it("counts a jumping jack after the closed-open-closed cycle", () => {
    const detector = createExerciseDetector("jumping-jacks");
    detector.update(jumpingJackPose("closed"));
    detector.update(jumpingJackPose("open"));
    const result = detector.update(jumpingJackPose("closed"));
    expect(result.repetitions).toBe(1);
  });

  it("does not count repeated open frames as multiple jumping jacks", () => {
    const detector = createExerciseDetector("jumping-jacks");
    detector.update(jumpingJackPose("closed"));
    detector.update(jumpingJackPose("open"));
    detector.update(jumpingJackPose("open"));
    expect(detector.repetitions).toBe(0);
  });

  it("rejects unknown exercise identifiers", () => {
    expect(() => createExerciseDetector("burpees")).toThrow(RangeError);
  });
});

import { calculateJointAngle } from "../geometry.js";
import { bestVisibleSide, LANDMARK } from "../landmarks.js";
import { FEEDBACK, makeFeedback } from "../feedback.js";

export const PUSH_UP_THRESHOLDS = Object.freeze({
  top: 150,
  descentStart: 135,
  bottom: 95,
  bottomExit: 112,
  returnToTop: 150,
  alignmentWarning: 145,
});

export class PushUpDetector {
  constructor(thresholds = PUSH_UP_THRESHOLDS) {
    this.thresholds = thresholds;
    this.state = "READY";
    this.armed = false;
    this.repetitions = 0;
  }

  resetMovement() {
    this.state = "READY";
    this.armed = false;
  }

  update(landmarks) {
    const arm = bestVisibleSide(
      landmarks,
      [LANDMARK.LEFT_SHOULDER, LANDMARK.LEFT_ELBOW, LANDMARK.LEFT_WRIST],
      [LANDMARK.RIGHT_SHOULDER, LANDMARK.RIGHT_ELBOW, LANDMARK.RIGHT_WRIST],
    );
    const body = bestVisibleSide(
      landmarks,
      [LANDMARK.LEFT_SHOULDER, LANDMARK.LEFT_HIP, LANDMARK.LEFT_ANKLE],
      [LANDMARK.RIGHT_SHOULDER, LANDMARK.RIGHT_HIP, LANDMARK.RIGHT_ANKLE],
    );

    if (!arm || !body) {
      this.resetMovement();
      return this.result("POSITIONING", makeFeedback(FEEDBACK.POSITION));
    }

    const [shoulder, elbow, wrist] = arm;
    const [bodyShoulder, hip, ankle] = body;
    const armAngle = calculateJointAngle(shoulder, elbow, wrist);
    const bodyAngle = calculateJointAngle(bodyShoulder, hip, ankle);
    if (armAngle === null || bodyAngle === null) {
      this.resetMovement();
      return this.result("POSITIONING", makeFeedback(FEEDBACK.POSITION));
    }

    let feedback = makeFeedback(FEEDBACK.GOOD);
    if (bodyAngle < this.thresholds.alignmentWarning) {
      feedback = makeFeedback(FEEDBACK.PUSH_UP_ALIGNMENT);
    }

    if (armAngle >= this.thresholds.returnToTop) {
      if (this.state === "ASCENDING") {
        this.repetitions += 1;
      } else if (this.state === "DESCENDING") {
        feedback = makeFeedback(FEEDBACK.PUSH_UP_RANGE);
      }

      this.state = "READY";
      this.armed = true;
    } else if (this.state === "READY") {
      if (this.armed && armAngle <= this.thresholds.descentStart) {
        this.state = armAngle <= this.thresholds.bottom ? "BOTTOM" : "DESCENDING";
      }
    } else if (this.state === "DESCENDING" && armAngle <= this.thresholds.bottom) {
      this.state = "BOTTOM";
    } else if (this.state === "BOTTOM" && armAngle >= this.thresholds.bottomExit) {
      this.state = "ASCENDING";
    }

    return this.result(this.state, feedback, { armAngle, bodyAngle });
  }

  result(phase, feedback, measurements = {}) {
    return {
      exercise: "push-ups",
      phase,
      repetitions: this.repetitions,
      feedback,
      measurements,
    };
  }
}

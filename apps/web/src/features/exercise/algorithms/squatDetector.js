import { calculateJointAngle } from "../geometry.js";
import { bestVisibleSide, LANDMARK } from "../landmarks.js";
import { FEEDBACK, makeFeedback } from "../feedback.js";

export const SQUAT_THRESHOLDS = Object.freeze({
  standing: 160,
  descentStart: 145,
  bottom: 105,
  bottomExit: 118,
  returnToStand: 160,
  torsoWarning: 120,
});

export class SquatDetector {
  constructor(thresholds = SQUAT_THRESHOLDS) {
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
    const side = bestVisibleSide(
      landmarks,
      [LANDMARK.LEFT_HIP, LANDMARK.LEFT_KNEE, LANDMARK.LEFT_ANKLE],
      [LANDMARK.RIGHT_HIP, LANDMARK.RIGHT_KNEE, LANDMARK.RIGHT_ANKLE],
    );

    if (!side) {
      this.resetMovement();
      return this.result("POSITIONING", makeFeedback(FEEDBACK.POSITION));
    }

    const [hip, knee, ankle] = side;
    const kneeAngle = calculateJointAngle(hip, knee, ankle);
    if (kneeAngle === null) {
      this.resetMovement();
      return this.result("POSITIONING", makeFeedback(FEEDBACK.POSITION));
    }

    const shoulders = bestVisibleSide(
      landmarks,
      [LANDMARK.LEFT_SHOULDER],
      [LANDMARK.RIGHT_SHOULDER],
    );
    const torsoAngle = shoulders ? calculateJointAngle(shoulders[0], hip, knee) : null;
    let feedback = makeFeedback(FEEDBACK.GOOD);

    if (torsoAngle !== null && torsoAngle < this.thresholds.torsoWarning) {
      feedback = makeFeedback(FEEDBACK.TRUNK_ALIGNMENT);
    }

    if (kneeAngle >= this.thresholds.standing) {
      if (this.state === "ASCENDING") {
        this.repetitions += 1;
      } else if (this.state === "DESCENDING") {
        feedback = makeFeedback(FEEDBACK.SQUAT_DEPTH);
      }

      this.state = "READY";
      this.armed = true;
    } else if (this.state === "READY") {
      if (this.armed && kneeAngle <= this.thresholds.descentStart) {
        this.state = kneeAngle <= this.thresholds.bottom ? "BOTTOM" : "DESCENDING";
      }
    } else if (this.state === "DESCENDING" && kneeAngle <= this.thresholds.bottom) {
      this.state = "BOTTOM";
    } else if (this.state === "BOTTOM" && kneeAngle >= this.thresholds.bottomExit) {
      this.state = "ASCENDING";
    }

    return this.result(this.state, feedback, { kneeAngle, torsoAngle });
  }

  result(phase, feedback, measurements = {}) {
    return {
      exercise: "squats",
      phase,
      repetitions: this.repetitions,
      feedback,
      measurements,
    };
  }
}

import { calculateJointAngle, distanceBetween } from "../geometry.js";
import { LANDMARK, visibleLandmark } from "../landmarks.js";
import { FEEDBACK, makeFeedback } from "../feedback.js";

export const JUMPING_JACK_THRESHOLDS = Object.freeze({
  openWidthRatio: 1.5,
  closedWidthRatio: 1.3,
  armExtension: 140,
});

export class JumpingJackDetector {
  constructor(thresholds = JUMPING_JACK_THRESHOLDS) {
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
    const leftShoulder = visibleLandmark(landmarks, LANDMARK.LEFT_SHOULDER);
    const rightShoulder = visibleLandmark(landmarks, LANDMARK.RIGHT_SHOULDER);
    const leftElbow = visibleLandmark(landmarks, LANDMARK.LEFT_ELBOW);
    const rightElbow = visibleLandmark(landmarks, LANDMARK.RIGHT_ELBOW);
    const leftWrist = visibleLandmark(landmarks, LANDMARK.LEFT_WRIST);
    const rightWrist = visibleLandmark(landmarks, LANDMARK.RIGHT_WRIST);
    const leftHip = visibleLandmark(landmarks, LANDMARK.LEFT_HIP);
    const rightHip = visibleLandmark(landmarks, LANDMARK.RIGHT_HIP);
    const leftAnkle = visibleLandmark(landmarks, LANDMARK.LEFT_ANKLE);
    const rightAnkle = visibleLandmark(landmarks, LANDMARK.RIGHT_ANKLE);
    const points = [
      leftShoulder,
      rightShoulder,
      leftElbow,
      rightElbow,
      leftWrist,
      rightWrist,
      leftHip,
      rightHip,
      leftAnkle,
      rightAnkle,
    ];

    if (points.some((point) => !point)) {
      this.resetMovement();
      return this.result("POSITIONING", makeFeedback(FEEDBACK.POSITION));
    }

    const hipWidth = distanceBetween(leftHip, rightHip);
    const footWidth = distanceBetween(leftAnkle, rightAnkle);
    const leftArmAngle = calculateJointAngle(leftShoulder, leftElbow, leftWrist);
    const rightArmAngle = calculateJointAngle(rightShoulder, rightElbow, rightWrist);

    if (!hipWidth || !footWidth || leftArmAngle === null || rightArmAngle === null) {
      this.resetMovement();
      return this.result("POSITIONING", makeFeedback(FEEDBACK.POSITION));
    }

    const widthRatio = footWidth / hipWidth;
    const armsRaised =
      leftWrist.y < leftShoulder.y &&
      rightWrist.y < rightShoulder.y &&
      leftArmAngle >= this.thresholds.armExtension &&
      rightArmAngle >= this.thresholds.armExtension;
    const isOpen = armsRaised && widthRatio >= this.thresholds.openWidthRatio;
    const isClosed =
      leftWrist.y > leftShoulder.y &&
      rightWrist.y > rightShoulder.y &&
      widthRatio <= this.thresholds.closedWidthRatio;
    let feedback = makeFeedback(FEEDBACK.GOOD);

    if (isOpen) {
      if ((this.state === "READY" && this.armed) || this.state === "OPENING") {
        this.state = "OPEN";
      } else if (this.state === "CLOSING") {
        this.state = "OPEN";
      }
    } else if (isClosed) {
      if (this.state === "OPEN" || this.state === "CLOSING") {
        this.repetitions += 1;
        this.state = "READY";
      } else if (this.state === "READY" || this.state === "OPENING") {
        this.armed = true;
        this.state = "READY";
      }
    } else if (this.armed && this.state === "READY") {
      this.state = "OPENING";
      feedback = makeFeedback(FEEDBACK.JACK_EXTENSION);
    }

    return this.result(this.state, feedback, { widthRatio, leftArmAngle, rightArmAngle });
  }

  result(phase, feedback, measurements = {}) {
    return {
      exercise: "jumping-jacks",
      phase,
      repetitions: this.repetitions,
      feedback,
      measurements,
    };
  }
}

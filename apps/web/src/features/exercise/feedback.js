export const FEEDBACK = Object.freeze({
  POSITION: {
    level: "correction",
    code: "POSITIONING",
    message: "Step back so your full body is visible.",
  },
  GOOD: {
    level: "good",
    code: "GOOD_FORM",
    message: "Good form. Keep going!",
  },
  SQUAT_DEPTH: {
    level: "warning",
    code: "SQUAT_DEPTH",
    message: "Move through a fuller squat range.",
  },
  TRUNK_ALIGNMENT: {
    level: "warning",
    code: "TRUNK_ALIGNMENT",
    message: "Keep your torso controlled and your chest lifted.",
  },
  PUSH_UP_ALIGNMENT: {
    level: "correction",
    code: "PUSH_UP_ALIGNMENT",
    message: "Keep your shoulders, hips, and ankles in a straighter line.",
  },
  PUSH_UP_RANGE: {
    level: "warning",
    code: "PUSH_UP_RANGE",
    message: "Use a controlled, fuller push-up range.",
  },
  JACK_EXTENSION: {
    level: "warning",
    code: "JACK_EXTENSION",
    message: "Open your arms and legs a little farther.",
  },
});

export function makeFeedback(feedback) {
  return { ...feedback };
}

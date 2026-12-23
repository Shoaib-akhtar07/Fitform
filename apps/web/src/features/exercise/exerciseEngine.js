import { JumpingJackDetector } from "./algorithms/jumpingJackDetector.js";
import { PushUpDetector } from "./algorithms/pushUpDetector.js";
import { SquatDetector } from "./algorithms/squatDetector.js";

export const EXERCISES = Object.freeze([
  {
    id: "squats",
    name: "Squats",
    description: "Build lower-body strength with a controlled squat cycle.",
    instructions: "Stand side-on to the camera and keep your hips, knees, and ankles visible.",
  },
  {
    id: "push-ups",
    name: "Push-ups",
    description: "Track controlled upper-body repetitions and body alignment.",
    instructions:
      "Position the camera at your side with shoulders, wrists, hips, and ankles visible.",
  },
  {
    id: "jumping-jacks",
    name: "Jumping Jacks",
    description: "Count each complete open-and-close movement.",
    instructions: "Face the camera and keep your full body, hands, and feet in frame.",
  },
]);

const detectorFactories = Object.freeze({
  squats: () => new SquatDetector(),
  "push-ups": () => new PushUpDetector(),
  "jumping-jacks": () => new JumpingJackDetector(),
});

export function createExerciseDetector(exerciseId) {
  const createDetector = detectorFactories[exerciseId];
  if (!createDetector) {
    throw new RangeError(`Unsupported exercise: ${exerciseId}`);
  }

  return createDetector();
}

export function getExercise(exerciseId) {
  return EXERCISES.find((exercise) => exercise.id === exerciseId) ?? null;
}

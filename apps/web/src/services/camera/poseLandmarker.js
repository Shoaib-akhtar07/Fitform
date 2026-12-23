import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";

const VISION_WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm";
const POSE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

async function createWithDelegate(vision, delegate) {
  return PoseLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: POSE_MODEL_URL,
      delegate,
    },
    runningMode: "VIDEO",
    numPoses: 1,
    minPoseDetectionConfidence: 0.55,
    minPosePresenceConfidence: 0.55,
    minTrackingConfidence: 0.55,
    outputSegmentationMasks: false,
  });
}

export async function createPoseLandmarker() {
  const vision = await FilesetResolver.forVisionTasks(VISION_WASM_URL);
  try {
    return await createWithDelegate(vision, "GPU");
  } catch {
    return createWithDelegate(vision, "CPU");
  }
}

export function drawPoseLandmarks(context, landmarks, width, height, connections) {
  context.clearRect(0, 0, width, height);
  if (!landmarks?.length) {
    return;
  }

  context.lineWidth = Math.max(2, width / 360);
  context.strokeStyle = "#A9793D";
  context.fillStyle = "#121A2C";
  context.lineCap = "round";

  for (const { start: startIndex, end: endIndex } of connections) {
    const start = landmarks[startIndex];
    const end = landmarks[endIndex];
    if (!start || !end || (start.visibility ?? 1) < 0.35 || (end.visibility ?? 1) < 0.35) {
      continue;
    }

    context.beginPath();
    context.moveTo(start.x * width, start.y * height);
    context.lineTo(end.x * width, end.y * height);
    context.stroke();
  }

  for (const landmark of landmarks) {
    if ((landmark.visibility ?? 1) < 0.35) {
      continue;
    }

    context.beginPath();
    context.arc(
      landmark.x * width,
      landmark.y * height,
      Math.max(2.5, width / 150),
      0,
      Math.PI * 2,
    );
    context.fill();
  }
}

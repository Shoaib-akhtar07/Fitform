export const LANDMARK = Object.freeze({
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
});

export const MIN_LANDMARK_VISIBILITY = 0.55;

export function visibleLandmark(landmarks, index, minimumVisibility = MIN_LANDMARK_VISIBILITY) {
  const landmark = landmarks?.[index];
  if (!landmark || !Number.isFinite(landmark.x) || !Number.isFinite(landmark.y)) {
    return null;
  }

  const visibility = landmark.visibility ?? landmark.presence ?? 1;
  if (!Number.isFinite(visibility) || visibility < minimumVisibility) {
    return null;
  }

  return { x: landmark.x, y: landmark.y, visibility };
}

export function bestVisibleSide(landmarks, leftIndexes, rightIndexes) {
  const leftPoints = leftIndexes.map((index) => visibleLandmark(landmarks, index));
  const rightPoints = rightIndexes.map((index) => visibleLandmark(landmarks, index));
  const leftScore = leftPoints.reduce((score, point) => score + (point?.visibility ?? 0), 0);
  const rightScore = rightPoints.reduce((score, point) => score + (point?.visibility ?? 0), 0);
  const points = leftScore >= rightScore ? leftPoints : rightPoints;

  if (points.some((point) => !point)) {
    return null;
  }

  return points;
}

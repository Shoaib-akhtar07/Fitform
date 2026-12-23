export function calculateJointAngle(a, b, c) {
  if (![a, b, c].every((point) => point && Number.isFinite(point.x) && Number.isFinite(point.y))) {
    return null;
  }

  const vectorBA = { x: a.x - b.x, y: a.y - b.y };
  const vectorBC = { x: c.x - b.x, y: c.y - b.y };
  const magnitudeBA = Math.hypot(vectorBA.x, vectorBA.y);
  const magnitudeBC = Math.hypot(vectorBC.x, vectorBC.y);

  if (magnitudeBA === 0 || magnitudeBC === 0) {
    return null;
  }

  const cosine = (vectorBA.x * vectorBC.x + vectorBA.y * vectorBC.y) / (magnitudeBA * magnitudeBC);
  const safeCosine = Math.max(-1, Math.min(1, cosine));

  return (Math.acos(safeCosine) * 180) / Math.PI;
}

export function distanceBetween(a, b) {
  if (![a, b].every((point) => point && Number.isFinite(point.x) && Number.isFinite(point.y))) {
    return null;
  }

  return Math.hypot(a.x - b.x, a.y - b.y);
}

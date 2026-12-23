import { describe, expect, it } from "vitest";
import { buildAnalytics } from "./analytics.js";

const now = new Date(2026, 11, 19, 12);

describe("buildAnalytics", () => {
  it("aggregates totals and groups only stored records in the last week", () => {
    const workouts = [
      {
        id: "one",
        exerciseType: "squats",
        repetitions: 12,
        durationSeconds: 300,
        completedAt: new Date(2026, 11, 19, 10).toISOString(),
      },
      {
        id: "two",
        exerciseType: "push-ups",
        repetitions: 8,
        durationSeconds: 240,
        completedAt: new Date(2026, 11, 10, 10).toISOString(),
      },
    ];

    const result = buildAnalytics(workouts, now);
    expect(result.totalWorkouts).toBe(2);
    expect(result.totalRepetitions).toBe(20);
    expect(result.totalDurationSeconds).toBe(540);
    expect(result.weeklyActivity.reduce((sum, day) => sum + day.workouts, 0)).toBe(1);
    expect(result.exerciseDistribution).toHaveLength(2);
  });

  it("handles an empty history without fabricated chart data", () => {
    const result = buildAnalytics([], now);
    expect(result.totalWorkouts).toBe(0);
    expect(result.totalRepetitions).toBe(0);
    expect(result.exerciseDistribution).toEqual([]);
    expect(result.weeklyActivity).toHaveLength(7);
    expect(result.weeklyActivity.every((day) => day.workouts === 0)).toBe(true);
  });
});

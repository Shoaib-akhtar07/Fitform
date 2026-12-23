import { EXERCISES } from "../exercise/exerciseEngine.js";

function localDayKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateKey(dateString) {
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? null : localDayKey(date);
}

export function buildAnalytics(workouts, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - 6 + index);
    return {
      date,
      key: localDayKey(date),
      label: new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(date),
    };
  });
  const byDay = new Map(
    weekDays.map(({ key }) => [key, { workouts: 0, repetitions: 0, seconds: 0 }]),
  );
  const exerciseTotals = new Map(EXERCISES.map(({ id, name }) => [id, { name, repetitions: 0 }]));

  let totalRepetitions = 0;
  let totalDurationSeconds = 0;
  for (const workout of workouts) {
    totalRepetitions += workout.repetitions;
    totalDurationSeconds += workout.durationSeconds;
    const key = dateKey(workout.completedAt);
    const day = byDay.get(key);
    if (day) {
      day.workouts += 1;
      day.repetitions += workout.repetitions;
      day.seconds += workout.durationSeconds;
    }

    const exercise = exerciseTotals.get(workout.exerciseType);
    if (exercise) {
      exercise.repetitions += workout.repetitions;
    }
  }

  return {
    totalWorkouts: workouts.length,
    totalRepetitions,
    totalDurationSeconds,
    weeklyActivity: weekDays.map(({ key, label }) => ({ day: label, ...byDay.get(key) })),
    exerciseDistribution: [...exerciseTotals.entries()]
      .filter(([, value]) => value.repetitions > 0)
      .map(([exerciseType, value]) => ({ exerciseType, ...value })),
    recentWorkouts: [...workouts]
      .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))
      .slice(0, 5),
  };
}

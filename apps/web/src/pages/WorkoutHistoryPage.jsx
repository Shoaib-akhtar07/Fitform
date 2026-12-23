import { CalendarDays, Trash2 } from "lucide-react";
import { useAppData } from "../contexts/AppDataContext.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import PageHeading from "../components/ui/PageHeading.jsx";
import { formatDate, formatDuration, formatExerciseName } from "../utils/format.js";

export default function WorkoutHistoryPage() {
  const { data, removeWorkout } = useAppData();
  const workouts = [...data.workouts].sort(
    (first, second) => Date.parse(second.completedAt) - Date.parse(first.completedAt),
  );

  function handleDelete(workout) {
    if (
      window.confirm(
        `Delete the ${formatExerciseName(workout.exerciseType)} workout from ${formatDate(workout.completedAt)}?`,
      )
    ) {
      removeWorkout(workout.id);
    }
  }

  return (
    <div>
      <PageHeading
        description="Completed sessions saved locally in this browser. You can remove individual records at any time."
        eyebrow="Training log"
        title="Workout history"
      />
      {workouts.length === 0 ? (
        <EmptyState
          description="When you complete and save a workout, its exercise, repetitions, and duration will appear here."
          title="No completed workouts yet"
        />
      ) : (
        <div className="space-y-3">
          {workouts.map((workout) => (
            <article className="card !p-0" key={workout.id}>
              <details className="group">
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/10 text-accent">
                      <CalendarDays aria-hidden="true" size={18} />
                    </span>
                    <div>
                      <h2 className="font-semibold">{formatExerciseName(workout.exerciseType)}</h2>
                      <p className="mt-1 text-sm text-muted">{formatDate(workout.completedAt)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <span>{workout.repetitions} reps</span>
                    <span className="text-muted">{formatDuration(workout.durationSeconds)}</span>
                    <span
                      aria-hidden="true"
                      className="text-muted transition-transform group-open:rotate-180"
                    >
                      ↓
                    </span>
                  </div>
                </summary>
                <div className="border-t border-border px-5 py-4 sm:px-6">
                  <dl className="grid gap-4 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-muted">Started</dt>
                      <dd className="mt-1">
                        {formatDate(workout.startedAt, { dateStyle: "medium", timeStyle: "short" })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Completed</dt>
                      <dd className="mt-1">
                        {formatDate(workout.completedAt, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Session status</dt>
                      <dd className="mt-1 capitalize">{workout.sessionStatus}</dd>
                    </div>
                  </dl>
                  {workout.feedbackSummary.length > 0 && (
                    <div className="mt-4">
                      <h3 className="text-xs font-medium text-muted">Feedback cues observed</h3>
                      <ul className="mt-2 list-inside list-disc space-y-1 text-sm">
                        {workout.feedbackSummary.map((message) => (
                          <li key={message}>{message}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <button
                    className="button button-danger mt-5 min-h-9 px-3 py-1.5 text-xs"
                    onClick={() => handleDelete(workout)}
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={14} /> Delete workout
                  </button>
                </div>
              </details>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

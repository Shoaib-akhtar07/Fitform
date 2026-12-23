import { formatDate } from "../../utils/format.js";

function DayCard({ day }) {
  return (
    <article className="card">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-accent">Day {day.day}</p>
          <h3 className="mt-1 font-semibold">{day.title}</h3>
        </div>
        <span className="shrink-0 rounded-full border border-border px-2.5 py-1 text-xs text-muted">
          {day.isRestDay ? "Recovery" : `${day.estimatedDurationMinutes} min`}
        </span>
      </div>
      {day.isRestDay ? (
        <p className="mt-4 text-sm leading-6 text-muted">
          Recovery day. Rest or choose gentle mobility if it feels comfortable.
        </p>
      ) : (
        <>
          {day.warmup.length > 0 && (
            <div className="mt-4">
              <h4 className="text-xs font-medium text-muted">Warm-up</h4>
              <ul className="mt-2 list-inside list-disc space-y-1 text-sm">
                {day.warmup.map((item, index) => (
                  <li key={`${item}-${index}`}>{item}</li>
                ))}
              </ul>
            </div>
          )}
          <ul className="mt-4 space-y-3">
            {day.exercises.map((exercise, index) => (
              <li className="rounded-xl bg-surface-raised p-4" key={`${exercise.name}-${index}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="font-medium">{exercise.name}</h4>
                  <span className="text-xs text-accent">
                    {exercise.sets} sets ·{" "}
                    {exercise.reps ? `${exercise.reps} reps` : `${exercise.durationSeconds}s`}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-5 text-muted">{exercise.instructions}</p>
                <p className="mt-2 text-xs text-muted">Rest {exercise.restSeconds}s between sets</p>
              </li>
            ))}
          </ul>
          {day.cooldown.length > 0 && (
            <div className="mt-4">
              <h4 className="text-xs font-medium text-muted">Cool-down</h4>
              <ul className="mt-2 list-inside list-disc space-y-1 text-sm">
                {day.cooldown.map((item, index) => (
                  <li key={`${item}-${index}`}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </article>
  );
}

export default function PlanWeek({ plan, savedAt }) {
  return (
    <section aria-label={`Weekly workout plan: ${plan.planTitle}`}>
      <div className="mb-5">
        <h2 className="text-2xl font-semibold">{plan.planTitle}</h2>
        <p className="mt-2 text-sm text-muted">
          {plan.goal} · {plan.experienceLevel}
          {savedAt ? ` · Saved ${formatDate(savedAt)}` : ""}
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {plan.days.map((day) => (
          <DayCard day={day} key={day.day} />
        ))}
      </div>
    </section>
  );
}

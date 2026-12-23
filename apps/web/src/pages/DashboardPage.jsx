import { ShieldCheck, Activity, ArrowRight, Clock3, Dumbbell, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import EmptyState from "../components/ui/EmptyState.jsx";
import PageHeading from "../components/ui/PageHeading.jsx";
import { useAppData } from "../contexts/AppDataContext.jsx";
import { buildAnalytics } from "../features/dashboard/analytics.js";
import { formatDate, formatDuration, formatExerciseName } from "../utils/format.js";

const statCards = [
  { key: "totalWorkouts", label: "Workouts", icon: Dumbbell, render: (value) => value },
  { key: "totalRepetitions", label: "Repetitions", icon: Activity, render: (value) => value },
  {
    key: "totalDurationSeconds",
    label: "Workout time",
    icon: Clock3,
    render: (value) => formatDuration(value),
  },
];

export default function DashboardPage() {
  const { data } = useAppData();
  const analytics = buildAnalytics(data.workouts);

  return (
    <div>
      <PageHeading
        featured
        title="Train with better form"
        description="Get live feedback on your technique, count every rep and follow your progress over time."
        action={
          <>
            <div className="flex flex-wrap justify-center gap-4">
              <Link className="button button-primary" to="/workout">
                <Dumbbell aria-hidden="true" size={17} />
                Start a workout
              </Link>

              <Link className="button button-secondary" to="/planner">
                Plan my <span className="text-accent">week</span>
              </Link>
            </div>
            <p className="privacy">
              <ShieldCheck size={18} />
              Pose detection runs in your browser
            </p>
          </>
        }
      />

      <section aria-label="Workout statistics" className="stats grid gap-4 sm:grid-cols-3">
        {statCards.map(({ key, label, icon: Icon, render }) => (
          <article className="card" key={key}>
            <div className="flex items-center justify-between text-muted">
              <span className="text-sm">{label}</span>
              <Icon aria-hidden="true" className="text-accent" size={18} />
            </div>
            <p className="mt-5 text-3xl font-semibold tracking-tight">{render(analytics[key])}</p>
          </article>
        ))}
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <article className="card">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold">Last seven days</h2>
              <p className="mt-1 text-sm text-muted">Completed workouts saved on this device.</p>
            </div>
            <Link className="inline-flex items-center gap-1 text-sm text-accent" to="/analytics">
              Analytics <ArrowRight aria-hidden="true" size={15} />
            </Link>
          </div>
          {analytics.totalWorkouts > 0 ? (
            <div aria-label="Weekly workout activity chart" className="h-64">
              <ResponsiveContainer height="100%" width="100%">
                <BarChart data={analytics.weeklyActivity}>
                  <CartesianGrid
                    stroke="var(--color-border)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    axisLine={false}
                    dataKey="day"
                    tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--color-surface)",
                      border: "1px solid var(--color-border)",
                      borderRadius: 12,
                    }}
                    labelStyle={{ color: "#f2f5f1" }}
                  />
                  <Bar
                    dataKey="workouts"
                    fill="var(--color-accent)"
                    maxBarSize={34}
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              description="Finish a camera-tracked workout to see your weekly activity here."
              title="Your progress starts with a workout"
            />
          )}
        </article>

        <article className="card">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Recent sessions</h2>
              <p className="mt-1 text-sm text-muted">Your latest completed workouts.</p>
            </div>
            <Link
              aria-label="View workout history"
              className="rounded p-2 text-accent"
              to="/history"
            >
              <ArrowRight aria-hidden="true" size={18} />
            </Link>
          </div>
          {analytics.recentWorkouts.length ? (
            <ul className="divide-y divide-border">
              {analytics.recentWorkouts.map((workout) => (
                <li
                  className="flex items-center justify-between gap-4 py-4 first:pt-0"
                  key={workout.id}
                >
                  <div>
                    <p className="font-medium">{formatExerciseName(workout.exerciseType)}</p>
                    <p className="mt-1 text-xs text-muted">{formatDate(workout.completedAt)}</p>
                  </div>
                  <div className="text-right text-sm">
                    <p>{workout.repetitions} reps</p>
                    <p className="mt-1 text-xs text-muted">
                      {formatDuration(workout.durationSeconds)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-surface-raised p-5 text-sm leading-6 text-muted">
              Completed workouts will appear here after you save a session.
            </p>
          )}
        </article>
      </section>

      <section className="mt-6 rounded-2xl border border-accent/20 bg-gradient-to-br from-accent/10 to-surface p-6 sm:p-8">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <div className="mb-3 inline-flex rounded-lg bg-accent/10 p-2 text-accent">
              <Sparkles aria-hidden="true" size={19} />
            </div>
            <h2 className="text-xl font-semibold">Build a plan around your week.</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Request a structured workout plan based on your goals and available training time.
            </p>
          </div>
          <Link className="button button-secondary" to="/planner">
            Open AI planner <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}

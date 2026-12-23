import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import EmptyState from "../components/ui/EmptyState.jsx";
import PageHeading from "../components/ui/PageHeading.jsx";
import { useAppData } from "../contexts/AppDataContext.jsx";
import { buildAnalytics } from "../features/dashboard/analytics.js";
import { formatDuration } from "../utils/format.js";

const CHART_COLORS = [
  "var(--color-accent)",
  "var(--color-chart-secondary)",
  "var(--color-chart-tertiary)",
];

export default function AnalyticsPage() {
  const { data } = useAppData();
  const analytics = buildAnalytics(data.workouts);
  const hasWorkouts = analytics.totalWorkouts > 0;

  return (
    <div>
      <PageHeading
        description="All statistics and charts are calculated from completed sessions stored in this browser."
        eyebrow="Progress"
        title="Training analytics"
      />
      {!hasWorkouts ? (
        <EmptyState
          description="Complete a workout to populate repetition, activity, distribution, and duration charts."
          title="Analytics need workout data"
        />
      ) : (
        <>
          <section aria-label="Summary statistics" className="grid gap-4 sm:grid-cols-3">
            <article className="card">
              <p className="text-sm text-muted">Total sessions</p>
              <p className="mt-3 text-3xl font-semibold">{analytics.totalWorkouts}</p>
            </article>
            <article className="card">
              <p className="text-sm text-muted">Total repetitions</p>
              <p className="mt-3 text-3xl font-semibold">{analytics.totalRepetitions}</p>
            </article>
            <article className="card">
              <p className="text-sm text-muted">Time training</p>
              <p className="mt-3 text-3xl font-semibold">
                {formatDuration(analytics.totalDurationSeconds)}
              </p>
            </article>
          </section>

          <section className="mt-6 grid gap-6 lg:grid-cols-2">
            <article className="card">
              <h2 className="font-semibold">Weekly workout activity</h2>
              <p className="mt-1 text-sm text-muted">
                Sessions completed in the last seven calendar days.
              </p>
              <div aria-label="Weekly workout activity" className="mt-5 h-64">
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
            </article>
            <article className="card">
              <h2 className="font-semibold">Repetitions by day</h2>
              <p className="mt-1 text-sm text-muted">
                Saved repetitions for the same seven-day period.
              </p>
              <div aria-label="Repetitions by day" className="mt-5 h-64">
                <ResponsiveContainer height="100%" width="100%">
                  <LineChart data={analytics.weeklyActivity}>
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
                    />
                    <Line
                      dataKey="repetitions"
                      dot={{ fill: "var(--color-accent)" }}
                      stroke="var(--color-accent)"
                      strokeWidth={2}
                      type="monotone"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </article>
            <article className="card">
              <h2 className="font-semibold">Exercise distribution</h2>
              <p className="mt-1 text-sm text-muted">Share of recorded repetitions by exercise.</p>
              <div aria-label="Exercise repetition distribution" className="mt-5 h-64">
                <ResponsiveContainer height="100%" width="100%">
                  <PieChart>
                    <Pie
                      data={analytics.exerciseDistribution}
                      dataKey="repetitions"
                      innerRadius={55}
                      nameKey="name"
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      {analytics.exerciseDistribution.map((item, index) => (
                        <Cell
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                          key={item.exerciseType}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-surface)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="flex flex-wrap gap-4 text-xs text-muted">
                {analytics.exerciseDistribution.map((item, index) => (
                  <li className="inline-flex items-center gap-2" key={item.exerciseType}>
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                    />
                    {item.name}: {item.repetitions}
                  </li>
                ))}
              </ul>
            </article>
            <article className="card">
              <h2 className="font-semibold">Workout duration</h2>
              <p className="mt-1 text-sm text-muted">Minutes spent exercising per day this week.</p>
              <div aria-label="Workout duration by day" className="mt-5 h-64">
                <ResponsiveContainer height="100%" width="100%">
                  <BarChart
                    data={analytics.weeklyActivity.map((entry) => ({
                      ...entry,
                      minutes: Math.round(entry.seconds / 60),
                    }))}
                  >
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
                    />
                    <Bar
                      dataKey="minutes"
                      fill="var(--color-chart-secondary)"
                      maxBarSize={34}
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </section>
        </>
      )}
    </div>
  );
}

import { Trash2, Volume2 } from "lucide-react";
import PageHeading from "../components/ui/PageHeading.jsx";
import { useAppData } from "../contexts/AppDataContext.jsx";

export default function SettingsPage() {
  const { data, updateSettings, clearWorkouts } = useAppData();

  function handleClearHistory() {
    if (
      window.confirm("Permanently clear all locally saved workout history? This cannot be undone.")
    ) {
      clearWorkouts();
    }
  }

  return (
    <div>
      <PageHeading
        description="Preferences and data controls for this browser."
        eyebrow="Preferences"
        title="Settings"
      />
      <div className="max-w-3xl space-y-4">
        <section className="card">
          <div className="flex items-start justify-between gap-5">
            <div className="flex gap-3">
              <Volume2 aria-hidden="true" className="mt-1 text-accent" size={18} />
              <div>
                <h2 className="font-semibold">Voice form feedback</h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  Hear spoken form corrections while a workout is active. Persistent cues repeat no
                  more often than every five seconds to avoid constant interruptions.
                </p>
              </div>
            </div>
            <button
              aria-label="Enable voice feedback"
              aria-checked={data.settings.voiceFeedbackEnabled}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                data.settings.voiceFeedbackEnabled ? "bg-accent" : "bg-surface-raised"
              }`}
              onClick={() =>
                updateSettings({
                  ...data.settings,
                  voiceFeedbackEnabled: !data.settings.voiceFeedbackEnabled,
                })
              }
              role="switch"
              type="button"
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-canvas transition-transform ${
                  data.settings.voiceFeedbackEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          <p className="mt-4 text-xs text-muted">Theme: warm ivory with ink and bronze accents.</p>
        </section>

        <section className="card">
          <h2 className="font-semibold">Local data</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Workout summaries and saved plans are stored in this browser's localStorage. They are
            not synced to an account or backed up. Clearing browser data also removes them.
          </p>
          <p className="mt-3 text-sm text-muted">
            {data.workouts.length} workouts · {data.savedPlans.length} saved plans
          </p>
          <button
            className="button button-danger mt-5"
            disabled={data.workouts.length === 0}
            onClick={handleClearHistory}
            type="button"
          >
            <Trash2 aria-hidden="true" size={16} /> Clear workout history
          </button>
        </section>

        <section className="rounded-2xl border border-warning/25 bg-warning/5 p-5">
          <h2 className="font-semibold text-warning">Exercise safety</h2>
          <p className="mt-2 text-sm leading-6 text-warning">
            FitForm provides general exercise guidance, not medical advice or a diagnosis. Stop
            exercising if you feel pain, dizziness, or discomfort.
          </p>
        </section>
      </div>
    </div>
  );
}

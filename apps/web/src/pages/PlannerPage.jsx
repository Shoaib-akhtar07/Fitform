import { AlertCircle, LoaderCircle, Save, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  EXPERIENCE_LEVELS,
  FITNESS_GOALS,
  PREFERRED_EXERCISES,
  PlanPreferencesSchema,
} from "@fitform/contracts";
import EmptyState from "../components/ui/EmptyState.jsx";
import PageHeading from "../components/ui/PageHeading.jsx";
import { useAppData } from "../contexts/AppDataContext.jsx";
import PlanWeek from "../features/aiPlanner/PlanWeek.jsx";
import { generateWorkoutPlan } from "../services/api/client.js";

const initialForm = {
  goal: "General Fitness",
  experienceLevel: "Beginner",
  availableDaysPerWeek: "3",
  sessionDurationMinutes: "30",
  preferredExerciseTypes: ["Squats", "Walking"],
  equipment: [],
  preferencesOrLimitations: "",
};

const equipmentOptions = ["Bodyweight only", "Dumbbells", "Resistance bands", "Chair/bench"];

function toggleListValue(list, value) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export default function PlannerPage() {
  const { data, savePlan, removePlan } = useAppData();
  const [form, setForm] = useState(initialForm);
  const [preferences, setPreferences] = useState(null);
  const [plan, setPlan] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [requestError, setRequestError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [formError, setFormError] = useState(null);
  const controllerRef = useRef(null);

  useEffect(
    () => () => {
      controllerRef.current?.abort();
    },
    [],
  );

  function updateForm(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function requestPlan(nextPreferences = preferences) {
    if (!nextPreferences) {
      return;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setIsLoading(true);
    setRequestError(null);
    setNotice(null);

    try {
      const generatedPlan = await generateWorkoutPlan(nextPreferences, {
        signal: controller.signal,
      });
      setPlan(generatedPlan);
      setPreferences(nextPreferences);
    } catch (error) {
      if (error.name !== "AbortError") {
        setRequestError({
          code: error.code || "NETWORK_ERROR",
          message: error.message || "The plan could not be generated. Please try again.",
        });
      }
    } finally {
      if (controllerRef.current === controller) {
        setIsLoading(false);
      }
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError(null);
    setRequestError(null);
    const validation = PlanPreferencesSchema.safeParse({
      ...form,
      availableDaysPerWeek: Number(form.availableDaysPerWeek),
      sessionDurationMinutes: Number(form.sessionDurationMinutes),
    });

    if (!validation.success) {
      setFormError(validation.error.issues[0]?.message ?? "Review the preference fields.");
      return;
    }

    setPreferences(validation.data);
    await requestPlan(validation.data);
  }

  function handleSavePlan() {
    if (!plan || !preferences) {
      return;
    }

    const saved = savePlan({
      id: crypto.randomUUID(),
      savedAt: new Date().toISOString(),
      preferences,
      plan,
    });
    setNotice(saved ? "Plan saved to this browser." : "The plan could not be saved.");
  }

  function handleRemovePlan(planId) {
    if (window.confirm("Delete this saved plan from this browser?")) {
      removePlan(planId);
    }
  }

  return (
    <div>
      <PageHeading
        description="Get a practical, seven-day training plan tailored to your schedule and goals. Your webcam is never part of the AI request."
        eyebrow="Gemini free-tier AI"
        title="Plan your training week"
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(300px,0.75fr)_minmax(0,1.25fr)]">
        <form className="card space-y-5" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium">
            Fitness goal
            <select
              className="field"
              onChange={(event) => updateForm("goal", event.target.value)}
              value={form.goal}
            >
              {FITNESS_GOALS.map((goal) => (
                <option key={goal} value={goal}>
                  {goal}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium">
            Experience level
            <select
              className="field"
              onChange={(event) => updateForm("experienceLevel", event.target.value)}
              value={form.experienceLevel}
            >
              {EXPERIENCE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            <label className="block text-sm font-medium">
              Available workout days
              <input
                className="field"
                max="7"
                min="1"
                onChange={(event) => updateForm("availableDaysPerWeek", event.target.value)}
                type="number"
                value={form.availableDaysPerWeek}
              />
            </label>
            <label className="block text-sm font-medium">
              Minutes per session
              <input
                className="field"
                max="120"
                min="10"
                onChange={(event) => updateForm("sessionDurationMinutes", event.target.value)}
                type="number"
                value={form.sessionDurationMinutes}
              />
            </label>
          </div>

          <fieldset>
            <legend className="text-sm font-medium">Preferred exercise types</legend>
            <div className="mt-3 grid gap-2">
              {PREFERRED_EXERCISES.map((exercise) => (
                <label className="flex items-center gap-3 text-sm text-muted" key={exercise}>
                  <input
                    checked={form.preferredExerciseTypes.includes(exercise)}
                    className="h-4 w-4 accent-accent"
                    onChange={() =>
                      updateForm(
                        "preferredExerciseTypes",
                        toggleListValue(form.preferredExerciseTypes, exercise),
                      )
                    }
                    type="checkbox"
                  />
                  {exercise}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium">Available equipment</legend>
            <div className="mt-3 grid gap-2">
              {equipmentOptions.map((item) => (
                <label className="flex items-center gap-3 text-sm text-muted" key={item}>
                  <input
                    checked={form.equipment.includes(item)}
                    className="h-4 w-4 accent-accent"
                    onChange={() => updateForm("equipment", toggleListValue(form.equipment, item))}
                    type="checkbox"
                  />
                  {item}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="block text-sm font-medium">
            Optional preferences or limitations
            <textarea
              className="field min-h-24 resize-y"
              maxLength={500}
              onChange={(event) => updateForm("preferencesOrLimitations", event.target.value)}
              placeholder="Share only what is needed to shape your plan. Do not include sensitive medical details."
              value={form.preferencesOrLimitations}
            />
          </label>

          {(formError || requestError) && (
            <div
              className="flex gap-2 rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-danger"
              role="alert"
            >
              <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={16} />
              <span>{formError || requestError.message}</span>
            </div>
          )}
          {notice && (
            <p className="text-sm text-accent" role="status">
              {notice}
            </p>
          )}

          <button className="button button-primary w-full" disabled={isLoading} type="submit">
            {isLoading ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />
            ) : (
              <Sparkles aria-hidden="true" size={17} />
            )}
            {isLoading
              ? "Generating plan…"
              : plan
                ? "Generate another plan"
                : "Generate weekly plan"}
          </button>
          <p className="text-xs leading-5 text-muted">
            Your preferences are sent to FitForm's API and Google Gemini. The free tier has usage
            limits and may use submitted content to improve Google's products, so do not include
            sensitive personal or medical information. Plans are general guidance, not medical
            advice.
          </p>
        </form>

        <div className="space-y-6">
          {isLoading && (
            <div className="card text-center" role="status">
              <LoaderCircle
                aria-hidden="true"
                className="mx-auto animate-spin text-accent"
                size={26}
              />
              <p className="mt-3 font-medium">Creating your plan</p>
              <p className="mt-1 text-sm text-muted">
                Checking the response structure before display.
              </p>
            </div>
          )}
          {!isLoading &&
            requestError &&
            preferences &&
            requestError.code !== "AI_NOT_CONFIGURED" && (
              <div className="card">
                <p className="text-sm text-danger">{requestError.message}</p>
                <button
                  className="button button-secondary mt-4"
                  onClick={() => requestPlan(preferences)}
                  type="button"
                >
                  Retry plan generation
                </button>
              </div>
            )}
          {!isLoading && plan && (
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs uppercase tracking-wide text-muted">
                  Generated plan · schema validated
                </p>
                <button className="button button-secondary" onClick={handleSavePlan} type="button">
                  <Save aria-hidden="true" size={16} /> Save plan
                </button>
              </div>
              <PlanWeek plan={plan} />
            </div>
          )}
          {!isLoading && !plan && !requestError && (
            <EmptyState
              description="Share your goals and available time to create a personalized seven-day plan. The API key stays on the server."
              title="Your plan will appear here"
            />
          )}
          {data.savedPlans.length > 0 && (
            <section aria-labelledby="saved-plans-title" className="space-y-3">
              <h2 className="text-lg font-semibold" id="saved-plans-title">
                Saved plans
              </h2>
              {data.savedPlans.map((savedPlan) => (
                <details className="card group" key={savedPlan.id}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                    <span>
                      <span className="block font-medium">{savedPlan.plan.planTitle}</span>
                      <span className="mt-1 block text-xs text-muted">
                        Saved {new Date(savedPlan.savedAt).toLocaleDateString()}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-muted transition-transform group-open:rotate-180"
                    >
                      ↓
                    </span>
                  </summary>
                  <div className="mt-5 border-t border-border pt-5">
                    <PlanWeek plan={savedPlan.plan} savedAt={savedPlan.savedAt} />
                    <button
                      className="button button-danger mt-4 min-h-9 px-3 py-1.5 text-xs"
                      onClick={() => handleRemovePlan(savedPlan.id)}
                      type="button"
                    >
                      Delete saved plan
                    </button>
                  </div>
                </details>
              ))}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

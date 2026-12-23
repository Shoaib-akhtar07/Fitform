import { ArrowRight, Dumbbell, MoveDown, Star } from "lucide-react";
import { Link } from "react-router-dom";
import PageHeading from "../components/ui/PageHeading.jsx";
import { EXERCISES } from "../features/exercise/exerciseEngine.js";

const icons = { squats: MoveDown, "push-ups": Dumbbell, "jumping-jacks": Star };
export default function WorkoutSelectionPage() {
  return (
    <div>
      <PageHeading
        description="Choose a movement and follow the positioning guidance before starting the camera."
        eyebrow="Workout"
        title="Choose your exercise"
      />
      <div className="grid gap-4 md:grid-cols-3">
        {EXERCISES.map((exercise) => {
          const Icon = icons[exercise.id] ?? Dumbbell;
          return (
            <article className="card flex min-h-64 flex-col" key={exercise.id}>
              <div className="mb-5 grid h-11 w-11 place-items-center rounded-full bg-surface-raised text-accent">
                <Icon aria-hidden="true" size={20} />
              </div>
              <h2 className="text-lg font-semibold">{exercise.name}</h2>
              <p className="mt-2 flex-1 text-sm leading-6 text-muted">{exercise.description}</p>
              <p className="mt-4 text-xs leading-5 text-muted">{exercise.instructions}</p>
              <Link className="button button-secondary mt-5 w-full" to={`/workout/${exercise.id}`}>
                Prepare workout <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </article>
          );
        })}
      </div>
      <p className="mt-6 rounded-xl border border-warning/20 bg-warning/5 p-4 text-sm leading-6 text-warning">
        FitForm provides exercise guidance, not medical assessment. Stop if you experience pain or
        dizziness. Camera angle, lighting, clothing, and visibility affect detection.
      </p>
    </div>
  );
}

import { ShieldCheck } from "lucide-react";
import PageHeading from "../components/ui/PageHeading.jsx";

const topics = [
  {
    title: "Camera setup",
    body: "Use a stable laptop or external camera, allow browser permission, and ensure the joints requested on the workout screen are visible. A well-lit space and uncluttered background can improve landmark visibility.",
  },
  {
    title: "How the rep counter works",
    body: "FitForm uses visible pose landmarks and exercise-specific movement phases. Repetitions are recorded only after a complete detected movement cycle; low landmark visibility pauses the count.",
  },
  {
    title: "Limitations",
    body: "Camera angle, lighting, clothing, occlusion, and device performance affect detection. The angle thresholds are configurable starting points, not universally validated values. FitForm is not a medical assessment.",
  },
];

export default function HelpPage() {
  return (
    <div>
      <PageHeading
        description="How to use FitForm, what it processes, and what its feedback can and cannot tell you."
        eyebrow="About FitForm"
        title="Help and privacy"
      />
      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="space-y-4">
          {topics.map(({ title, body }) => (
            <section className="card" key={title}>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
            </section>
          ))}
        </div>
        <aside className="card h-fit">
          <ShieldCheck aria-hidden="true" className="text-accent" size={22} />
          <h2 className="mt-4 font-semibold">Privacy by design</h2>
          <ul className="mt-3 list-inside list-disc space-y-2 text-sm leading-6 text-muted">
            <li>Camera frames and body images stay in the browser.</li>
            <li>Pose landmarks are processed locally and are not sent to Gemini.</li>
            <li>Only the planner form preferences are sent to the Express API.</li>
            <li>Workout summaries and saved plans stay in localStorage.</li>
            <li>The Gemini API key is held only by the API server.</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}

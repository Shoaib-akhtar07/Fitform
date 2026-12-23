import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section aria-labelledby="not-found-title" className="max-w-xl">
      <p className="text-sm font-medium uppercase tracking-[0.18em] text-accent">404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight" id="not-found-title">
        Page not found
      </h1>
      <p className="mt-3 text-muted">The page you requested does not exist.</p>
      <Link className="button button-primary mt-6" to="/">
        Return to FitForm
      </Link>
    </section>
  );
}

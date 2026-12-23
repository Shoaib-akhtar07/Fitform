import Brand from "../components/ui/Brand.jsx";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/useAuth.js";

export default function LoginPage() {
  const { configured, authenticated, signIn } = useAuth();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (authenticated) {
    return <Navigate replace to={location.state?.from?.pathname || "/"} />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await signIn({ username, password });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen px-4 pb-12 text-text">
      <header className="mast">
        <Brand />
        <span className="flex items-center gap-2 text-sm text-muted">
          <LockKeyhole size={16} />
          Account access
        </span>
      </header>
      <div className="hero">
        <h1>Train with better form</h1>
        <p>Count reps, get live feedback on your form and track your progress with your camera.</p>
      </div>
      <section className="card mx-auto max-w-md">
        <h2 className="mb-5 text-center text-3xl font-bold">Sign in</h2>
        <p className="mb-5 text-center text-sm text-muted">Use your admin or local account.</p>
        {!configured ? (
          <p
            className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning"
            role="alert"
          >
            Admin sign-in is not configured. Set the admin credentials and session secret in the API
            environment, then restart the server.
          </p>
        ) : (
          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
              <p
                className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
                role="alert"
              >
                {error}
              </p>
            )}
            <label className="block text-sm font-medium" htmlFor="username">
              Username
              <input
                autoComplete="username"
                className="field"
                id="username"
                maxLength={100}
                onChange={(event) => setUsername(event.target.value)}
                required
                value={username}
              />
            </label>
            <label className="block text-sm font-medium" htmlFor="password">
              Password
              <input
                autoComplete="current-password"
                className="field"
                id="password"
                maxLength={256}
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </label>
            <button className="button button-primary w-full" disabled={submitting} type="submit">
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>
        )}
      </section>
      <p className="privacy">
        <ShieldCheck size={18} />
        Pose detection runs in your browser
      </p>
    </main>
  );
}

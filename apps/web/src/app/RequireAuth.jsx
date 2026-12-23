import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/useAuth.js";

export default function RequireAuth() {
  const { loading, authenticated, error } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-12 text-sm text-muted" role="status">
        Checking session…
      </div>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-lg px-5 py-16">
        <p
          className="rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-100"
          role="alert"
        >
          Could not verify your session: {error}
        </p>
      </main>
    );
  }

  return authenticated ? <Outlet /> : <Navigate replace state={{ from: location }} to="/login" />;
}

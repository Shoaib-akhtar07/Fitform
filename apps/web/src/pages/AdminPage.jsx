import { useEffect, useState } from "react";
import { API_BASE_URL } from "../config/env.js";
import PageHeading from "../components/ui/PageHeading.jsx";
async function request(method = "GET", body) {
  const response = await fetch(API_BASE_URL + "/v1/admin" + (method === "POST" ? "/users" : ""), {
    credentials: "include",
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || data.error?.message || "Request failed");
  return data;
}
export default function AdminPage() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    request()
      .then((data) => {
        if (active) setStatus(data);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  async function update(body, form) {
    setBusy(true);
    setError("");
    try {
      setStatus(await request(form ? "POST" : "PATCH", body));
      form?.reset();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <PageHeading
        eyebrow="Administrator"
        title="System management"
        description="Manage local accounts and access to the AI planner."
      />
      {error && (
        <p role="alert" className="mb-4 text-danger">
          {error}
        </p>
      )}
      {status ? (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section className="card">
            <h2 className="font-bold">Local users ({status.users.length})</h2>
            {status.users.map(({ name, active }) => (
              <div
                key={name}
                className="flex items-center justify-between gap-4 border-b border-border py-4"
              >
                <div className="min-w-0 break-all">
                  <strong>{name}</strong>
                  <p className="text-sm text-muted">{active ? "Active" : "Suspended"}</p>
                </div>
                <button
                  disabled={busy}
                  className="button button-secondary"
                  onClick={() => update({ name, active: !active })}
                >
                  {active ? "Suspend" : "Reactivate"}
                </button>
              </div>
            ))}
            <form
              className="mt-8 grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                update(Object.fromEntries(new FormData(e.currentTarget)), e.currentTarget);
              }}
            >
              <h2 className="font-bold">Add a user</h2>
              <label>
                Username
                <input
                  required
                  className="field"
                  name="name"
                  pattern="[a-zA-Z0-9_\-]{3,40}"
                  autoComplete="off"
                  placeholder="3-40 letters, digits, underscores or hyphens"
                />
              </label>
              <label>
                Password
                <input
                  required
                  type="password"
                  className="field"
                  name="password"
                  minLength={12}
                  maxLength={256}
                  autoComplete="new-password"
                  placeholder="At least 12 characters"
                />
              </label>
              <button disabled={busy} className="button button-primary">
                Create account
              </button>
            </form>
          </section>
          <section className="card self-start space-y-5">
            <h2 className="font-bold">AI planner</h2>
            <p>{status.model}</p>
            <p className="rounded-xl bg-surface-raised p-4">
              {status.configured
                ? "API key present. Generate a plan to check availability."
                : "Gemini API key missing. Set GEMINI_API_KEY in apps/api/.env and restart the API."}
            </p>
            <p>User access is {status.enabled ? "enabled" : "paused"}.</p>
            <button
              className="button button-secondary"
              disabled={busy}
              onClick={() => update({ enabled: !status.enabled })}
            >
              {status.enabled ? "Pause user access" : "Enable user access"}
            </button>
          </section>
        </div>
      ) : (
        !error && <p>Loading accounts...</p>
      )}
    </div>
  );
}

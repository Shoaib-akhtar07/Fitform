import { API_BASE_URL } from "../../config/env.js";

async function requestAuth(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}/v1/auth/${path}`, {
    credentials: "include",
    ...options,
  });

  let payload = {};
  try {
    payload = response.status === 204 ? {} : await response.json();
  } catch {
    throw new Error("The server returned an unreadable authentication response.");
  }

  if (!response.ok) {
    const error = new Error(payload?.error?.message || "Authentication failed.");
    error.code = payload?.error?.code || "AUTH_REQUEST_FAILED";
    throw error;
  }

  return payload;
}

export function getAuthSession() {
  return requestAuth("session");
}

export function loginAdmin(credentials) {
  return requestAuth("login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
}

export function logoutAdmin() {
  return requestAuth("logout", { method: "POST" });
}

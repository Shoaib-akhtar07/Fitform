import { WorkoutPlanSchema } from "@fitform/contracts";
import { API_BASE_URL } from "../../config/env.js";

export class ApiRequestError extends Error {
  constructor(message, code = "REQUEST_FAILED") {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
  }
}

export async function generateWorkoutPlan(preferences, { signal } = {}) {
  const response = await fetch(`${API_BASE_URL}/v1/plans`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(preferences),
    signal,
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ApiRequestError("The server returned an unreadable response.", "INVALID_RESPONSE");
  }

  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new Event("fitform:auth-expired"));
    }
    throw new ApiRequestError(
      payload?.error?.message || "The workout plan could not be generated.",
      payload?.error?.code || "REQUEST_FAILED",
    );
  }

  const result = WorkoutPlanSchema.safeParse(payload?.plan);
  if (!result.success) {
    throw new ApiRequestError(
      "The server returned a plan with an invalid structure.",
      "INVALID_RESPONSE",
    );
  }

  return result.data;
}

import { z } from "zod";
import { WorkoutPlanSchema } from "@fitform/contracts";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";

// Keep generation constraints small. The full contract validates every response below.
function generationShape(schema) {
  const { type, required, properties, items } = schema;
  return {
    type,
    required,
    properties:
      properties &&
      Object.fromEntries(
        Object.entries(properties).map(([key, value]) => [key, generationShape(value)]),
      ),
    items: items && generationShape(items),
  };
}
const responseJsonSchema = generationShape(z.toJSONSchema(WorkoutPlanSchema));
const GEMINI_API_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

export function assertPlanMatchesPreferences(plan, preferences) {
  const expectedTrainingDays = Math.min(preferences.availableDaysPerWeek, 6);
  const trainingDays = plan.days.filter((day) => !day.isRestDay);

  if (
    plan.goal !== preferences.goal ||
    plan.experienceLevel !== preferences.experienceLevel ||
    trainingDays.length !== expectedTrainingDays ||
    trainingDays.some((day) => day.estimatedDurationMinutes > preferences.sessionDurationMinutes)
  ) {
    throw new ApiError(
      502,
      "PLAN_DOES_NOT_MATCH_PREFERENCES",
      "The generated plan did not match your preferences. Please try again.",
    );
  }
}

export async function generateWorkoutPlan(preferences, config = env, fetcher = fetch) {
  if (!config.GEMINI_API_KEY) {
    throw new ApiError(
      503,
      "AI_NOT_CONFIGURED",
      "Workout planning is unavailable until the server Gemini API key is configured.",
    );
  }

  let response;
  try {
    response = await fetcher(
      `${GEMINI_API_BASE_URL}/${encodeURIComponent(config.GEMINI_MODEL)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": config.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text:
                  "Create a realistic seven-day fitness plan as JSON only. Include a recovery day; match " +
                  "the exact goal and experience level, schedule the requested number of training days " +
                  "(six maximum), and keep each training day within the requested duration. Each day " +
                  "must have day, title, isRestDay, estimatedDurationMinutes, warmup, exercises, and " +
                  "cooldown. Each exercise must have name, sets, exactly one of reps or durationSeconds, " +
                  "restSeconds, and instructions. Number days 1 through 7 in order. Rest days must have empty exercises, warmup and cooldown arrays. Training days require nonempty arrays for all three. Omit unused exercise fields. Do not give medical advice or diagnose conditions.",
              },
            ],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: JSON.stringify(preferences) }],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            responseJsonSchema,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(20_000),
      },
    );
  } catch (error) {
    if (error.name === "AbortError" || error.name === "TimeoutError") {
      throw new ApiError(
        504,
        "AI_REQUEST_TIMEOUT",
        "The workout planning service took too long to respond. Please try again.",
      );
    }
    throw new ApiError(
      502,
      "PLAN_PROVIDER_UNAVAILABLE",
      "The workout planning service could not be reached. Please try again.",
    );
  }

  if (response.status === 429) {
    throw new ApiError(
      429,
      "AI_RATE_LIMITED",
      "The free AI service is busy or its usage limit was reached. Please try again later.",
    );
  }
  if (!response.ok) {
    throw new ApiError(
      502,
      "PLAN_PROVIDER_UNAVAILABLE",
      "The workout planning service could not complete this request. Check the API key and try again.",
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      502,
      "INVALID_PLAN_RESPONSE",
      "The workout planning service returned an unreadable response. Please try again.",
    );
  }

  const content = payload.candidates?.[0]?.content?.parts
    ?.map((part) => part.text)
    .filter((text) => typeof text === "string")
    .join("");
  if (typeof content !== "string") {
    throw new ApiError(
      502,
      "INVALID_PLAN_RESPONSE",
      "The workout planning service returned an invalid response. Please try again.",
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new ApiError(
      502,
      "INVALID_PLAN_RESPONSE",
      "The workout planning service returned unreadable JSON. Please try again.",
    );
  }

  const result = WorkoutPlanSchema.safeParse(parsed);
  if (!result.success) {
    throw new ApiError(
      502,
      "INVALID_PLAN_RESPONSE",
      "The workout planning service returned a plan with an invalid structure. Please try again.",
    );
  }

  assertPlanMatchesPreferences(result.data, preferences);
  return result.data;
}

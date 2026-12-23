import { Router } from "express";
import { PlanPreferencesSchema, WorkoutPlanSchema } from "@fitform/contracts";
import { rateLimit } from "express-rate-limit";
import { validateBody } from "../middleware/validateBody.js";
import { ApiError } from "../utils/ApiError.js";
import { generateWorkoutPlan } from "../services/gemini/generateWorkoutPlan.js";

export function createPlansRouter({ config, planGenerator = generateWorkoutPlan }) {
  const router = Router();

  router.post(
    "/",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 6,
      keyGenerator: (req) => req.session.username,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      handler: (req, res) =>
        res.status(429).json({
          error: {
            code: "RATE_LIMITED",
            message: "Too many plan requests. Please wait a few minutes before trying again.",
          },
        }),
    }),
    validateBody(PlanPreferencesSchema),
    async (req, res) => {
      if (!config.GEMINI_API_KEY) {
        throw new ApiError(
          503,
          "AI_NOT_CONFIGURED",
          "Workout planning is unavailable until the server Gemini API key is configured.",
        );
      }

      const generatedPlan = await planGenerator(req.validatedBody, config);
      const result = WorkoutPlanSchema.safeParse(generatedPlan);
      if (!result.success) {
        throw new ApiError(
          502,
          "INVALID_PLAN_RESPONSE",
          "The workout planning service returned a plan with an invalid structure. Please try again.",
        );
      }

      return res.json({ plan: result.data });
    },
  );

  return router;
}

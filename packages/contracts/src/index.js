import { z } from "zod";

export const EXERCISE_IDS = ["squats", "push-ups", "jumping-jacks"];
export const FITNESS_GOALS = ["General Fitness", "Strength", "Endurance", "Weight Management"];
export const EXPERIENCE_LEVELS = ["Beginner", "Intermediate", "Advanced"];
export const PREFERRED_EXERCISES = ["Squats", "Push-ups", "Jumping Jacks", "Walking", "Mobility"];

const shortText = z.string().trim().min(1).max(160);
const instructionList = z.array(z.string().trim().min(1).max(160)).max(8);

export const AdminLoginSchema = z
  .object({
    username: z.string().trim().min(1).max(100),
    password: z.string().min(1).max(256),
  })
  .strict();

export const PlanPreferencesSchema = z
  .object({
    goal: z.enum(FITNESS_GOALS),
    experienceLevel: z.enum(EXPERIENCE_LEVELS),
    availableDaysPerWeek: z.number().int().min(1).max(7),
    sessionDurationMinutes: z.number().int().min(10).max(120),
    preferredExerciseTypes: z.array(z.enum(PREFERRED_EXERCISES)).min(1).max(5),
    equipment: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
    preferencesOrLimitations: z.string().trim().max(500).optional().default(""),
  })
  .strict();

export const PlanExerciseSchema = z
  .object({
    name: shortText,
    sets: z.number().int().min(1).max(10),
    reps: z.number().int().min(1).max(100).optional(),
    durationSeconds: z.number().int().min(5).max(3600).optional(),
    restSeconds: z.number().int().min(0).max(300),
    instructions: z.string().trim().min(1).max(500),
  })
  .strict()
  .refine((exercise) => Boolean(exercise.reps) !== Boolean(exercise.durationSeconds), {
    message: "Provide either repetitions or a duration, but not both.",
    path: ["reps"],
  });

export const PlanDaySchema = z
  .object({
    day: z.number().int().min(1).max(7),
    title: shortText,
    isRestDay: z.boolean(),
    estimatedDurationMinutes: z.number().int().min(0).max(120),
    warmup: instructionList,
    exercises: z.array(PlanExerciseSchema).max(8),
    cooldown: instructionList,
  })
  .strict()
  .refine((day) => (day.isRestDay ? day.exercises.length === 0 : day.exercises.length > 0), {
    message: "Rest days must not list exercises and training days must include exercises.",
    path: ["exercises"],
  })
  .refine((day) => day.isRestDay || (day.warmup.length > 0 && day.cooldown.length > 0), {
    message: "Training days must include warm-up and cool-down guidance.",
    path: ["warmup"],
  });

export const WorkoutPlanSchema = z
  .object({
    planTitle: shortText,
    goal: z.enum(FITNESS_GOALS),
    experienceLevel: z.enum(EXPERIENCE_LEVELS),
    days: z.array(PlanDaySchema).length(7),
  })
  .strict()
  .refine((plan) => plan.days.every((day, index) => day.day === index + 1), {
    message: "The plan must contain ordered entries for days 1 through 7.",
    path: ["days"],
  });

export const WorkoutRecordSchema = z
  .object({
    id: z.string().uuid(),
    exerciseType: z.enum(EXERCISE_IDS),
    repetitions: z.number().int().min(0).max(1000),
    durationSeconds: z.number().int().min(0).max(86400),
    startedAt: z.iso.datetime(),
    completedAt: z.iso.datetime(),
    averageFormScore: z.number().min(0).max(100).optional(),
    feedbackSummary: z.array(z.string().trim().min(1).max(160)).max(6).default([]),
    sessionStatus: z.literal("completed"),
  })
  .strict()
  .refine((workout) => Date.parse(workout.completedAt) >= Date.parse(workout.startedAt), {
    message: "Workout completion must not be earlier than its start.",
    path: ["completedAt"],
  });

export const SavedPlanSchema = z
  .object({
    id: z.string().uuid(),
    savedAt: z.iso.datetime(),
    preferences: PlanPreferencesSchema,
    plan: WorkoutPlanSchema,
  })
  .strict();

export const AppSettingsSchema = z
  .object({
    voiceFeedbackEnabled: z.boolean(),
    theme: z.enum(["dark", "warm"]),
  })
  .strict();

export const AppDataSchema = z
  .object({
    version: z.literal(1),
    workouts: z.array(WorkoutRecordSchema).max(500),
    savedPlans: z.array(SavedPlanSchema).max(50),
    settings: AppSettingsSchema,
  })
  .strict();

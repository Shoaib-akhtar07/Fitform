import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import {
  assertPlanMatchesPreferences,
  generateWorkoutPlan,
} from "../src/services/gemini/generateWorkoutPlan.js";
import { hashAdminPassword } from "../src/services/auth/adminCredentials.js";

const preferences = {
  goal: "General Fitness",
  experienceLevel: "Beginner",
  availableDaysPerWeek: 3,
  sessionDurationMinutes: 30,
  preferredExerciseTypes: ["Squats"],
  equipment: [],
  preferencesOrLimitations: "",
};

function makePlan() {
  return {
    planTitle: "Balanced beginner week",
    goal: preferences.goal,
    experienceLevel: preferences.experienceLevel,
    days: Array.from({ length: 7 }, (_, index) => {
      const isTrainingDay = [0, 2, 4].includes(index);
      return {
        day: index + 1,
        title: isTrainingDay ? "Full body" : "Recovery",
        isRestDay: !isTrainingDay,
        estimatedDurationMinutes: isTrainingDay ? 25 : 0,
        warmup: isTrainingDay ? ["Easy mobility"] : [],
        exercises: isTrainingDay
          ? [
              {
                name: "Bodyweight squat",
                sets: 3,
                reps: 8,
                restSeconds: 60,
                instructions: "Move with control.",
              },
            ]
          : [],
        cooldown: isTrainingDay ? ["Gentle breathing"] : [],
      };
    }),
  };
}

const configuredApi = {
  PORT: 3001,
  CLIENT_ORIGIN: "http://localhost:5173",
  GEMINI_API_KEY: "test-key",
  GEMINI_MODEL: "gemini-3.5-flash-lite",
  ADMIN_USERNAME: "admin",
  ADMIN_PASSWORD_HASH: await hashAdminPassword("test-admin-password"),
  ADMIN_SESSION_SECRET: "test-session-secret-that-is-long-enough",
  ADMIN_SESSION_TTL_SECONDS: 3600,
};

async function signedInAgent(app) {
  const agent = request.agent(app);
  const response = await agent.post("/api/v1/auth/login").send({
    username: configuredApi.ADMIN_USERNAME,
    password: "test-admin-password",
  });
  expect(response.status).toBe(200);
  return agent;
}

describe("FitForm API", () => {
  it("serves a health check without requiring an AI key", async () => {
    const app = createApp({
      config: { PORT: 3001, CLIENT_ORIGIN: "http://localhost:5173" },
    });
    const response = await request(app).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
  });

  it("rejects invalid planner preferences before invoking the provider", async () => {
    const planGenerator = vi.fn();
    const app = createApp({ config: configuredApi, planGenerator });
    const agent = await signedInAgent(app);
    const response = await agent.post("/api/v1/plans").send({ goal: "unknown" });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_REQUEST_BODY");
    expect(planGenerator).not.toHaveBeenCalled();
  });

  it("rejects any webcam frame field at the planner boundary", async () => {
    const planGenerator = vi.fn();
    const app = createApp({ config: configuredApi, planGenerator });
    const agent = await signedInAgent(app);
    const response = await agent
      .post("/api/v1/plans")
      .send({ ...preferences, frame: "base64-image-data" });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_REQUEST_BODY");
    expect(planGenerator).not.toHaveBeenCalled();
  });

  it("returns a safe configuration error when Gemini is not configured", async () => {
    const planGenerator = vi.fn();
    const app = createApp({
      config: {
        ...configuredApi,
        GEMINI_API_KEY: undefined,
      },
      planGenerator,
    });
    const agent = await signedInAgent(app);
    const response = await agent.post("/api/v1/plans").send(preferences);
    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe("AI_NOT_CONFIGURED");
    expect(response.body.error.message).not.toContain("GEMINI_API_KEY");
    expect(planGenerator).not.toHaveBeenCalled();
  });

  it("validates and returns a structured seven-day plan", async () => {
    const app = createApp({
      config: configuredApi,
      planGenerator: vi.fn().mockResolvedValue(makePlan()),
    });
    const agent = await signedInAgent(app);
    const response = await agent.post("/api/v1/plans").send(preferences);
    expect(response.status).toBe(200);
    expect(response.body.plan.days).toHaveLength(7);
  });

  it("rejects an invalid provider result rather than returning success-shaped data", async () => {
    const app = createApp({
      config: configuredApi,
      planGenerator: vi.fn().mockResolvedValue({ planTitle: "Not a valid plan" }),
    });
    const agent = await signedInAgent(app);
    const response = await agent.post("/api/v1/plans").send(preferences);
    expect(response.status).toBe(502);
    expect(response.body.error.code).toBe("INVALID_PLAN_RESPONSE");
  });

  it("returns a JSON error for malformed JSON", async () => {
    const app = createApp({ config: configuredApi });
    const agent = await signedInAgent(app);
    const response = await agent
      .post("/api/v1/plans")
      .set("Content-Type", "application/json")
      .send('{"broken":');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_JSON");
  });

  it("rejects a seven-day plan that exceeds the user's available training days", () => {
    const plan = makePlan();
    plan.days[5] = {
      ...plan.days[5],
      title: "Extra workout",
      isRestDay: false,
      estimatedDurationMinutes: 20,
      warmup: ["Easy mobility"],
      exercises: [
        {
          name: "Bodyweight squat",
          sets: 2,
          reps: 8,
          restSeconds: 30,
          instructions: "Move with control.",
        },
      ],
      cooldown: ["Slow breathing"],
    };

    expect(() => assertPlanMatchesPreferences(plan, preferences)).toThrow(/did not match/i);
  });

  it("rejects malformed JSON returned by the Gemini API", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({
        candidates: [{ content: { parts: [{ text: "not-json" }] } }],
      }),
    });

    await expect(generateWorkoutPlan(preferences, configuredApi, fetcher)).rejects.toMatchObject({
      status: 502,
      code: "INVALID_PLAN_RESPONSE",
    });
  });

  it("sends preference-only JSON to Gemini using the server-only key", async () => {
    const plan = makePlan();
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({
        candidates: [{ content: { parts: [{ text: JSON.stringify(plan) }] } }],
      }),
    });

    await expect(generateWorkoutPlan(preferences, configuredApi, fetcher)).resolves.toEqual(plan);

    const [url, options] = fetcher.mock.calls[0];
    expect(url).toContain("gemini-3.5-flash-lite:generateContent");
    expect(options.headers["x-goog-api-key"]).toBe(configuredApi.GEMINI_API_KEY);
    expect(options.body).not.toContain("frame");
    expect(JSON.parse(options.body).contents[0].parts[0].text).toBe(JSON.stringify(preferences));
  });

  it("returns a clear rate-limit response for free-tier exhaustion", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    await expect(generateWorkoutPlan(preferences, configuredApi, fetcher)).rejects.toMatchObject({
      status: 429,
      code: "AI_RATE_LIMITED",
    });
  });

  it("requires a configured admin session for the planner", async () => {
    const app = createApp({ config: configuredApi, planGenerator: vi.fn() });
    const response = await request(app).post("/api/v1/plans").send(preferences);
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTH_REQUIRED");
  });

  it("rejects authentication requests from an untrusted browser origin", async () => {
    const app = createApp({ config: configuredApi });
    const response = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", "https://untrusted.example")
      .send({ username: "admin", password: "test-admin-password" });
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ORIGIN_NOT_ALLOWED");
  });

  it("authenticates the configured admin and invalidates the session on logout", async () => {
    const app = createApp({ config: configuredApi });
    const agent = request.agent(app);
    const login = await agent
      .post("/api/v1/auth/login")
      .send({ username: "admin", password: "test-admin-password" });
    expect(login.status).toBe(200);
    expect(login.headers["cache-control"]).toBe("no-store");
    expect((await agent.get("/api/v1/auth/session")).body.authenticated).toBe(true);

    expect((await agent.post("/api/v1/auth/logout")).status).toBe(204);
    expect((await agent.get("/api/v1/auth/session")).body.authenticated).toBe(false);
  });

  it("does not authenticate incorrect credentials or create a default account", async () => {
    const app = createApp({ config: configuredApi });
    const invalid = await request(app)
      .post("/api/v1/auth/login")
      .send({ username: "admin", password: "wrong-password" });
    expect(invalid.status).toBe(401);
    expect(invalid.body.error.code).toBe("INVALID_CREDENTIALS");

    const unconfiguredApp = createApp({
      config: { PORT: 3001, CLIENT_ORIGIN: "http://localhost:5173" },
    });
    const unconfigured = await request(unconfiguredApp)
      .post("/api/v1/auth/login")
      .send({ username: "admin", password: "any-password" });
    expect(unconfigured.status).toBe(503);
    expect(unconfigured.body.error.code).toBe("ADMIN_AUTH_NOT_CONFIGURED");
  });

  it("exposes whether an admin account is configured without exposing its credentials", async () => {
    const app = createApp({ config: configuredApi });
    const response = await request(app).get("/api/v1/auth/session");
    expect(response.body).toEqual({ authenticated: false, configured: true });
    expect(JSON.stringify(response.body)).not.toContain(configuredApi.ADMIN_USERNAME);
  });
});

it("separates management, local planning and suspended sessions", async () => {
  const app = createApp({
    config: configuredApi,
    planGenerator: vi.fn().mockResolvedValue(makePlan()),
  });
  const admin = await signedInAgent(app);
  const user = request.agent(app);
  const url = "/api/v1/admin";
  const password = "sample-user-password";
  await user.get(url).expect(401);
  const created = await admin
    .post(url + "/users")
    .send({ name: "testuser", password })
    .expect(201);
  expect(created.body.users).toEqual([{ name: "testuser", active: true }]);
  await user.post("/api/v1/auth/login").send({ username: "testuser", password }).expect(200);
  await user.get(url).expect(403);
  await user.patch(url).send({ enabled: false }).expect(403);
  await user.post("/api/v1/plans").send(preferences).expect(200);
  await admin.patch(url).send({ enabled: false }).expect(200);
  await user.post("/api/v1/plans").send(preferences).expect(403);
  await admin.patch(url).send({ enabled: true }).expect(200);
  await admin.patch(url).send({ name: "testuser", active: false }).expect(200);
  await user.post("/api/v1/plans").send(preferences).expect(401);
  await user.post("/api/v1/auth/login").send({ username: "testuser", password }).expect(401);
  await admin.patch(url).send({ name: "testuser", active: true }).expect(200);
  await user.post("/api/v1/auth/login").send({ username: "testuser", password }).expect(200);
});

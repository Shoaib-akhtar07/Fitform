import { createManagement } from "./routes/management.js";
import cors from "cors";
import express from "express";
import session from "express-session";
import { randomBytes } from "node:crypto";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { requireAdmin } from "./middleware/requireAdmin.js";
import { requireSameOrigin } from "./middleware/requireSameOrigin.js";
import healthRouter from "./routes/health.js";
import { createAuthRouter } from "./routes/auth.js";
import { createPlansRouter } from "./routes/plans.js";

export function createApp({ config = env, planGenerator } = {}) {
  const app = express();
  const sessionSecret = config.ADMIN_SESSION_SECRET || randomBytes(32).toString("hex");

  app.disable("x-powered-by");
  app.use(
    cors({
      origin: config.CLIENT_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "50kb" }));
  app.use(
    session({
      name: "fitform.admin-session",
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        maxAge: (config.ADMIN_SESSION_TTL_SECONDS || 28800) * 1000,
      },
    }),
  );
  app.use("/api/health", healthRouter);
  const management = createManagement(
    config,
    config === env ? new URL("../.accounts.json", import.meta.url) : null,
  );
  app.use("/api/v1", management.check);
  app.use("/api/v1/auth", createAuthRouter(config, management.lookup));
  app.use("/api/v1/admin", requireSameOrigin(config), requireAdmin, management.router);
  app.use(
    "/api/v1/plans",
    requireSameOrigin(config),
    management.planner,
    createPlansRouter({ config, planGenerator }),
  );
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();

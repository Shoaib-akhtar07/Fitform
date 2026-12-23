import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { AdminLoginSchema } from "@fitform/contracts";
import { isAdminAuthConfigured, verifyAdminPassword } from "../services/auth/adminCredentials.js";

import { requireSameOrigin } from "../middleware/requireSameOrigin.js";

export function createAuthRouter(config, lookup) {
  const router = Router();
  const configured = isAdminAuthConfigured(config);
  const sameOrigin = requireSameOrigin(config);
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      error: {
        code: "LOGIN_RATE_LIMITED",
        message: "Too many sign-in attempts. Please wait and try again.",
      },
    },
  });

  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  router.get("/session", (req, res) => {
    res.json({
      authenticated: Boolean(req.session.role),
      ...(req.session.role ? { username: req.session.username, role: req.session.role } : {}),
      configured,
    });
  });

  router.post("/login", loginLimiter, sameOrigin, async (req, res, next) => {
    if (!configured) {
      return res.status(503).json({
        error: {
          code: "ADMIN_AUTH_NOT_CONFIGURED",
          message: "Admin sign-in is unavailable until the server administrator configures it.",
        },
      });
    }

    const parsed = AdminLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: "INVALID_REQUEST_BODY",
          message: "Enter a valid username and password.",
        },
      });
    }

    const username = parsed.data.username;
    const local = lookup(username);
    const hash = local ? (local.hash ?? config.LOCAL_PASSWORD_HASH) : config.ADMIN_PASSWORD_HASH;
    const passwordMatches = await verifyAdminPassword(parsed.data.password, hash);
    if (!passwordMatches || !(local ? local.active : username === config.ADMIN_USERNAME)) {
      return res.status(401).json({
        error: {
          code: "INVALID_CREDENTIALS",
          message: "The username or password is incorrect.",
        },
      });
    }

    req.session.regenerate((error) => {
      if (error) return next(error);

      req.session.username = username;
      req.session.version = local?.version;
      req.session.role = local ? "local" : "admin";
      req.session.save((saveError) => {
        if (saveError) return next(saveError);
        return res.json({
          authenticated: true,
          username: req.session.username,
          role: req.session.role,
        });
      });
    });
  });

  router.post("/logout", sameOrigin, (req, res, next) => {
    req.session.destroy((error) => {
      if (error) return next(error);
      res.clearCookie("fitform.admin-session", {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
      });
      return res.status(204).end();
    });
  });

  return router;
}

export default createAuthRouter;

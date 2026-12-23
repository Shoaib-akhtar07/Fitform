import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { Router } from "express";
import { z } from "zod";
import { hashAdminPassword } from "../services/auth/adminCredentials.js";

export function createManagement(config, file) {
  const state =
    file && existsSync(file)
      ? JSON.parse(readFileSync(file, "utf8"))
      : { users: [], enabled: true };
  if (
    config.LOCAL_PASSWORD_HASH &&
    config.ADMIN_USERNAME !== "local" &&
    !state.users.some((u) => u.name === "local")
  ) {
    state.users.push({ name: "local", active: true, version: 0 });
  }
  function commit(next) {
    if (file) {
      const temp = new URL(file.href + ".tmp");
      writeFileSync(temp, JSON.stringify(next), { mode: 0o600 });
      renameSync(temp, file);
    }
    Object.assign(state, next);
  }
  const lookup = (name) =>
    state.users.find((u) => u.name === name && name !== config.ADMIN_USERNAME);
  const status = () => ({
    users: state.users
      .filter((u) => u.name !== config.ADMIN_USERNAME)
      .map(({ name, active }) => ({ name, active })),
    enabled: state.enabled,
    configured: Boolean(config.GEMINI_API_KEY),
    model: config.GEMINI_MODEL,
  });
  const router = Router();
  router.get("/", (req, res) => res.json(status()));
  router.post("/users", async (req, res) => {
    const parsed = z
      .object({
        name: z
          .string()
          .trim()
          .regex(/^[a-zA-Z0-9_-]{3,40}$/),
        password: z.string().min(12).max(256),
      })
      .strict()
      .safeParse(req.body);
    if (!parsed.success)
      return res
        .status(400)
        .json({ message: "Use a valid username and at least 12 password characters." });
    const { name, password } = parsed.data;
    const hash = await hashAdminPassword(password);
    if (name === config.ADMIN_USERNAME || name === "local" || lookup(name))
      return res.status(409).json({ message: "Username already taken." });
    commit({ ...state, users: [...state.users, { name, hash, active: true, version: 0 }] });
    res.status(201).json(status());
  });
  router.patch("/", (req, res) => {
    const input = z
      .union([
        z.object({ enabled: z.boolean() }).strict(),
        z.object({ name: z.string(), active: z.boolean() }).strict(),
      ])
      .safeParse(req.body);
    if (!input.success) return res.status(400).json({ message: "Invalid setting." });
    if ("enabled" in input.data) commit({ ...state, enabled: input.data.enabled });
    else {
      const user = lookup(input.data.name);
      if (!user) return res.status(404).json({ message: "Account not found." });
      commit({
        ...state,
        users: state.users.map((u) =>
          u === user ? { ...u, active: input.data.active, version: u.version + 1 } : u,
        ),
      });
    }
    res.json(status());
  });
  return {
    router,
    lookup,
    check(req, res, next) {
      if (req.session.role === "local") {
        const user = lookup(req.session.username);
        if (!user?.active || user.version !== req.session.version) {
          delete req.session.role;
          delete req.session.username;
        }
      }
      next();
    },
    planner(req, res, next) {
      if (!req.session.role)
        return res
          .status(401)
          .json({ error: { code: "AUTH_REQUIRED", message: "Please sign in." } });
      if (req.session.role === "local" && !state.enabled)
        return res
          .status(403)
          .json({
            error: {
              code: "PLANNER_DISABLED",
              message: "The administrator has paused user planning.",
            },
          });
      next();
    },
  };
}

export function requireAdmin(req, res, next) {
  if (req.session?.role === "admin") return next();

  if (req.session?.role)
    return res
      .status(403)
      .json({ error: { code: "ADMIN_REQUIRED", message: "Admin access required." } });
  return res.status(401).json({
    error: {
      code: "AUTH_REQUIRED",
      message: "Please sign in to continue.",
    },
  });
}

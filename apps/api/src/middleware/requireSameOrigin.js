export function requireSameOrigin(config) {
  const allowed = new Set([config.CLIENT_ORIGIN]);
  const localOrigins = ["http://localhost:5173", "http://127.0.0.1:5173"];
  if (
    ["development", "test", undefined].includes(process.env.NODE_ENV) &&
    localOrigins.includes(config.CLIENT_ORIGIN)
  ) {
    for (const localOrigin of localOrigins) allowed.add(localOrigin);
  }
  return (req, res, next) => {
    const origin = req.get("origin");
    if (origin && !allowed.has(origin)) {
      return res.status(403).json({
        error: {
          code: "ORIGIN_NOT_ALLOWED",
          message: "This request origin is not allowed.",
        },
      });
    }

    return next();
  };
}

export function notFoundHandler(req, res) {
  return res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "The requested API route was not found.",
    },
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      error: {
        code: "INVALID_JSON",
        message: "The request body must contain valid JSON.",
      },
    });
  }

  const status = Number.isInteger(error.status) && error.status >= 400 ? error.status : 500;
  const isExpected = error.name === "ApiError";

  if (status >= 500) {
    console.error(`[api] ${req.method} ${req.path} failed (${error.name ?? "Error"})`);
  }

  return res.status(status).json({
    error: {
      code: isExpected ? error.code : status >= 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_ERROR",
      message: isExpected
        ? error.message
        : status >= 500
          ? "An unexpected server error occurred."
          : "The request could not be processed.",
    },
  });
}

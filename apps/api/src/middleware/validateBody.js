export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        error: {
          code: "INVALID_REQUEST_BODY",
          message: "The request body is invalid.",
          details: result.error.issues.map(({ message, path }) => ({
            field: path.join("."),
            message,
          })),
        },
      });
    }

    req.validatedBody = result.data;
    return next();
  };
}

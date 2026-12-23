import "dotenv/config";
import { z } from "zod";

const environmentSchema = z
  .object({
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    HOST: z.string().min(1).default("127.0.0.1"),
    CLIENT_ORIGIN: z.url().default("http://localhost:5173"),
    GEMINI_API_KEY: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.string().min(1).optional(),
    ),
    GEMINI_MODEL: z.string().trim().min(1).default("gemini-3.5-flash-lite"),
    LOCAL_PASSWORD_HASH: z
      .string()
      .regex(/^scrypt\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/)
      .optional(),
    ADMIN_USERNAME: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.string().trim().min(1).max(100).optional(),
    ),
    ADMIN_PASSWORD_HASH: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z
        .string()
        .regex(/^scrypt\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/)
        .optional(),
    ),
    ADMIN_SESSION_SECRET: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.string().min(32).optional(),
    ),
    ADMIN_SESSION_TTL_SECONDS: z.coerce.number().int().min(300).max(86400).default(28800),
  })
  .superRefine((config, context) => {
    const authValues = [
      config.ADMIN_USERNAME,
      config.ADMIN_PASSWORD_HASH,
      config.ADMIN_SESSION_SECRET,
    ];
    if (authValues.some(Boolean) && authValues.some((value) => !value)) {
      context.addIssue({
        code: "custom",
        message:
          "ADMIN_USERNAME, ADMIN_PASSWORD_HASH, and ADMIN_SESSION_SECRET must be configured together.",
      });
    }
  });

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
  const issues = result.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid API environment configuration: ${issues}`);
}

export const env = result.data;

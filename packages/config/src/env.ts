import { z } from "zod";

/**
 * Runtime configuration validation for every deployable surface.
 *
 * The Fastify API owns secrets and must fail fast when required values are
 * missing. The Next.js application only validates values that are safe to
 * expose to the browser (NEXT_PUBLIC_*).
 */

const nodeEnvironments = ["development", "test", "production"] as const;
const logLevels = ["fatal", "error", "warn", "info", "debug", "trace", "silent"] as const;
const appModes = ["presentation", "live"] as const;

export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(nodeEnvironments).default("development"),
  LOG_LEVEL: z.enum(logLevels).default("info"),
  API_HOST: z.string().min(1).default("0.0.0.0"),
  API_PORT: z.coerce.number().int().positive().max(65535).default(4000),
  API_CORS_ORIGINS: z.string().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  AUTH_SECRET: z
    .string()
    .min(16, "AUTH_SECRET must be at least 16 characters long")
    .default("development-only-insecure-secret"),
  // S3 credentials are optional for local boot so the API can start before
  // storage is provisioned. Storage features report unavailable until set.
  AWS_REGION: z.string().min(1).optional(),
  AWS_ACCESS_KEY_ID: z.string().min(1).optional(),
  AWS_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  AWS_S3_BUCKET: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export const webEnvSchema = z.object({
  NODE_ENV: z.enum(nodeEnvironments).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().min(1).default("http://localhost:3000"),
  NEXT_PUBLIC_API_URL: z.string().min(1).default("http://localhost:4000"),
  NEXT_PUBLIC_APP_MODE: z.enum(appModes).default("presentation"),
});

export type WebEnv = z.infer<typeof webEnvSchema>;

/**
 * Server-only configuration for the Next.js application. Auth.js encrypts its
 * session cookie with `AUTH_SECRET`; this value must never reach the browser,
 * so it is validated separately from the public `NEXT_PUBLIC_*` values.
 */
export const webServerEnvSchema = z.object({
  NODE_ENV: z.enum(nodeEnvironments).default("development"),
  AUTH_SECRET: z
    .string()
    .min(16, "AUTH_SECRET must be at least 16 characters long")
    .default("development-only-insecure-secret"),
  // Enables the one-click demo sign-in buttons on /sign-in. It is off unless
  // explicitly switched on, so a deployed environment never exposes a
  // password-free way into the application.
  DEMO_LOGIN: z
    .enum(["0", "1", "true", "false"])
    .default("0")
    .transform((value) => value === "1" || value === "true"),
});

export type WebServerEnv = z.infer<typeof webServerEnvSchema>;

export function formatEnvIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("\n");
}

/**
 * Parse and validate the Fastify API environment. Throws a readable error
 * listing every invalid or missing variable so deployments fail loudly.
 */
export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid server environment configuration:\n${formatEnvIssues(result.error)}`);
  }
  return result.data;
}

/**
 * Parse and validate the Next.js public environment. Only NEXT_PUBLIC_* values
 * are validated here because nothing else is safe to expose to the browser.
 */
export function parseWebEnv(source: Record<string, string | undefined>): WebEnv {
  const result = webEnvSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid web environment configuration:\n${formatEnvIssues(result.error)}`);
  }
  return result.data;
}

/**
 * Parse and validate the Next.js server-only environment. Called from server
 * modules only; the values it reads are never sent to the browser.
 */
export function parseWebServerEnv(source: Record<string, string | undefined>): WebServerEnv {
  const result = webServerEnvSchema.safeParse(source);
  if (!result.success) {
    throw new Error(
      `Invalid web server environment configuration:\n${formatEnvIssues(result.error)}`,
    );
  }
  return result.data;
}

export function parseCorsOrigins(raw: string): string[] {
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

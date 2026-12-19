import { parseWebServerEnv } from "@ems/config";

/**
 * Validated server-only configuration for the web application.
 *
 * Never imported by a client component: `AUTH_SECRET` must not reach the
 * browser bundle.
 */
export const webServerEnv = parseWebServerEnv({
  NODE_ENV: process.env.NODE_ENV,
  AUTH_SECRET: process.env.AUTH_SECRET,
  DEMO_LOGIN: process.env.DEMO_LOGIN,
});

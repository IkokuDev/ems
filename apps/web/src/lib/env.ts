import { parseWebEnv } from "@ems/config";

/**
 * Validated public configuration for the web application.
 *
 * Only NEXT_PUBLIC_* values are read here; anything else would be exposed to
 * the browser bundle.
 */
export const webEnv = parseWebEnv({
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_APP_MODE: process.env.NEXT_PUBLIC_APP_MODE,
});

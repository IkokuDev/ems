import { parseServerEnv } from "@ems/config";
import type { ServerEnv } from "@ems/config";

export const APP_VERSION = "0.1.0";

/**
 * Load and validate the API environment. Called once at process start so the
 * service fails fast and loudly when configuration is missing.
 */
export function loadEnv(): ServerEnv {
  return parseServerEnv(process.env);
}

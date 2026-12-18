import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

/**
 * Load local env files for integration tests without another dependency.
 *
 * Vitest does not read `.env*` files on its own, and the tests talk to a real
 * database. Values already present in `process.env` (for example in CI) win.
 * `process.cwd()` is this package when the suite runs via `pnpm --filter` or
 * `pnpm -r`, which is how both CI and local runs invoke it.
 */
function loadEnvFiles(): void {
  const files = [
    resolve(process.cwd(), ".env.local"),
    resolve(process.cwd(), ".env"),
    resolve(process.cwd(), "../../packages/db/.env"),
  ];

  for (const file of files) {
    let contents: string;
    try {
      contents = readFileSync(file, "utf8");
    } catch {
      continue;
    }

    for (const line of contents.split("\n")) {
      const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (!match) {
        continue;
      }

      const key = match[1];
      if (!key || process.env[key] !== undefined) {
        continue;
      }

      process.env[key] = match[2]?.replace(/^["']|["']$/g, "") ?? "";
    }
  }
}

loadEnvFiles();

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts", "src/**/*.test.ts"],
    passWithNoTests: false,
    fileParallelism: false,
    // The integration suite talks to a managed database that may need to wake
    // from a scaled-to-zero state, so the default timeouts are too tight.
    hookTimeout: 60_000,
    testTimeout: 30_000,
  },
});

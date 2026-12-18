import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Declare your Neon services here
  auth: false,
  // Monorepo wiring: `neon deploy` / `neon env pull` write the branch's Neon
  // variables into the files each consumer actually reads.
  //   packages/db/.env     Prisma CLI (migrate, seed, studio) reads .env next to the schema.
  //   apps/api/.env.local  Fastify API runtime, loaded with --env-file-if-exists.
  // The web app is deliberately left out: docs/deployment/database.md requires the
  // database credentials to stay out of the browser-facing application.
  envFiles: ["packages/db/.env", "apps/api/.env.local"],
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (!branch.exists) {
      // New non-default branches: auto-expire
      // Run `neon checkout <name>` to create a new branch with these settings
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});

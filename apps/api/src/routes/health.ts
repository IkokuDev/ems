import type { FastifyPluginAsync } from "fastify";
import { prisma } from "@ems/db";
import type { ServerEnv } from "@ems/config";
import { APP_VERSION } from "../env";

export interface HealthRoutesOptions {
  env: ServerEnv;
}

/**
 * Liveness and readiness endpoints.
 *
 * - `/health`      process is up (used by load balancers and uptime checks).
 * - `/health/ready` dependencies (database) are reachable.
 */
export const registerHealthRoutes: FastifyPluginAsync<HealthRoutesOptions> = async (
  app,
  options,
) => {
  const startedAt = Date.now();

  app.get("/health", async () => ({
    status: "ok",
    service: "ems-api",
    version: APP_VERSION,
    environment: options.env.NODE_ENV,
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    timestamp: new Date().toISOString(),
  }));

  app.get("/health/ready", async (_request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return {
        status: "ready",
        checks: { database: "ok" },
        timestamp: new Date().toISOString(),
      };
    } catch {
      return reply.status(503).send({
        status: "unavailable",
        checks: { database: "unreachable" },
        timestamp: new Date().toISOString(),
      });
    }
  });
};

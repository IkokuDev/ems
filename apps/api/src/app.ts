import Fastify from "fastify";
import type { FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import { parseCorsOrigins } from "@ems/config";
import type { ServerEnv } from "@ems/config";
import { APP_VERSION } from "./env";
import { registerHealthRoutes } from "./routes/health";

export interface BuildAppOptions {
  env: ServerEnv;
}

/**
 * Build the Fastify application without starting it. Kept separate from the
 * entrypoint so tests can use `app.inject()` without binding a port.
 */
export async function buildApp(options: BuildAppOptions): Promise<FastifyInstance> {
  const { env } = options;

  const app = Fastify({
    trustProxy: true,
    logger:
      env.NODE_ENV === "test"
        ? false
        : {
            level: env.LOG_LEVEL,
            ...(env.NODE_ENV === "development"
              ? {
                  transport: {
                    target: "pino-pretty",
                    options: { colorize: true, translateTime: "SYS:standard" },
                  },
                }
              : {}),
          },
  });

  await app.register(cors, {
    origin: parseCorsOrigins(env.API_CORS_ORIGINS),
    credentials: true,
  });

  await app.register(registerHealthRoutes, { env });

  app.get("/", async () => ({
    service: "ems-api",
    version: APP_VERSION,
    documentation: "/health",
  }));

  return app;
}

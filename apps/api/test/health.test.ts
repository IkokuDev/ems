import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app";
import { serverEnvSchema } from "@ems/config";

const testEnv = serverEnvSchema.parse({
  NODE_ENV: "test",
  DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/estate_platform",
  API_CORS_ORIGINS: "http://localhost:3000",
});

describe("api health", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp({ env: testEnv });
  });

  afterAll(async () => {
    await app.close();
  });

  it("returns ok from the liveness endpoint", async () => {
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body.status).toBe("ok");
    expect(body.service).toBe("ems-api");
    expect(typeof body.uptimeSeconds).toBe("number");
  });

  it("exposes a service descriptor at the root", async () => {
    const response = await app.inject({ method: "GET", url: "/" });
    expect(response.statusCode).toBe(200);
    expect(response.json().service).toBe("ems-api");
  });
});

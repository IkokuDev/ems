import { Prisma, PrismaClient } from "@prisma/client";

/**
 * Neon suspends an idle compute and wakes it on the next connection. A request
 * that arrives mid-wake-up fails with `P1001 Can't reach database server`, and
 * an exhausted connection pool reports `P2024`. Both mean the query never ran,
 * so retrying is safe — including for writes. Anything else (a constraint
 * violation, a missing row) is surfaced immediately.
 */
const RETRYABLE_ERROR_CODES = new Set(["P1001", "P1002", "P1017", "P2024"]);
const RETRYABLE_CONNECTION_PATTERN =
  /can't reach database server|connection (refused|closed|reset)|timed out|ECONNRESET|ETIMEDOUT/i;
const MAX_ATTEMPTS = 4;
const BASE_BACKOFF_MS = 300;

function isRetryable(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return RETRYABLE_ERROR_CODES.has(error.code);
  }

  // A cold database surfaces as an initialisation error rather than a request
  // error, so it carries no Prisma code — match it on the message instead.
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return RETRYABLE_CONNECTION_PATTERN.test(error.message);
  }

  return false;
}

const retryTransientFailures = Prisma.defineExtension({
  name: "retry-transient-connection-failures",
  query: {
    $allModels: {
      async $allOperations({ args, query }) {
        for (let attempt = 1; ; attempt += 1) {
          try {
            return await query(args);
          } catch (error) {
            if (!isRetryable(error) || attempt >= MAX_ATTEMPTS) {
              throw error;
            }

            await new Promise((resolve) =>
              setTimeout(resolve, BASE_BACKOFF_MS * 2 ** (attempt - 1)),
            );
          }
        }
      },
    },
  },
});

/**
 * Single Prisma client instance, reused across hot reloads in development to
 * avoid exhausting database connections. It carries the transient-failure
 * retry so a cold database never surfaces as a 500 to the caller.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  (new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  }).$extends(retryTransientFailures) as unknown as PrismaClient);

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

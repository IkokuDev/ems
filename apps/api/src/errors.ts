import { DomainRuleError, PermissionDeniedError, TenantIsolationError } from "@ems/domain";
import { ZodError } from "zod";

/**
 * Error translation for the API.
 *
 * Domain modules throw typed errors with no knowledge of HTTP. This module maps
 * them (and Prisma's known errors) onto status codes so route handlers can stay
 * focused on their happy path, and clients get an actionable response instead
 * of a blanket 500.
 */

export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface ErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function notFound(resource: string): ApiError {
  return new ApiError(404, "not_found", `${resource} was not found.`);
}

/** Duck-typed so the API does not need Prisma's error classes at the boundary. */
interface PrismaKnownError {
  code: string;
  meta?: { target?: unknown };
}

function isPrismaKnownError(error: unknown): error is PrismaKnownError {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string" &&
    (error as { code: string }).code.startsWith("P")
  );
}

function describeTarget(meta: PrismaKnownError["meta"]): string {
  const target = meta?.target;
  if (Array.isArray(target)) {
    return target.join(", ");
  }
  if (typeof target === "string") {
    return target;
  }
  return "the submitted values";
}

export function toErrorBody(error: unknown): { statusCode: number; body: ErrorBody } {
  if (error instanceof ApiError) {
    return {
      statusCode: error.statusCode,
      body: { error: { code: error.code, message: error.message } },
    };
  }

  if (error instanceof ZodError) {
    return {
      statusCode: 400,
      body: {
        error: {
          code: "validation_error",
          message: "Request validation failed.",
          details: error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
      },
    };
  }

  if (error instanceof PermissionDeniedError) {
    return {
      statusCode: 403,
      body: { error: { code: "permission_denied", message: error.message } },
    };
  }

  if (error instanceof TenantIsolationError) {
    return {
      statusCode: 403,
      body: { error: { code: "tenant_isolation", message: error.message } },
    };
  }

  if (error instanceof DomainRuleError) {
    return {
      statusCode: 422,
      body: { error: { code: "domain_rule_violation", message: error.message } },
    };
  }

  if (isPrismaKnownError(error)) {
    if (error.code === "P2002") {
      return {
        statusCode: 409,
        body: {
          error: {
            code: "conflict",
            message: `A record with the same ${describeTarget(error.meta)} already exists.`,
          },
        },
      };
    }

    if (error.code === "P2025") {
      return {
        statusCode: 404,
        body: { error: { code: "not_found", message: "The record was not found." } },
      };
    }
  }

  return {
    statusCode: 500,
    body: { error: { code: "internal_error", message: "An unexpected error occurred." } },
  };
}

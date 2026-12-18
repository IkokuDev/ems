import { createHash, randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";

/**
 * Session and invitation tokens.
 *
 * Session tokens are HS256 JWTs signed with the shared `AUTH_SECRET`, so the
 * Next.js application can hold them in its Auth.js session while the API stays
 * the only place that issues and verifies them. Invitation tokens are random
 * opaque strings; only their SHA-256 hash is ever persisted.
 */

const ISSUER = "ems-api";
const AUDIENCE = "ems-web";
export const SESSION_TTL_SECONDS = 60 * 60 * 12;

export interface SessionTokenPayload {
  userId: string;
  email: string;
}

export interface IssuedSessionToken {
  token: string;
  expiresAt: Date;
}

function secretKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function issueSessionToken(
  secret: string,
  payload: SessionTokenPayload,
  now: Date = new Date(),
): Promise<IssuedSessionToken> {
  const issuedAt = Math.floor(now.getTime() / 1000);
  const expiresAtSeconds = issuedAt + SESSION_TTL_SECONDS;

  const token = await new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(payload.userId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt(issuedAt)
    .setExpirationTime(expiresAtSeconds)
    .sign(secretKey(secret));

  return { token, expiresAt: new Date(expiresAtSeconds * 1000) };
}

/** Returns null for any invalid, expired, or wrongly-signed token. */
export async function verifySessionToken(
  secret: string,
  token: string,
): Promise<SessionTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(secret), {
      issuer: ISSUER,
      audience: AUDIENCE,
    });

    if (typeof payload.sub !== "string" || payload.sub.length === 0) {
      return null;
    }

    return {
      userId: payload.sub,
      email: typeof payload.email === "string" ? payload.email : "",
    };
  } catch {
    return null;
  }
}

/** Extract a bearer token from an Authorization header value. */
export function readBearerToken(header: string | undefined): string | null {
  if (!header) {
    return null;
  }

  const [scheme, value] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !value) {
    return null;
  }

  return value.trim() || null;
}

export function generateInvitationToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateTemporaryPassword(): string {
  return randomBytes(24).toString("base64url");
}

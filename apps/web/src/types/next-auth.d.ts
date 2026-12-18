import type { AccountOrganisation } from "@/lib/api";

/**
 * Auth.js type augmentation.
 *
 * The API's session token and the organisations the signed-in user belongs to
 * travel inside the Auth.js session. `next-auth` re-exports `User` and
 * `Session` by name, so they can be augmented here; the session *token* cannot,
 * because `next-auth/jwt` only re-exports `JWT` with `export *` and a
 * declaration merge would be silently ignored. `SessionTokenClaims` below is
 * therefore declared explicitly and applied where the token is read.
 *
 * Every field is optional because the session is assembled at runtime;
 * `lib/session.ts` narrows it to the shape the application code can rely on.
 */

export type SessionTokenClaims = {
  userId?: string;
  apiToken?: string;
  apiTokenExpiresAt?: string;
  organisationId?: string;
  organisations?: AccountOrganisation[];
};

declare module "next-auth" {
  interface User {
    apiToken?: string;
    apiTokenExpiresAt?: string;
    organisations?: AccountOrganisation[];
  }

  interface Session {
    userId?: string;
    apiToken?: string;
    apiTokenExpiresAt?: string;
    organisationId?: string;
    organisations?: AccountOrganisation[];
  }
}

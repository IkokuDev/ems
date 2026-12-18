import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { signInWithPassword } from "@/lib/api";
import { webServerEnv } from "@/lib/server-env";
import type { SessionTokenClaims } from "@/types/next-auth";

/**
 * Auth.js configuration for the web application.
 *
 * The credentials provider does not hold passwords itself: it exchanges them
 * with `POST /auth/login` on the Fastify API and keeps the returned session
 * token (an HS256 JWT signed with the shared `AUTH_SECRET`) inside the Auth.js
 * session. Every organisation-scoped request then forwards that token, so the
 * API remains the only place that authorises access.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: webServerEnv.AUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  pages: { signIn: "/sign-in" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = typeof credentials?.email === "string" ? credentials.email.trim() : "";
        const password = typeof credentials?.password === "string" ? credentials.password : "";

        if (!email || !password) {
          return null;
        }

        const account = await signInWithPassword(email, password);

        return {
          id: account.user.id,
          email: account.user.email,
          name: account.user.name,
          apiToken: account.token,
          apiTokenExpiresAt: account.expiresAt,
          organisations: account.organisations,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.userId = user.id ?? "";
        token.apiToken = user.apiToken;
        token.apiTokenExpiresAt = user.apiTokenExpiresAt;
        token.organisations = user.organisations;
        token.organisationId = user.organisations?.[0]?.organisationId ?? "";
      }

      return token;
    },
    session({ session, token }) {
      const claims = token as SessionTokenClaims;

      // `session.userId` is typed as required by Auth.js' adapter session shape,
      // so it is filled in explicitly; `lib/session.ts` rejects a session that
      // has no API token regardless.
      session.userId = claims.userId ?? "";
      session.apiToken = claims.apiToken;
      session.apiTokenExpiresAt = claims.apiTokenExpiresAt;
      session.organisationId = claims.organisationId;
      session.organisations = claims.organisations;
      return session;
    },
  },
});

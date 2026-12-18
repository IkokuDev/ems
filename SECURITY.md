# Security

This project may contain sensitive identity, contractual, financial, property,
and project information. Production deployment requires a formal security
review before handling real customer data.

## Reporting a vulnerability

Do not open a public issue for security problems. Report privately to the
repository maintainers with:

- A description of the issue and its impact.
- Steps to reproduce.
- Any suggested remediation.

## Non-negotiable rules

1. **Tenant isolation.** Every organisation-owned query is scoped to the
   authenticated organisation. Never trust an organisation id supplied by the
   browser. See `docs/adr/0002-multi-tenancy-and-authorization.md`.
2. **Server-side authorisation.** UI hiding is never a security control.
3. **Secrets never in Git.** No `.env` files, AWS credentials, database
   credentials, auth secrets, or signed URLs are committed.
4. **Private storage.** S3 buckets are private with public access blocked.
   Only short-lived presigned URLs are issued, and only after an authorisation
   check. Credentials never reach the browser.
5. **Validate all external input** with schemas at the boundary.
6. **Do not log** tokens, passwords, payment details, signed URLs, or sensitive
   documents.
7. **Least privilege** by default for roles, users, and IAM policies.

## Environment isolation

- Separate databases, buckets (or prefixes), and credentials per environment.
- `NEXT_PUBLIC_*` values are public by definition; never place a secret there.
- The web application must never receive `DATABASE_URL`, AWS credentials, or
  `AUTH_SECRET`.

## CI gates

`pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, and
`pnpm build` must pass before merge. The QA agent owns the isolation test that
proves cross-organisation access is impossible.

# Agent configuration

This directory defines bounded agent roles for parallel work on this repository.
Each role file states a single mission, the files it owns, its dependencies,
acceptance criteria, required tests, and what it must not touch.

## Sequencing

Apply this dependency order. Do not start a role before its dependencies are
merged.

1. `01-product-architect`
2. `02-web-foundation-ux`
3. `03-api-engineer`
4. `04-data-engineer`
5. `05-security-reviewer`
6. `06-qa-engineer`
7. `07-deployment-devops`

Independent documentation and review tasks may run in parallel. **Never let two
agents modify the same critical file or the Prisma schema at the same time
without coordination.**

## Shared rules for every agent

- Work in a short-lived feature branch; keep `main` deployable.
- Read `README.md` (product foundation) and `docs/architecture.md` before coding.
- Run `pnpm verify` before handing off.
- Do not commit `.env` files, credentials, signed URLs, or real customer data.
- Do not weaken tenancy or permission rules. See
  `docs/adr/0002-multi-tenancy-and-authorization.md`.
- Keep changes inside your owned areas; raise a dependency instead of editing
  another role's files.

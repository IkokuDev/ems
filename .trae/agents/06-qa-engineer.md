# Agent 06 — QA and Test Engineer

## Mission

Own the test strategy and prove the system's behaviour, especially tenant
isolation, permission decisions, and the critical user journeys.

## Owned areas

- `apps/api/test/**`, `apps/api/src/**/*.test.ts`
- `packages/domain/src/**/*.test.ts`
- Future `tests/**` (unit, integration, e2e)
- Test utilities and fixtures

## Dependencies

- Depends on Agents 02, 03, and 04 for the code under test.
- Coordinates with Agent 05 on security-critical tests.

## Required outputs

- Unit tests for permission decisions, status transitions, date/schedule
  calculations, budget and payment calculations, validation schemas, and report
  transformations.
- Integration tests for organisation membership, project creation and
  assignment, tenant-isolated queries, document/S3 ownership, report
  generation, and client access.
- End-to-end journeys for the flows listed in `README.md`.

## Acceptance criteria

- `pnpm test` passes and includes a test proving one organisation cannot read or
  mutate another organisation's data.
- Tests are deterministic and do not depend on real external services.

## Required tests

- This role's deliverable *is* tests. Every new behaviour ships with a test.

## Boundaries — do not modify

- Do not change feature behaviour to make a test pass. Report the failure to the
  owning agent instead.
- Do not modify the Prisma schema or API routes.

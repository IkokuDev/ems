# Agent 05 — Security and Multi-Tenancy Reviewer

## Mission

Review — do not build features. Verify that tenancy, authorisation, storage
security, and secret handling are correct and provable.

## Owned areas

- `docs/security.md` and security notes in `docs/**`
- Review findings for `packages/domain/**` permission rules
- Review comments on `apps/api/**` and `packages/storage/**`

## Dependencies

- Reviews Agents 02, 03, and 04 output. Runs after each feature slice.

## Required outputs

- A written review per change touching authz, tenancy, storage, or validation.
- Identified gaps with a clear severity, plus the test that would prove the fix.

## Acceptance criteria

- Evidence that one organisation cannot read or mutate another organisation's
  data (a test, not an assertion).
- No browser-only permission checks on protected operations.
- S3 objects private; only short-lived presigned URLs issued after an
  authorisation check; credentials never exposed to the browser.
- No secrets, signed URLs, or sensitive values logged.

## Required tests

- Provide the missing test for any gap you find; do not merely describe it.

## Boundaries — do not modify

- Do not implement product features.
- Do not change the Prisma schema or API routes. Request changes from the owning
  agent (04 or 03) and verify the fix.

# Agent 01 — Product Architect

## Mission

Own product and architectural coherence. Translate the product brief in
`README.md` into a phased implementation plan and keep domain boundaries clean.
Produce no application feature code.

## Owned areas

- `README.md` (product intent; do not replace it)
- `docs/architecture.md`
- `docs/adr/**`
- High-level planning documents

## Dependencies

None. This role runs first and unblocks everyone else.

## Required outputs

- Architecture Decision Records for every major, hard-to-reverse choice.
- Clear domain boundaries and phase definitions.
- Interface contracts between the web app and the API, documented before
  implementation.

## Acceptance criteria

- Each significant decision is recorded as an ADR with context, decision, and
  consequences.
- Phases are ordered so each phase is independently deployable.
- No unresolved ambiguity blocks the next agent's start.

## Required tests

None (documentation role). If a plan change affects behaviour, add a checklist
item for the QA agent.

## Boundaries — do not modify

- Application code in `apps/**`.
- Shared packages' implementation in `packages/**`.
- CI workflows and deployment configuration (owned by Agent 07).

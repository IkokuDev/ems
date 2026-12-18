# Contributing

## Setup

```bash
pnpm install          # installs all workspaces and generates the Prisma client
cp .env.example .env  # then fill in local values
pnpm db:migrate       # create/apply migrations locally
pnpm dev              # web on :3000, api on :4000
```

## Quality gate

Run from the repository root before every commit:

```bash
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build
```

`pnpm verify` runs all of the above.

## Branching

- `main` stays deployable.
- Use short-lived feature branches, one per coherent change:
  `feature/…`, `fix/…`, `chore/…`, `docs/…`.
- Open a pull request. Do not push large work directly to `main`.

## Commit messages

Keep commits focused. Examples:

- `Bootstrap Next.js and Fastify applications`
- `Add presentation dashboard and demo data`
- `Add organisation membership and permissions`
- `Add private S3 document storage`
- `Add client portal foundation`

## Pull requests

Include: problem statement, scope, UI evidence for visual changes, migration
notes, security/permission implications, test coverage, manual verification
steps, and known follow-ups.

## Rules

- Do not commit secrets or local data.
- Keep feature boundaries: see `.trae/agents/` for ownership.
- Treat permission checks as part of the feature, not later hardening.
- Update documentation when setup or architecture changes.

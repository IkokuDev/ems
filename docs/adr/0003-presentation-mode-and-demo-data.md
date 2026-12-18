# ADR 0003 — Presentation mode and safe demo data

- **Status:** Accepted
- **Date:** 2026-12-18
- **Phase:** 1

## Context

The platform must be demonstrable to estate developers, partners, and clients
before every production workflow is implemented. The presentation deployment
must be continuously updatable from GitHub and must never risk real customer
data or production credentials.

## Decision

1. Introduce an explicit environment flag `NEXT_PUBLIC_APP_MODE` with values
   `presentation` and `live` (default `presentation`).
2. In `presentation` mode the web application reads **fictional seeded data**
   and displays a visible banner stating that demo data is in use.
3. Presentation mode must not require production credentials. It should render
   correctly even when the API or database is unavailable.
4. Demo data lives in a dedicated, clearly named module (e.g.
   `packages/domain` demo fixtures or a web-only `demo` module) and is never
   mixed with repository queries.
5. No real customer data, private documents, signed URLs, or secrets are ever
   committed or bundled.

## Consequences

- The Vercel deployment can be shared publicly as a product demonstration.
- Demo and live code paths are explicit rather than implicit, reducing the risk
  of accidentally showing synthetic data in production.
- Phase 1 builds the presentation experience first, exactly as the product
  brief requests.

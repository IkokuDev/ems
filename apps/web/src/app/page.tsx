import { Badge, Button, Card, SectionHeading, StatCard } from "@ems/ui";
import { webEnv } from "@/lib/env";

const CAPABILITIES = [
  {
    title: "Organisations and access",
    description:
      "Teams, roles, project assignments, invitations, and an audit trail of important changes.",
  },
  {
    title: "Project portfolio",
    description:
      "Projects, locations, phases, buildings, units, assets, and a portfolio-level dashboard.",
  },
  {
    title: "Schedule and tasks",
    description: "Milestones, tasks, dependencies, deadlines, delays, and escalation history.",
  },
  {
    title: "Documents and approvals",
    description:
      "Private document storage, version history, approval status, and permissioned sharing.",
  },
  {
    title: "Site updates and reporting",
    description: "Mobile-friendly site updates with photos, weekly and monthly reports.",
  },
  {
    title: "Financial checkpoints",
    description:
      "Approved budgets, commitments, payments, variations, and forecast cost to complete.",
  },
];

const PRINCIPLES = [
  "One record, many views",
  "Evidence over promises",
  "Context before chat",
  "Mobile at the site, structured at head office",
  "Permission by relationship",
];

export default function HomePage() {
  const isPresentation = webEnv.NEXT_PUBLIC_APP_MODE === "presentation";

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-16 px-6 py-16">
      {isPresentation ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong className="font-semibold">Presentation mode.</strong> All figures and records
          shown are safe fictional demo data.
        </div>
      ) : null}

      <header className="flex flex-col gap-6">
        <Badge tone="info">MVP foundation · Phase 0</Badge>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
          Estate Developer–Client Platform
        </h1>
        <p className="max-w-2xl text-lg text-slate-600">
          A multi-tenant development operations platform. Organisation records are entered once and
          presented differently to leadership, project teams, finance, and clients.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button>Open organisation dashboard</Button>
          <Button variant="secondary">View client portal preview</Button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Active projects" value="7" hint="Demo data" />
        <StatCard label="Units under development" value="412" hint="Demo data" />
        <StatCard label="Milestones due this month" value="18" hint="Demo data" />
      </section>

      <section className="flex flex-col gap-6">
        <SectionHeading
          eyebrow="What the platform manages"
          title="One system for the development lifecycle"
          description="Internal organisation records produce the client experience through secure, permissioned views — not a disconnected marketplace."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((capability) => (
            <Card key={capability.title}>
              <h3 className="text-base font-semibold text-slate-900">{capability.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{capability.description}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <SectionHeading
          eyebrow="Development principles"
          title="Built for coordinated delivery"
          description="These principles guide the domain model and every feature added after the foundation."
        />
        <ul className="flex flex-wrap gap-2">
          {PRINCIPLES.map((principle) => (
            <li key={principle}>
              <Badge tone="neutral">{principle}</Badge>
            </li>
          ))}
        </ul>
      </section>

      <footer className="flex flex-col gap-2 border-t border-slate-200 pt-6 text-sm text-slate-500">
        <p>
          API endpoint: <code className="text-slate-700">{webEnv.NEXT_PUBLIC_API_URL}</code>
        </p>
        <p>
          Health check:{" "}
          <a className="underline" href="/api/health">
            /api/health
          </a>
        </p>
      </footer>
    </main>
  );
}

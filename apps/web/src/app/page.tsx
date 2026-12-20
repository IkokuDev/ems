import Link from "next/link";
import { Badge, Card, SectionHeading, StatCard } from "@ems/ui";
import { DemoBanner } from "@/components/demo-banner";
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

const PRESENTATION_VIEWS = [
  {
    href: "/dashboard",
    title: "Organisation dashboard",
    description: "Portfolio health, delivery watchlist, teams, and the latest site activity.",
  },
  {
    href: "/projects",
    title: "Project portfolio",
    description: "Every development with status, health, progress, budget, and next milestone.",
  },
  {
    href: "/projects/prj_marine_drive",
    title: "Project detail",
    description: "Milestones, tasks, dependencies, team, client access, and financial checkpoints.",
  },
  {
    href: "/projects/prj_harbour_view/timeline",
    title: "Project timeline",
    description: "Baseline versus actual dates, dependencies, and a register of every delay.",
  },
  {
    href: "/team",
    title: "Team and responsibility",
    description: "Staff, roles, project assignments, and who owns what.",
  },
  {
    href: "/progress",
    title: "Progress updates",
    description: "Site progress with notes, workforce figures, and site photography.",
  },
  {
    href: "/reports",
    title: "Reports",
    description: "Weekly project reports and monthly portfolio reports with approval status.",
  },
  {
    href: "/projects/prj_marine_drive/client-relations",
    title: "Client journey (internal)",
    description:
      "The twelve-step client journey seen from the developer's side, next to the client portal view.",
  },
  {
    href: "/portal",
    title: "Client portal preview",
    description: "The controlled client view: journey, ledger, documents, issues, and handover.",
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
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
          <Link href="/" className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white"
            >
              ED
            </span>
            <span className="text-sm font-semibold text-slate-900">
              Estate Developer–Client Platform
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {PRESENTATION_VIEWS.slice(0, 6).map((view) => (
              <Link
                key={view.href}
                href={view.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                {view.title.replace(" preview", "").replace(" and responsibility", "")}
              </Link>
            ))}
          </nav>
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Open platform
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-6 py-14">
        {isPresentation ? <DemoBanner /> : null}

        <section className="flex flex-col gap-6">
          <Badge tone="info">Presentation build · Phase 1</Badge>
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
            Run estate development from one structured source of truth
          </h1>
          <p className="max-w-2xl text-lg text-slate-600">
            A multi-tenant development operations platform for estate development organisations and
            their clients. Organisation records are entered once and presented differently to
            leadership, project teams, finance, and clients.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700"
            >
              Open organisation dashboard
            </Link>
            <Link
              href="/portal"
              className="inline-flex items-center rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-slate-900 ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
            >
              View client portal preview
            </Link>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Active projects" value="4" hint="Fictional demo data" />
          <StatCard label="Units under development" value="412" hint="Fictional demo data" />
          <StatCard label="Milestones due this year" value="18" hint="Fictional demo data" />
        </section>

        <section className="flex flex-col gap-6">
          <SectionHeading
            eyebrow="Explore the presentation"
            title="A guided tour of the platform"
            description="Every view below is running on safe fictional demo data. Open any view to see how the organisation's records are presented to different audiences."
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRESENTATION_VIEWS.map((view) => (
              <Link key={view.href} href={view.href} className="group">
                <Card className="flex h-full flex-col gap-2 transition-colors group-hover:border-brand-300">
                  <h3 className="text-base font-semibold text-slate-900 group-hover:text-brand-700">
                    {view.title}
                  </h3>
                  <p className="text-sm text-slate-600">{view.description}</p>
                  <span className="mt-auto pt-2 text-sm font-medium text-brand-700">Open →</span>
                </Card>
              </Link>
            ))}
          </div>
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
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-6 text-sm text-slate-500">
          <p>
            API endpoint: <code className="text-slate-700">{webEnv.NEXT_PUBLIC_API_URL}</code>
          </p>
          <p>
            Health check:{" "}
            <Link className="underline" href="/api/health">
              /api/health
            </Link>
          </p>
          <p>
            All projects, people, units, and financial figures shown in this presentation build are
            fictional demonstration data.
          </p>
        </div>
      </footer>
    </div>
  );
}

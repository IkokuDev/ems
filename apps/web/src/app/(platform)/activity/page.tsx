import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Button,
  Card,
  SectionHeading,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@ems/ui";
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from "@ems/domain";
import type { AuditAction, AuditEntityType } from "@ems/domain";
import { AccessNotice } from "@/components/access-notice";
import { PageHeader } from "@/components/page-header";
import { fetchAuditEvents } from "@/lib/api";
import type { AuditEventFilters } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatDateTime, formatNumber } from "@/lib/format";
import { AUDIT_ACTION_LABELS, AUDIT_ENTITY_TYPE_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";

export const metadata = {
  title: "Activity — Estate Developer–Client Platform",
};

const PAGE_SIZE = 50;
const ENTITY_TYPE_VALUES = Object.values(AUDIT_ENTITY_TYPES);
const ACTION_VALUES = Object.values(AUDIT_ACTIONS);

/**
 * The organisation's activity log: the append-only audit history written
 * whenever a record is created, changed, shared, or has its access altered.
 * The presentation build has no real audit history, so this route sends
 * visitors back to the demo dashboard; only roles holding `audit:read` may
 * see the live trail.
 */
export default function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LiveActivity searchParams={searchParams} />;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function buildHref(filters: AuditEventFilters, offset: number): string {
  const params = new URLSearchParams();
  if (filters.entityType) params.set("entityType", filters.entityType);
  if (filters.action) params.set("action", filters.action);
  if (offset > 0) params.set("offset", String(offset));
  const query = params.toString();
  return query ? `/activity?${query}` : "/activity";
}

/** Renders an event's metadata as a compact key/value line for the log. */
function summariseMetadata(metadata: Record<string, unknown> | null): string {
  if (!metadata) return "—";
  const entries = Object.entries(metadata);
  if (entries.length === 0) return "—";

  return entries.map(([key, value]) => `${key}: ${describeValue(value)}`).join(" · ");
}

function describeValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (Array.isArray(value)) return value.map((entry) => String(entry)).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function actionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action as AuditAction] ?? action;
}

function entityLabel(entityType: string): string {
  return AUDIT_ENTITY_TYPE_LABELS[entityType as AuditEntityType] ?? entityType;
}

async function LiveActivity({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireLiveSession();

  if (!hasPermission(session, "audit:read")) {
    return <AccessNotice scope="the activity log" />;
  }

  const params = await searchParams;
  const entityType = first(params.entityType);
  const action = first(params.action);
  const offset = Math.max(Number(first(params.offset) ?? 0) || 0, 0);

  const filters: AuditEventFilters = { entityType, action, limit: PAGE_SIZE, offset };
  const { events, counts } = await fetchAuditEvents(session, filters);

  const distinctActors = new Set(
    events.map((event) => event.actorUserId).filter((id): id is string => id !== null),
  ).size;
  const latest = events[0] ?? null;
  const windowStart = counts.total === 0 ? 0 : offset + 1;
  const windowEnd = offset + events.length;
  const hasNewer = offset > 0;
  const hasOlder = offset + events.length < counts.total;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Activity"
        title="What changed, and who changed it"
        description="Every action that altered a record is written to an append-only trail, newest first. A record can be edited many times; each change stays here."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Events"
          value={formatNumber(counts.total)}
          hint={entityType || action ? "Matching the current filter" : "Recorded in total"}
        />
        <StatCard label="Shown" value={formatNumber(events.length)} hint="In this view" />
        <StatCard
          label="Actors"
          value={formatNumber(distinctActors)}
          hint="Distinct people on screen"
        />
        <StatCard
          label="Latest"
          value={latest ? formatDateTime(latest.createdAt) : "—"}
          hint={latest ? actionLabel(latest.action) : "Nothing recorded yet"}
        />
      </section>

      <Card>
        <form method="get" className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-slate-700">Entity type</span>
            <select
              name="entityType"
              defaultValue={entityType ?? ""}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="">All entity types</option>
              {ENTITY_TYPE_VALUES.map((value) => (
                <option key={value} value={value}>
                  {entityLabel(value)}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-slate-700">Action</span>
            <select
              name="action"
              defaultValue={action ?? ""}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="">All actions</option>
              {ACTION_VALUES.map((value) => (
                <option key={value} value={value}>
                  {actionLabel(value)}
                </option>
              ))}
            </select>
          </label>

          <div className="flex gap-2">
            <Button type="submit" variant="primary">
              Filter
            </Button>
            <Link
              href="/activity"
              className="inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Clear
            </Link>
          </div>
        </form>
      </Card>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="History"
          title="Recorded events"
          description="Each entry shows what happened, when, which record it touched, and the person responsible. Events are never edited or deleted."
        />

        <Card className="p-0">
          {events.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No activity matches this view.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>When</TableHeaderCell>
                  <TableHeaderCell>Action</TableHeaderCell>
                  <TableHeaderCell>Actor</TableHeaderCell>
                  <TableHeaderCell>Entity</TableHeaderCell>
                  <TableHeaderCell>Details</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {events.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {formatDateTime(event.createdAt)}
                    </TableCell>
                    <TableCell className="text-sm font-medium text-slate-800">
                      {actionLabel(event.action)}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {event.actor ? (event.actor.name ?? event.actor.email) : "System"}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      <span>{entityLabel(event.entityType)}</span>
                      {event.entityId ? (
                        <span className="mt-0.5 block font-mono text-xs text-slate-400">
                          {event.entityId}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {summariseMetadata(event.metadata)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        {events.length > 0 ? (
          <div className="flex items-center justify-between gap-4 text-sm text-slate-600">
            <p>
              Showing {formatNumber(windowStart)}–{formatNumber(windowEnd)} of{" "}
              {formatNumber(counts.total)} events.
            </p>
            <div className="flex gap-2">
              {hasNewer ? (
                <Link
                  href={buildHref({ entityType, action }, Math.max(offset - PAGE_SIZE, 0))}
                  className="rounded-lg px-3 py-1.5 font-medium text-brand-700 hover:bg-brand-50"
                >
                  ← Newer
                </Link>
              ) : null}
              {hasOlder ? (
                <Link
                  href={buildHref({ entityType, action }, offset + PAGE_SIZE)}
                  className="rounded-lg px-3 py-1.5 font-medium text-brand-700 hover:bg-brand-50"
                >
                  Older →
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

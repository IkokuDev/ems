import type { Prisma, PrismaClient } from "@prisma/client";

/**
 * Audit repository. Events are append-only: there is no update or delete here
 * by design. Metadata must never contain secrets or signed URLs.
 */

export interface RecordAuditEventInput {
  organisationId: string;
  actorUserId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
}

export function recordAuditEvent(db: PrismaClient, input: RecordAuditEventInput) {
  return db.auditEvent.create({
    data: {
      organisationId: input.organisationId,
      actorUserId: input.actorUserId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      metadata: input.metadata,
    },
    select: { id: true, createdAt: true },
  });
}

export interface ListAuditEventsFilters {
  entityType?: string;
  action?: string;
  actorUserId?: string;
}

export interface ListAuditEventsOptions extends ListAuditEventsFilters {
  limit?: number;
  offset?: number;
}

export interface AuditEventRecord {
  id: string;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Prisma.JsonValue | null;
  createdAt: Date;
  actor: { id: string; name: string | null; email: string } | null;
}

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

function buildWhere(
  organisationId: string,
  filters: ListAuditEventsFilters,
): Prisma.AuditEventWhereInput {
  return {
    organisationId,
    ...(filters.entityType ? { entityType: filters.entityType } : {}),
    ...(filters.action ? { action: filters.action } : {}),
    ...(filters.actorUserId ? { actorUserId: filters.actorUserId } : {}),
  };
}

/**
 * Read an organisation's audit history, newest first.
 *
 * An event keeps only its actor's user id — there is no relation — so names are
 * resolved with a follow-up lookup. That keeps the history readable even after
 * the actor's membership is removed, which is exactly when an audit trail
 * matters most.
 */
export async function listAuditEvents(
  db: PrismaClient,
  organisationId: string,
  options: ListAuditEventsOptions = {},
): Promise<AuditEventRecord[]> {
  const { limit = DEFAULT_LIMIT, offset = 0, ...filters } = options;

  const events = await db.auditEvent.findMany({
    where: buildWhere(organisationId, filters),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: Math.min(Math.max(limit, 1), MAX_LIMIT),
    skip: Math.max(offset, 0),
  });

  const actorIds = [
    ...new Set(
      events
        .map((event) => event.actorUserId)
        .filter((id): id is string => id !== null && id !== undefined),
    ),
  ];

  const actors = actorIds.length
    ? await db.user.findMany({
        where: { id: { in: actorIds } },
        select: { id: true, name: true, email: true },
      })
    : [];

  const actorsById = new Map(actors.map((actor) => [actor.id, actor]));

  return events.map((event) => ({
    id: event.id,
    actorUserId: event.actorUserId,
    action: event.action,
    entityType: event.entityType,
    entityId: event.entityId,
    metadata: event.metadata,
    createdAt: event.createdAt,
    actor: event.actorUserId ? (actorsById.get(event.actorUserId) ?? null) : null,
  }));
}

export function countAuditEvents(
  db: PrismaClient,
  organisationId: string,
  filters: ListAuditEventsFilters = {},
) {
  return db.auditEvent.count({ where: buildWhere(organisationId, filters) });
}

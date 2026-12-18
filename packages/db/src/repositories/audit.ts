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

export function listAuditEvents(db: PrismaClient, organisationId: string, limit = 50) {
  return db.auditEvent.findMany({
    where: { organisationId },
    orderBy: [{ createdAt: "desc" }],
    take: limit,
  });
}

import type { ClientLifecycleStage, ClientVisibility, Prisma, PrismaClient } from "@prisma/client";

/**
 * Client lifecycle repository: where each client relationship stands, and the
 * append-only history of how it got there.
 *
 * A lifecycle carries `organisationId` directly, so every staff read and write
 * is scoped in one query. The stage lives on the relationship — one per
 * stakeholder — never on the person, so the same person can be a prospect on one
 * project and an owner on another. History rows are insert-only: a stage change
 * is never edited or removed.
 */

const clientLifecycleSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  stakeholderId: true,
  unitId: true,
  currentStage: true,
  stageChangedAt: true,
  summary: true,
  assignedToUserId: true,
  nextAction: true,
  nextActionDue: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true, code: true } },
  stakeholder: { select: { id: true, name: true, email: true, relationship: true } },
  unit: { select: { id: true, name: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ClientLifecycleSelect;

export type ClientLifecycleRecord = Prisma.ClientLifecycleGetPayload<{
  select: typeof clientLifecycleSelect;
}>;

const clientStageHistorySelect = {
  id: true,
  lifecycleId: true,
  previousStage: true,
  newStage: true,
  reason: true,
  note: true,
  visibility: true,
  relatedUnitId: true,
  relatedContractRef: true,
  actorUserId: true,
  auditEventId: true,
  changedAt: true,
  createdAt: true,
  actor: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ClientStageHistorySelect;

export type ClientStageHistoryRecord = Prisma.ClientStageHistoryGetPayload<{
  select: typeof clientStageHistorySelect;
}>;

export interface ClientLifecycleListFilter {
  projectId?: string;
  stage?: ClientLifecycleStage;
}

export function listClientLifecyclesForOrganisation(
  db: PrismaClient,
  organisationId: string,
  filter: ClientLifecycleListFilter = {},
) {
  return db.clientLifecycle.findMany({
    where: {
      organisationId,
      deletedAt: null,
      ...(filter.projectId ? { projectId: filter.projectId } : {}),
      ...(filter.stage ? { currentStage: filter.stage } : {}),
    },
    orderBy: [{ stageChangedAt: "desc" }],
    select: clientLifecycleSelect,
  });
}

export function listClientLifecyclesForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.clientLifecycle.findMany({
    where: { organisationId, projectId, deletedAt: null },
    orderBy: [{ createdAt: "asc" }],
    select: clientLifecycleSelect,
  });
}

export function findOwnedClientLifecycle(
  db: PrismaClient,
  organisationId: string,
  lifecycleId: string,
) {
  return db.clientLifecycle.findFirst({
    where: { id: lifecycleId, organisationId, deletedAt: null },
    select: clientLifecycleSelect,
  });
}

/** The one lifecycle that belongs to a relationship, or `null` if it has none yet. */
export function findClientLifecycleForStakeholder(
  db: PrismaClient,
  organisationId: string,
  stakeholderId: string,
) {
  return db.clientLifecycle.findFirst({
    where: { organisationId, stakeholderId, deletedAt: null },
    select: clientLifecycleSelect,
  });
}

export interface ClientLifecycleCreateInput {
  organisationId: string;
  projectId: string;
  stakeholderId: string;
  unitId?: string | null;
  currentStage?: ClientLifecycleStage;
  stageChangedAt?: Date;
  summary?: string | null;
  assignedToUserId?: string | null;
  nextAction?: string | null;
  nextActionDue?: Date | null;
  createdByUserId?: string | null;
}

export function createClientLifecycle(db: PrismaClient, input: ClientLifecycleCreateInput) {
  return db.clientLifecycle.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      stakeholderId: input.stakeholderId,
      unitId: input.unitId ?? null,
      ...(input.currentStage ? { currentStage: input.currentStage } : {}),
      ...(input.stageChangedAt ? { stageChangedAt: input.stageChangedAt } : {}),
      summary: input.summary ?? null,
      assignedToUserId: input.assignedToUserId ?? null,
      nextAction: input.nextAction ?? null,
      nextActionDue: input.nextActionDue ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: clientLifecycleSelect,
  });
}

export interface ClientLifecycleUpdateInput {
  unitId?: string | null;
  summary?: string | null;
  assignedToUserId?: string | null;
  nextAction?: string | null;
  nextActionDue?: Date | null;
}

export async function updateClientLifecycle(
  db: PrismaClient,
  organisationId: string,
  lifecycleId: string,
  data: ClientLifecycleUpdateInput,
) {
  const owned = await findOwnedClientLifecycle(db, organisationId, lifecycleId);
  if (!owned) {
    return null;
  }

  return db.clientLifecycle.update({
    where: { id: lifecycleId },
    data,
    select: clientLifecycleSelect,
  });
}

export interface ClientStageChangeInput {
  newStage: ClientLifecycleStage;
  reason?: string | null;
  note?: string | null;
  visibility?: ClientVisibility;
  relatedUnitId?: string | null;
  relatedContractRef?: string | null;
  actorUserId?: string | null;
  auditEventId?: string | null;
  at: Date;
}

/**
 * Move a relationship to a new stage and record the move in one transaction, so
 * the current stage and its history can never disagree. The caller validates the
 * transition first; this only refuses a missing lifecycle and a no-op change.
 */
export async function changeClientStage(
  db: PrismaClient,
  organisationId: string,
  lifecycleId: string,
  input: ClientStageChangeInput,
) {
  const owned = await findOwnedClientLifecycle(db, organisationId, lifecycleId);
  if (!owned) {
    return null;
  }

  if (owned.currentStage === input.newStage) {
    return null;
  }

  const [lifecycle, history] = await db.$transaction([
    db.clientLifecycle.update({
      where: { id: lifecycleId },
      data: { currentStage: input.newStage, stageChangedAt: input.at },
      select: clientLifecycleSelect,
    }),
    db.clientStageHistory.create({
      data: {
        lifecycleId,
        previousStage: owned.currentStage,
        newStage: input.newStage,
        reason: input.reason ?? null,
        note: input.note ?? null,
        visibility: input.visibility ?? "INTERNAL",
        relatedUnitId: input.relatedUnitId ?? null,
        relatedContractRef: input.relatedContractRef ?? null,
        actorUserId: input.actorUserId ?? null,
        auditEventId: input.auditEventId ?? null,
        changedAt: input.at,
      },
      select: clientStageHistorySelect,
    }),
  ]);

  return { lifecycle, history };
}

export interface ClientStageHistoryCreateInput {
  lifecycleId: string;
  previousStage?: ClientLifecycleStage | null;
  newStage: ClientLifecycleStage;
  reason?: string | null;
  note?: string | null;
  visibility?: ClientVisibility;
  relatedUnitId?: string | null;
  relatedContractRef?: string | null;
  actorUserId?: string | null;
  auditEventId?: string | null;
  changedAt?: Date;
}

/** Append an initial history row when a lifecycle is first created. */
export function createClientStageHistory(db: PrismaClient, input: ClientStageHistoryCreateInput) {
  return db.clientStageHistory.create({
    data: {
      lifecycleId: input.lifecycleId,
      previousStage: input.previousStage ?? null,
      newStage: input.newStage,
      reason: input.reason ?? null,
      note: input.note ?? null,
      visibility: input.visibility ?? "INTERNAL",
      relatedUnitId: input.relatedUnitId ?? null,
      relatedContractRef: input.relatedContractRef ?? null,
      actorUserId: input.actorUserId ?? null,
      auditEventId: input.auditEventId ?? null,
      ...(input.changedAt ? { changedAt: input.changedAt } : {}),
    },
    select: clientStageHistorySelect,
  });
}

export function listClientStageHistory(db: PrismaClient, lifecycleId: string) {
  return db.clientStageHistory.findMany({
    where: { lifecycleId },
    orderBy: [{ changedAt: "desc" }, { id: "desc" }],
    select: clientStageHistorySelect,
  });
}

/**
 * The stage history a client may see: only changes the organisation marked
 * CLIENT. Internal reasoning stays internal.
 */
export function listClientVisibleStageHistory(db: PrismaClient, lifecycleId: string) {
  return db.clientStageHistory.findMany({
    where: { lifecycleId, visibility: "CLIENT" },
    orderBy: [{ changedAt: "desc" }, { id: "desc" }],
    select: clientStageHistorySelect,
  });
}

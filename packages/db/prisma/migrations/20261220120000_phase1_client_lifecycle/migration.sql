-- Phase 1 — client lifecycle, actions, communication, notifications, document
-- requests, and client decisions.
--
-- Additive only: new enum types, new tables, new indexes, and new foreign keys.
-- No existing table, column, or row is altered or removed. A safe, idempotent
-- backfill gives every existing stakeholder relationship a lifecycle record at a
-- sensible initial stage without changing any existing portal output.

-- CreateEnum
CREATE TYPE "ClientLifecycleStage" AS ENUM ('LEAD', 'QUALIFIED', 'SITE_VISIT_PLANNED', 'SITE_VISITED', 'PROPOSAL_SENT', 'RESERVED', 'ALLOCATED', 'CONTRACT_PENDING', 'CONTRACTED', 'IN_PROGRESS', 'READY_FOR_INSPECTION', 'INSPECTION_IN_PROGRESS', 'READY_FOR_HANDOVER', 'HANDED_OVER', 'DEFECTS_PERIOD', 'ACTIVE_OWNER', 'RESIDENT', 'CLOSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ClientVisibility" AS ENUM ('INTERNAL', 'CLIENT');

-- CreateEnum
CREATE TYPE "ClientActionType" AS ENUM ('DOCUMENT_UPLOAD', 'DOCUMENT_ACKNOWLEDGE', 'PAYMENT_DUE', 'DECISION_RESPONSE', 'INSPECTION_SCHEDULE', 'SNAG_CONFIRM', 'HANDOVER_STEP', 'QUESTION_RESPONSE', 'OTHER');

-- CreateEnum
CREATE TYPE "ClientActionStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'COMPLETE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ClientCommunicationCategory" AS ENUM ('MILESTONE', 'PROGRESS', 'DELAY', 'RESERVATION', 'PAYMENT', 'DOCUMENT', 'INSPECTION', 'HANDOVER', 'DECISION', 'ANNOUNCEMENT', 'ISSUE', 'GENERAL');

-- CreateEnum
CREATE TYPE "ClientCommunicationChannel" AS ENUM ('PORTAL', 'EMAIL', 'SMS', 'WHATSAPP', 'PHONE', 'MEETING', 'OTHER');

-- CreateEnum
CREATE TYPE "ClientCommunicationStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'APPROVED', 'SHARED', 'REVOKED');

-- CreateEnum
CREATE TYPE "DelayReasonCategory" AS ENUM ('WEATHER', 'MATERIALS', 'LABOUR', 'APPROVALS', 'FUNDING', 'DESIGN', 'CLIENT_REQUEST', 'CONTRACTOR', 'SITE', 'OTHER');

-- CreateEnum
CREATE TYPE "ClientNotificationType" AS ENUM ('ACTION_ASSIGNED', 'ACTION_DUE', 'COMMUNICATION_SHARED', 'STAGE_CHANGED', 'DOCUMENT_REQUESTED', 'DECISION_REQUESTED', 'ISSUE_RESPONDED', 'OTHER');

-- CreateEnum
CREATE TYPE "NotificationDeliveryState" AS ENUM ('PENDING', 'SENT', 'FAILED', 'NOT_APPLICABLE');

-- CreateEnum
CREATE TYPE "DocumentRequestStatus" AS ENUM ('REQUESTED', 'SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ClientDecisionType" AS ENUM ('FINISH_SELECTION', 'SPECIFICATION', 'UPGRADE', 'LAYOUT', 'CLIENT_VARIATION', 'DEVELOPER_NOTICE', 'OTHER');

-- CreateEnum
CREATE TYPE "ClientDecisionStatus" AS ENUM ('DRAFT', 'AWAITING_RESPONSE', 'APPROVED', 'REJECTED', 'EXPIRED', 'WITHDRAWN');

-- CreateTable
CREATE TABLE "client_lifecycles" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "stakeholderId" TEXT NOT NULL,
    "unitId" TEXT,
    "currentStage" "ClientLifecycleStage" NOT NULL DEFAULT 'LEAD',
    "stageChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "summary" TEXT,
    "assignedToUserId" TEXT,
    "nextAction" TEXT,
    "nextActionDue" DATE,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "client_lifecycles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "client_stage_history" (
    "id" TEXT NOT NULL,
    "lifecycleId" TEXT NOT NULL,
    "previousStage" "ClientLifecycleStage",
    "newStage" "ClientLifecycleStage" NOT NULL,
    "reason" TEXT,
    "note" TEXT,
    "visibility" "ClientVisibility" NOT NULL DEFAULT 'INTERNAL',
    "relatedUnitId" TEXT,
    "relatedContractRef" TEXT,
    "actorUserId" TEXT,
    "auditEventId" TEXT,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "client_stage_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "client_actions" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "stakeholderId" TEXT NOT NULL,
    "lifecycleId" TEXT,
    "type" "ClientActionType" NOT NULL DEFAULT 'OTHER',
    "title" TEXT NOT NULL,
    "description" TEXT,
    "dueDate" DATE,
    "status" "ClientActionStatus" NOT NULL DEFAULT 'OPEN',
    "visibility" "ClientVisibility" NOT NULL DEFAULT 'CLIENT',
    "relatedEntityType" TEXT,
    "relatedEntityId" TEXT,
    "completedAt" TIMESTAMP(3),
    "completedByUserId" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "client_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "client_communications" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "stakeholderId" TEXT NOT NULL,
    "lifecycleId" TEXT,
    "category" "ClientCommunicationCategory" NOT NULL DEFAULT 'GENERAL',
    "channel" "ClientCommunicationChannel" NOT NULL DEFAULT 'PORTAL',
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" "ClientCommunicationStatus" NOT NULL DEFAULT 'DRAFT',
    "visibility" "ClientVisibility" NOT NULL DEFAULT 'INTERNAL',
    "requiresAcknowledgement" BOOLEAN NOT NULL DEFAULT false,
    "acknowledgedAt" TIMESTAMP(3),
    "acknowledgedByUserId" TEXT,
    "supersedesCommunicationId" TEXT,
    "originalCommitmentDate" DATE,
    "revisedCommitmentDate" DATE,
    "delayReason" "DelayReasonCategory",
    "approvedByUserId" TEXT,
    "approvedAt" TIMESTAMP(3),
    "sharedByUserId" TEXT,
    "sharedAt" TIMESTAMP(3),
    "revokedByUserId" TEXT,
    "revokedAt" TIMESTAMP(3),
    "externalRef" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "client_communications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "client_notifications" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "recipientUserId" TEXT NOT NULL,
    "projectId" TEXT,
    "unitId" TEXT,
    "lifecycleId" TEXT,
    "communicationId" TEXT,
    "actionId" TEXT,
    "type" "ClientNotificationType" NOT NULL DEFAULT 'OTHER',
    "title" TEXT NOT NULL,
    "body" TEXT,
    "readAt" TIMESTAMP(3),
    "deliveryState" "NotificationDeliveryState" NOT NULL DEFAULT 'NOT_APPLICABLE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "client_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_requests" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "stakeholderId" TEXT NOT NULL,
    "lifecycleId" TEXT,
    "documentId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" "DocumentCategory",
    "status" "DocumentRequestStatus" NOT NULL DEFAULT 'REQUESTED',
    "dueDate" DATE,
    "requestedByUserId" TEXT,
    "respondedByUserId" TEXT,
    "respondedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "document_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "client_decisions" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "stakeholderId" TEXT NOT NULL,
    "lifecycleId" TEXT,
    "variationId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "type" "ClientDecisionType" NOT NULL DEFAULT 'OTHER',
    "status" "ClientDecisionStatus" NOT NULL DEFAULT 'DRAFT',
    "visibility" "ClientVisibility" NOT NULL DEFAULT 'INTERNAL',
    "costImpact" DECIMAL(18,2),
    "scheduleImpactDays" INTEGER,
    "expiresAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "respondedByUserId" TEXT,
    "decisionNote" TEXT,
    "approvedByUserId" TEXT,
    "approvedAt" TIMESTAMP(3),
    "sharedAt" TIMESTAMP(3),
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "client_decisions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "client_lifecycles_stakeholderId_key" ON "client_lifecycles"("stakeholderId");

-- CreateIndex
CREATE INDEX "client_lifecycles_organisationId_deletedAt_idx" ON "client_lifecycles"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "client_lifecycles_projectId_deletedAt_idx" ON "client_lifecycles"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "client_lifecycles_projectId_currentStage_idx" ON "client_lifecycles"("projectId", "currentStage");

-- CreateIndex
CREATE INDEX "client_stage_history_lifecycleId_changedAt_idx" ON "client_stage_history"("lifecycleId", "changedAt");

-- CreateIndex
CREATE INDEX "client_actions_organisationId_deletedAt_idx" ON "client_actions"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "client_actions_projectId_deletedAt_idx" ON "client_actions"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "client_actions_stakeholderId_status_idx" ON "client_actions"("stakeholderId", "status");

-- CreateIndex
CREATE INDEX "client_communications_organisationId_deletedAt_idx" ON "client_communications"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "client_communications_projectId_deletedAt_idx" ON "client_communications"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "client_communications_stakeholderId_status_idx" ON "client_communications"("stakeholderId", "status");

-- CreateIndex
CREATE INDEX "client_communications_projectId_category_idx" ON "client_communications"("projectId", "category");

-- CreateIndex
CREATE INDEX "client_notifications_recipientUserId_readAt_idx" ON "client_notifications"("recipientUserId", "readAt");

-- CreateIndex
CREATE INDEX "client_notifications_organisationId_createdAt_idx" ON "client_notifications"("organisationId", "createdAt");

-- CreateIndex
CREATE INDEX "document_requests_organisationId_deletedAt_idx" ON "document_requests"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "document_requests_projectId_deletedAt_idx" ON "document_requests"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "document_requests_stakeholderId_status_idx" ON "document_requests"("stakeholderId", "status");

-- CreateIndex
CREATE INDEX "client_decisions_organisationId_deletedAt_idx" ON "client_decisions"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "client_decisions_projectId_deletedAt_idx" ON "client_decisions"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "client_decisions_stakeholderId_status_idx" ON "client_decisions"("stakeholderId", "status");

-- AddForeignKey
ALTER TABLE "client_lifecycles" ADD CONSTRAINT "client_lifecycles_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_lifecycles" ADD CONSTRAINT "client_lifecycles_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_lifecycles" ADD CONSTRAINT "client_lifecycles_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_lifecycles" ADD CONSTRAINT "client_lifecycles_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_lifecycles" ADD CONSTRAINT "client_lifecycles_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_lifecycles" ADD CONSTRAINT "client_lifecycles_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_stage_history" ADD CONSTRAINT "client_stage_history_lifecycleId_fkey" FOREIGN KEY ("lifecycleId") REFERENCES "client_lifecycles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_stage_history" ADD CONSTRAINT "client_stage_history_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_actions" ADD CONSTRAINT "client_actions_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_actions" ADD CONSTRAINT "client_actions_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_actions" ADD CONSTRAINT "client_actions_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_actions" ADD CONSTRAINT "client_actions_lifecycleId_fkey" FOREIGN KEY ("lifecycleId") REFERENCES "client_lifecycles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_actions" ADD CONSTRAINT "client_actions_completedByUserId_fkey" FOREIGN KEY ("completedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_actions" ADD CONSTRAINT "client_actions_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_communications" ADD CONSTRAINT "client_communications_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_communications" ADD CONSTRAINT "client_communications_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_communications" ADD CONSTRAINT "client_communications_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_communications" ADD CONSTRAINT "client_communications_lifecycleId_fkey" FOREIGN KEY ("lifecycleId") REFERENCES "client_lifecycles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_communications" ADD CONSTRAINT "client_communications_supersedesCommunicationId_fkey" FOREIGN KEY ("supersedesCommunicationId") REFERENCES "client_communications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_communications" ADD CONSTRAINT "client_communications_acknowledgedByUserId_fkey" FOREIGN KEY ("acknowledgedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_communications" ADD CONSTRAINT "client_communications_approvedByUserId_fkey" FOREIGN KEY ("approvedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_communications" ADD CONSTRAINT "client_communications_sharedByUserId_fkey" FOREIGN KEY ("sharedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_communications" ADD CONSTRAINT "client_communications_revokedByUserId_fkey" FOREIGN KEY ("revokedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_communications" ADD CONSTRAINT "client_communications_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_notifications" ADD CONSTRAINT "client_notifications_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_notifications" ADD CONSTRAINT "client_notifications_recipientUserId_fkey" FOREIGN KEY ("recipientUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_notifications" ADD CONSTRAINT "client_notifications_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_notifications" ADD CONSTRAINT "client_notifications_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_notifications" ADD CONSTRAINT "client_notifications_lifecycleId_fkey" FOREIGN KEY ("lifecycleId") REFERENCES "client_lifecycles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_notifications" ADD CONSTRAINT "client_notifications_communicationId_fkey" FOREIGN KEY ("communicationId") REFERENCES "client_communications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_notifications" ADD CONSTRAINT "client_notifications_actionId_fkey" FOREIGN KEY ("actionId") REFERENCES "client_actions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_requests" ADD CONSTRAINT "document_requests_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_requests" ADD CONSTRAINT "document_requests_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_requests" ADD CONSTRAINT "document_requests_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_requests" ADD CONSTRAINT "document_requests_lifecycleId_fkey" FOREIGN KEY ("lifecycleId") REFERENCES "client_lifecycles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_requests" ADD CONSTRAINT "document_requests_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_requests" ADD CONSTRAINT "document_requests_requestedByUserId_fkey" FOREIGN KEY ("requestedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_requests" ADD CONSTRAINT "document_requests_respondedByUserId_fkey" FOREIGN KEY ("respondedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_decisions" ADD CONSTRAINT "client_decisions_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_decisions" ADD CONSTRAINT "client_decisions_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_decisions" ADD CONSTRAINT "client_decisions_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_decisions" ADD CONSTRAINT "client_decisions_lifecycleId_fkey" FOREIGN KEY ("lifecycleId") REFERENCES "client_lifecycles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_decisions" ADD CONSTRAINT "client_decisions_variationId_fkey" FOREIGN KEY ("variationId") REFERENCES "variations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_decisions" ADD CONSTRAINT "client_decisions_respondedByUserId_fkey" FOREIGN KEY ("respondedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_decisions" ADD CONSTRAINT "client_decisions_approvedByUserId_fkey" FOREIGN KEY ("approvedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_decisions" ADD CONSTRAINT "client_decisions_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill. Every existing live stakeholder relationship gets one lifecycle
-- record. A relationship that already grants portal access is treated as an
-- active contract (CONTRACTED); every other existing relationship starts at the
-- beginning of the journey (LEAD). This changes no existing column and no
-- existing portal output, and is written so it can never duplicate a record.

-- Backfill: one lifecycle per existing stakeholder that has none.
INSERT INTO "client_lifecycles" (
    "id", "organisationId", "projectId", "stakeholderId", "unitId",
    "currentStage", "stageChangedAt", "createdAt", "updatedAt"
)
SELECT
    gen_random_uuid()::text,
    s."organisationId",
    s."projectId",
    s."id",
    s."unitId",
    CASE
        WHEN s."accessGrantedAt" IS NOT NULL THEN 'CONTRACTED'::"ClientLifecycleStage"
        ELSE 'LEAD'::"ClientLifecycleStage"
    END,
    COALESCE(s."accessGrantedAt", s."createdAt"),
    now(),
    now()
FROM "stakeholders" s
WHERE s."deletedAt" IS NULL
  AND NOT EXISTS (
      SELECT 1 FROM "client_lifecycles" l WHERE l."stakeholderId" = s."id"
  );

-- Backfill: an initial, internal stage-history row for any lifecycle without one.
INSERT INTO "client_stage_history" (
    "id", "lifecycleId", "previousStage", "newStage", "reason", "visibility", "changedAt", "createdAt"
)
SELECT
    gen_random_uuid()::text,
    l."id",
    NULL,
    l."currentStage",
    'Initial stage assigned when the client lifecycle was introduced.',
    'INTERNAL'::"ClientVisibility",
    l."stageChangedAt",
    now()
FROM "client_lifecycles" l
WHERE NOT EXISTS (
    SELECT 1 FROM "client_stage_history" h WHERE h."lifecycleId" = l."id"
);

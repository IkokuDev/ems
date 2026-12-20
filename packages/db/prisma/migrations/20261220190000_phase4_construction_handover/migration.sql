-- Phase 4 — construction participation, inspections, and handover.
-- Additive only: three new enums, three new tables (snags, handover
-- appointments, access devices), and new columns on inspections and milestones.
-- No existing table, column, or constraint is changed destructively.

-- CreateEnum
CREATE TYPE "SnagStatus" AS ENUM ('OPEN', 'RESOLVED', 'CONFIRMED', 'REOPENED');

-- CreateEnum
CREATE TYPE "HandoverAppointmentStatus" AS ENUM ('SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "AccessDeviceKind" AS ENUM ('KEY', 'FOB', 'CARD', 'CODE', 'REMOTE', 'OTHER');

-- AlterTable
ALTER TABLE "inspections" ADD COLUMN     "clientConfirmedAt" TIMESTAMP(3),
ADD COLUMN     "clientConfirmedByUserId" TEXT,
ADD COLUMN     "clientRequestedReinspectionAt" TIMESTAMP(3),
ADD COLUMN     "reinspectionOfId" TEXT;

-- AlterTable
ALTER TABLE "milestones" ADD COLUMN     "clientVisible" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "originalPlannedDate" DATE;

-- CreateTable
CREATE TABLE "snags" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "inspectionId" TEXT,
    "unitId" TEXT,
    "stakeholderId" TEXT,
    "sequence" INTEGER NOT NULL DEFAULT 1,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "location" TEXT,
    "status" "SnagStatus" NOT NULL DEFAULT 'OPEN',
    "raisedByClient" BOOLEAN NOT NULL DEFAULT false,
    "raisedByUserId" TEXT,
    "resolvedByUserId" TEXT,
    "resolutionNote" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "confirmedByUserId" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "reopenedAt" TIMESTAMP(3),
    "reopenNote" TEXT,
    "evidenceDocumentId" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "snags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "handover_appointments" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "stakeholderId" TEXT,
    "unitId" TEXT,
    "status" "HandoverAppointmentStatus" NOT NULL DEFAULT 'SCHEDULED',
    "scheduledFor" DATE,
    "location" TEXT,
    "notes" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "confirmedByUserId" TEXT,
    "acceptedAt" TIMESTAMP(3),
    "acceptedByUserId" TEXT,
    "exceptionNote" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "handover_appointments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access_devices" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "unitId" TEXT,
    "stakeholderId" TEXT,
    "label" TEXT NOT NULL,
    "kind" "AccessDeviceKind" NOT NULL DEFAULT 'KEY',
    "reference" TEXT,
    "issuedAt" TIMESTAMP(3),
    "issuedByUserId" TEXT,
    "returnedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "access_devices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "snags_projectId_deletedAt_idx" ON "snags"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "snags_inspectionId_idx" ON "snags"("inspectionId");

-- CreateIndex
CREATE INDEX "snags_unitId_idx" ON "snags"("unitId");

-- CreateIndex
CREATE INDEX "snags_stakeholderId_idx" ON "snags"("stakeholderId");

-- CreateIndex
CREATE INDEX "handover_appointments_projectId_deletedAt_idx" ON "handover_appointments"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "handover_appointments_stakeholderId_idx" ON "handover_appointments"("stakeholderId");

-- CreateIndex
CREATE INDEX "handover_appointments_unitId_idx" ON "handover_appointments"("unitId");

-- CreateIndex
CREATE INDEX "access_devices_projectId_deletedAt_idx" ON "access_devices"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "access_devices_stakeholderId_idx" ON "access_devices"("stakeholderId");

-- CreateIndex
CREATE INDEX "access_devices_unitId_idx" ON "access_devices"("unitId");

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_clientConfirmedByUserId_fkey" FOREIGN KEY ("clientConfirmedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_reinspectionOfId_fkey" FOREIGN KEY ("reinspectionOfId") REFERENCES "inspections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snags" ADD CONSTRAINT "snags_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snags" ADD CONSTRAINT "snags_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "inspections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snags" ADD CONSTRAINT "snags_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snags" ADD CONSTRAINT "snags_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snags" ADD CONSTRAINT "snags_raisedByUserId_fkey" FOREIGN KEY ("raisedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snags" ADD CONSTRAINT "snags_resolvedByUserId_fkey" FOREIGN KEY ("resolvedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snags" ADD CONSTRAINT "snags_confirmedByUserId_fkey" FOREIGN KEY ("confirmedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snags" ADD CONSTRAINT "snags_evidenceDocumentId_fkey" FOREIGN KEY ("evidenceDocumentId") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snags" ADD CONSTRAINT "snags_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "handover_appointments" ADD CONSTRAINT "handover_appointments_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "handover_appointments" ADD CONSTRAINT "handover_appointments_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "handover_appointments" ADD CONSTRAINT "handover_appointments_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "handover_appointments" ADD CONSTRAINT "handover_appointments_confirmedByUserId_fkey" FOREIGN KEY ("confirmedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "handover_appointments" ADD CONSTRAINT "handover_appointments_acceptedByUserId_fkey" FOREIGN KEY ("acceptedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_devices" ADD CONSTRAINT "access_devices_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_devices" ADD CONSTRAINT "access_devices_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_devices" ADD CONSTRAINT "access_devices_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_devices" ADD CONSTRAINT "access_devices_issuedByUserId_fkey" FOREIGN KEY ("issuedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

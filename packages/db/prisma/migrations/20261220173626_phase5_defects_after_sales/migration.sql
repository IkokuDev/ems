-- CreateEnum
CREATE TYPE "DefectStatus" AS ENUM ('REPORTED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED', 'CONFIRMED', 'REOPENED', 'ESCALATED', 'CLOSED');

-- CreateEnum
CREATE TYPE "DefectCategory" AS ENUM ('STRUCTURAL', 'MEP', 'FINISHING', 'WATERPROOFING', 'DOORS_WINDOWS', 'ELECTRICAL', 'PLUMBING', 'EXTERNAL', 'OTHER');

-- CreateEnum
CREATE TYPE "DefectSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "WarrantyKind" AS ENUM ('STRUCTURAL', 'MEP', 'FINISHING', 'COMPREHENSIVE', 'OTHER');

-- CreateTable
CREATE TABLE "warranty_periods" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "unitId" TEXT,
    "stakeholderId" TEXT,
    "label" TEXT NOT NULL,
    "kind" "WarrantyKind" NOT NULL DEFAULT 'COMPREHENSIVE',
    "startDate" DATE,
    "endDate" DATE,
    "notes" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "warranty_periods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "defect_cases" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "unitId" TEXT,
    "stakeholderId" TEXT,
    "warrantyId" TEXT,
    "reference" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "location" TEXT,
    "category" "DefectCategory" NOT NULL DEFAULT 'OTHER',
    "severity" "DefectSeverity" NOT NULL DEFAULT 'MEDIUM',
    "status" "DefectStatus" NOT NULL DEFAULT 'REPORTED',
    "raisedByClient" BOOLEAN NOT NULL DEFAULT false,
    "raisedByUserId" TEXT,
    "assignedToUserId" TEXT,
    "respondedByUserId" TEXT,
    "responseNote" TEXT,
    "respondedAt" TIMESTAMP(3),
    "resolvedByUserId" TEXT,
    "resolutionNote" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "confirmedByUserId" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "reopenedAt" TIMESTAMP(3),
    "reopenNote" TEXT,
    "escalatedAt" TIMESTAMP(3),
    "escalationNote" TEXT,
    "closedAt" TIMESTAMP(3),
    "evidenceDocumentId" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "defect_cases_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "warranty_periods_projectId_deletedAt_idx" ON "warranty_periods"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "warranty_periods_unitId_idx" ON "warranty_periods"("unitId");

-- CreateIndex
CREATE INDEX "warranty_periods_stakeholderId_idx" ON "warranty_periods"("stakeholderId");

-- CreateIndex
CREATE INDEX "defect_cases_projectId_deletedAt_idx" ON "defect_cases"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "defect_cases_unitId_idx" ON "defect_cases"("unitId");

-- CreateIndex
CREATE INDEX "defect_cases_stakeholderId_idx" ON "defect_cases"("stakeholderId");

-- CreateIndex
CREATE INDEX "defect_cases_projectId_status_idx" ON "defect_cases"("projectId", "status");

-- AddForeignKey
ALTER TABLE "warranty_periods" ADD CONSTRAINT "warranty_periods_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warranty_periods" ADD CONSTRAINT "warranty_periods_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warranty_periods" ADD CONSTRAINT "warranty_periods_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warranty_periods" ADD CONSTRAINT "warranty_periods_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defect_cases" ADD CONSTRAINT "defect_cases_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defect_cases" ADD CONSTRAINT "defect_cases_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defect_cases" ADD CONSTRAINT "defect_cases_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defect_cases" ADD CONSTRAINT "defect_cases_warrantyId_fkey" FOREIGN KEY ("warrantyId") REFERENCES "warranty_periods"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defect_cases" ADD CONSTRAINT "defect_cases_raisedByUserId_fkey" FOREIGN KEY ("raisedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defect_cases" ADD CONSTRAINT "defect_cases_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defect_cases" ADD CONSTRAINT "defect_cases_respondedByUserId_fkey" FOREIGN KEY ("respondedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defect_cases" ADD CONSTRAINT "defect_cases_resolvedByUserId_fkey" FOREIGN KEY ("resolvedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defect_cases" ADD CONSTRAINT "defect_cases_confirmedByUserId_fkey" FOREIGN KEY ("confirmedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defect_cases" ADD CONSTRAINT "defect_cases_evidenceDocumentId_fkey" FOREIGN KEY ("evidenceDocumentId") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defect_cases" ADD CONSTRAINT "defect_cases_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateEnum
CREATE TYPE "StakeholderRelationship" AS ENUM ('HOMEOWNER', 'OFF_PLAN_BUYER', 'INVESTOR', 'CORPORATE_BUYER', 'LANDOWNER', 'DEVELOPMENT_PARTNER', 'GOVERNMENT_PARTNER', 'CONTRACTOR', 'CONSULTANT', 'AGENT', 'OTHER');

-- CreateEnum
CREATE TYPE "ClientIssueCategory" AS ENUM ('QUESTION', 'REQUEST', 'DEFECT', 'COMPLAINT');

-- CreateEnum
CREATE TYPE "ClientIssueStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "InspectionType" AS ENUM ('STRUCTURAL', 'MEP', 'SNAGGING', 'PRE_HANDOVER', 'FINAL');

-- CreateEnum
CREATE TYPE "InspectionStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'COMPLETED_WITH_SNAGS', 'CANCELLED');

-- CreateEnum
CREATE TYPE "HandoverStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETE', 'NOT_APPLICABLE');

-- CreateTable
CREATE TABLE "stakeholders" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "unitId" TEXT,
    "userId" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "relationship" "StakeholderRelationship" NOT NULL DEFAULT 'HOMEOWNER',
    "notes" TEXT,
    "accessGrantedAt" TIMESTAMP(3),
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "stakeholders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "client_issues" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "stakeholderId" TEXT NOT NULL,
    "authorUserId" TEXT,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "category" "ClientIssueCategory" NOT NULL DEFAULT 'QUESTION',
    "status" "ClientIssueStatus" NOT NULL DEFAULT 'OPEN',
    "response" TEXT,
    "respondedByUserId" TEXT,
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "client_issues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspections" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "unitId" TEXT,
    "stakeholderId" TEXT,
    "inspectionType" "InspectionType" NOT NULL DEFAULT 'SNAGGING',
    "status" "InspectionStatus" NOT NULL DEFAULT 'SCHEDULED',
    "scheduledFor" DATE,
    "completedAt" TIMESTAMP(3),
    "inspectorUserId" TEXT,
    "inspectorName" TEXT,
    "findings" TEXT,
    "openSnags" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "inspections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "handover_items" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "stakeholderId" TEXT,
    "label" TEXT NOT NULL,
    "owner" TEXT,
    "status" "HandoverStatus" NOT NULL DEFAULT 'PENDING',
    "sequence" INTEGER NOT NULL DEFAULT 1,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "handover_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stakeholders_organisationId_deletedAt_idx" ON "stakeholders"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "stakeholders_projectId_deletedAt_idx" ON "stakeholders"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "stakeholders_email_idx" ON "stakeholders"("email");

-- CreateIndex
CREATE INDEX "stakeholders_userId_idx" ON "stakeholders"("userId");

-- CreateIndex
CREATE INDEX "client_issues_projectId_deletedAt_idx" ON "client_issues"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "client_issues_stakeholderId_deletedAt_idx" ON "client_issues"("stakeholderId", "deletedAt");

-- CreateIndex
CREATE INDEX "client_issues_projectId_status_idx" ON "client_issues"("projectId", "status");

-- CreateIndex
CREATE INDEX "inspections_projectId_deletedAt_idx" ON "inspections"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "inspections_stakeholderId_idx" ON "inspections"("stakeholderId");

-- CreateIndex
CREATE INDEX "handover_items_projectId_deletedAt_idx" ON "handover_items"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "handover_items_stakeholderId_idx" ON "handover_items"("stakeholderId");

-- AddForeignKey
ALTER TABLE "stakeholders" ADD CONSTRAINT "stakeholders_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stakeholders" ADD CONSTRAINT "stakeholders_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stakeholders" ADD CONSTRAINT "stakeholders_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stakeholders" ADD CONSTRAINT "stakeholders_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stakeholders" ADD CONSTRAINT "stakeholders_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_issues" ADD CONSTRAINT "client_issues_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_issues" ADD CONSTRAINT "client_issues_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_issues" ADD CONSTRAINT "client_issues_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_issues" ADD CONSTRAINT "client_issues_respondedByUserId_fkey" FOREIGN KEY ("respondedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_inspectorUserId_fkey" FOREIGN KEY ("inspectorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "handover_items" ADD CONSTRAINT "handover_items_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "handover_items" ADD CONSTRAINT "handover_items_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

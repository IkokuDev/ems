-- CreateEnum
CREATE TYPE "EstateAssetCategory" AS ENUM ('AMENITY', 'UTILITY', 'ROAD', 'LANDSCAPE', 'SECURITY', 'COMMUNAL_BUILDING', 'DRAINAGE', 'OTHER');

-- CreateEnum
CREATE TYPE "EstateAssetStatus" AS ENUM ('PLANNED', 'ACTIVE', 'MAINTENANCE', 'RETIRED');

-- CreateEnum
CREATE TYPE "OccupancyStatus" AS ENUM ('OWNER_OCCUPIER', 'TENANT', 'VACANT', 'ABSENTEE_OWNER', 'OTHER');

-- CreateEnum
CREATE TYPE "ServiceRequestCategory" AS ENUM ('PLUMBING', 'ELECTRICAL', 'CLEANING', 'SECURITY', 'LANDSCAPING', 'WASTE', 'COMMON_AREA_REPAIR', 'UTILITIES', 'OTHER');

-- CreateEnum
CREATE TYPE "ServiceRequestPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "ServiceRequestStatus" AS ENUM ('SUBMITTED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "EstateAnnouncementCategory" AS ENUM ('GENERAL', 'MAINTENANCE', 'UTILITY_OUTAGE', 'SECURITY', 'EVENT', 'FEE', 'OTHER');

-- CreateEnum
CREATE TYPE "EstateAnnouncementStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ServiceChargeStatus" AS ENUM ('DRAFT', 'ISSUED', 'PAID', 'VOID');

-- CreateEnum
CREATE TYPE "ManagementTransferType" AS ENUM ('DEVELOPER_TO_ASSOCIATION', 'DEVELOPER_TO_MANAGER', 'ASSOCIATION_TO_MANAGER', 'MANAGER_TO_MANAGER', 'OTHER');

-- CreateEnum
CREATE TYPE "ManagementTransferStatus" AS ENUM ('DRAFT', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ManagementTransferItemStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETE', 'NOT_APPLICABLE');

-- AlterTable
ALTER TABLE "stakeholders" ADD COLUMN     "occupancyStatus" "OccupancyStatus";

-- CreateTable
CREATE TABLE "estate_assets" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "buildingId" TEXT,
    "unitId" TEXT,
    "name" TEXT NOT NULL,
    "category" "EstateAssetCategory" NOT NULL DEFAULT 'OTHER',
    "status" "EstateAssetStatus" NOT NULL DEFAULT 'PLANNED',
    "location" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "notes" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "estate_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_requests" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "unitId" TEXT,
    "estateAssetId" TEXT,
    "stakeholderId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" "ServiceRequestCategory" NOT NULL DEFAULT 'OTHER',
    "priority" "ServiceRequestPriority" NOT NULL DEFAULT 'MEDIUM',
    "status" "ServiceRequestStatus" NOT NULL DEFAULT 'SUBMITTED',
    "raisedByUserId" TEXT,
    "assignedToUserId" TEXT,
    "acknowledgedAt" TIMESTAMP(3),
    "acknowledgedByUserId" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolvedByUserId" TEXT,
    "resolutionNote" TEXT,
    "closedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancellationReason" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "service_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "estate_announcements" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "category" "EstateAnnouncementCategory" NOT NULL DEFAULT 'GENERAL',
    "status" "EstateAnnouncementStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "publishedByUserId" TEXT,
    "archivedAt" TIMESTAMP(3),
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "estate_announcements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_charge_statements" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "unitId" TEXT,
    "stakeholderId" TEXT,
    "periodLabel" TEXT NOT NULL,
    "amount" DECIMAL(18,2),
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "dueDate" DATE,
    "status" "ServiceChargeStatus" NOT NULL DEFAULT 'DRAFT',
    "issuedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "service_charge_statements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management_transfers" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "type" "ManagementTransferType" NOT NULL DEFAULT 'DEVELOPER_TO_ASSOCIATION',
    "status" "ManagementTransferStatus" NOT NULL DEFAULT 'DRAFT',
    "fromPartyName" TEXT NOT NULL,
    "toPartyName" TEXT NOT NULL,
    "effectiveDate" DATE,
    "notes" TEXT,
    "completedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancellationReason" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "management_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "management_transfer_items" (
    "id" TEXT NOT NULL,
    "transferId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "status" "ManagementTransferItemStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "sequence" INTEGER NOT NULL DEFAULT 1,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "management_transfer_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "estate_assets_projectId_deletedAt_idx" ON "estate_assets"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "estate_assets_buildingId_idx" ON "estate_assets"("buildingId");

-- CreateIndex
CREATE INDEX "estate_assets_unitId_idx" ON "estate_assets"("unitId");

-- CreateIndex
CREATE INDEX "service_requests_projectId_deletedAt_idx" ON "service_requests"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "service_requests_unitId_idx" ON "service_requests"("unitId");

-- CreateIndex
CREATE INDEX "service_requests_estateAssetId_idx" ON "service_requests"("estateAssetId");

-- CreateIndex
CREATE INDEX "service_requests_stakeholderId_idx" ON "service_requests"("stakeholderId");

-- CreateIndex
CREATE INDEX "service_requests_projectId_status_idx" ON "service_requests"("projectId", "status");

-- CreateIndex
CREATE INDEX "estate_announcements_organisationId_deletedAt_idx" ON "estate_announcements"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "estate_announcements_projectId_deletedAt_idx" ON "estate_announcements"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "estate_announcements_projectId_status_idx" ON "estate_announcements"("projectId", "status");

-- CreateIndex
CREATE INDEX "service_charge_statements_organisationId_deletedAt_idx" ON "service_charge_statements"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "service_charge_statements_projectId_deletedAt_idx" ON "service_charge_statements"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "service_charge_statements_unitId_idx" ON "service_charge_statements"("unitId");

-- CreateIndex
CREATE INDEX "service_charge_statements_stakeholderId_status_idx" ON "service_charge_statements"("stakeholderId", "status");

-- CreateIndex
CREATE INDEX "service_charge_statements_projectId_status_idx" ON "service_charge_statements"("projectId", "status");

-- CreateIndex
CREATE INDEX "management_transfers_organisationId_deletedAt_idx" ON "management_transfers"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "management_transfers_projectId_deletedAt_idx" ON "management_transfers"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "management_transfers_projectId_status_idx" ON "management_transfers"("projectId", "status");

-- CreateIndex
CREATE INDEX "management_transfer_items_transferId_deletedAt_idx" ON "management_transfer_items"("transferId", "deletedAt");

-- AddForeignKey
ALTER TABLE "estate_assets" ADD CONSTRAINT "estate_assets_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estate_assets" ADD CONSTRAINT "estate_assets_buildingId_fkey" FOREIGN KEY ("buildingId") REFERENCES "buildings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estate_assets" ADD CONSTRAINT "estate_assets_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estate_assets" ADD CONSTRAINT "estate_assets_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_estateAssetId_fkey" FOREIGN KEY ("estateAssetId") REFERENCES "estate_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_raisedByUserId_fkey" FOREIGN KEY ("raisedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_acknowledgedByUserId_fkey" FOREIGN KEY ("acknowledgedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_resolvedByUserId_fkey" FOREIGN KEY ("resolvedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estate_announcements" ADD CONSTRAINT "estate_announcements_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estate_announcements" ADD CONSTRAINT "estate_announcements_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estate_announcements" ADD CONSTRAINT "estate_announcements_publishedByUserId_fkey" FOREIGN KEY ("publishedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "estate_announcements" ADD CONSTRAINT "estate_announcements_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_charge_statements" ADD CONSTRAINT "service_charge_statements_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_charge_statements" ADD CONSTRAINT "service_charge_statements_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_charge_statements" ADD CONSTRAINT "service_charge_statements_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_charge_statements" ADD CONSTRAINT "service_charge_statements_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_charge_statements" ADD CONSTRAINT "service_charge_statements_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management_transfers" ADD CONSTRAINT "management_transfers_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management_transfers" ADD CONSTRAINT "management_transfers_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management_transfers" ADD CONSTRAINT "management_transfers_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "management_transfer_items" ADD CONSTRAINT "management_transfer_items_transferId_fkey" FOREIGN KEY ("transferId") REFERENCES "management_transfers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

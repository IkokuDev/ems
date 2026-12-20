-- Phase 2 — enquiry, site visit, reservation, allocation, and transaction
-- documents.
--
-- Additive only: new enum types, new tables, new indexes, and new foreign keys.
-- No existing table, column, or row is altered or removed. There is no backfill:
-- these are new records, and no existing table is derived from them. The new
-- tables sit alongside the Phase 1 client-lifecycle tables and reuse the same
-- organisation/project scoping so the existing unit and project screens keep
-- working unchanged.

-- CreateEnum
CREATE TYPE "EnquirySource" AS ENUM ('WALK_IN', 'REFERRAL', 'WEBSITE', 'SOCIAL_MEDIA', 'ADVERTISEMENT', 'EVENT', 'AGENT', 'RETURNING_CLIENT', 'CORPORATE', 'OTHER');

-- CreateEnum
CREATE TYPE "EnquiryClientType" AS ENUM ('INDIVIDUAL', 'COUPLE', 'CORPORATE', 'INSTITUTIONAL', 'GOVERNMENT', 'OTHER');

-- CreateEnum
CREATE TYPE "EnquiryIntendedUse" AS ENUM ('HOME', 'INVESTMENT', 'LAND', 'BUSINESS', 'CORPORATE', 'CUSTOM_BUILD', 'OTHER');

-- CreateEnum
CREATE TYPE "EnquiryProfile" AS ENUM ('LOCAL', 'DIASPORA', 'CORPORATE', 'INSTITUTIONAL', 'OTHER');

-- CreateEnum
CREATE TYPE "EnquiryStatus" AS ENUM ('NEW', 'QUALIFYING', 'QUALIFIED', 'CONVERTED', 'LOST', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "SiteVisitType" AS ENUM ('PHYSICAL', 'VIRTUAL');

-- CreateEnum
CREATE TYPE "SiteVisitStatus" AS ENUM ('REQUESTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "ReservationStatus" AS ENUM ('DRAFT', 'ACTIVE', 'EXPIRED', 'CANCELLED', 'CONVERTED');

-- CreateEnum
CREATE TYPE "RefundStatus" AS ENUM ('NOT_APPLICABLE', 'PENDING', 'PARTIAL', 'REFUNDED');

-- CreateEnum
CREATE TYPE "AllocationStatus" AS ENUM ('DRAFT', 'ISSUED', 'ACCEPTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TransactionDocumentType" AS ENUM ('RESERVATION_FORM', 'RESERVATION_RECEIPT', 'ALLOCATION_LETTER', 'OFFER', 'SALE_AGREEMENT', 'OFF_PLAN_AGREEMENT', 'LEASE', 'PAYMENT_SCHEDULE', 'IDENTITY', 'TITLE', 'SPECIFICATION', 'DEED', 'OTHER');

-- CreateEnum
CREATE TYPE "TransactionDocumentStatus" AS ENUM ('OUTSTANDING', 'REQUESTED', 'RECEIVED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'WAIVED');

-- CreateTable
CREATE TABLE "client_enquiries" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT,
    "stakeholderId" TEXT,
    "source" "EnquirySource" NOT NULL DEFAULT 'WALK_IN',
    "referralName" TEXT,
    "clientType" "EnquiryClientType" NOT NULL DEFAULT 'INDIVIDUAL',
    "intendedUse" "EnquiryIntendedUse" NOT NULL DEFAULT 'HOME',
    "profile" "EnquiryProfile" NOT NULL DEFAULT 'LOCAL',
    "contactName" TEXT NOT NULL,
    "contactEmail" TEXT,
    "contactPhone" TEXT,
    "preferredLocation" TEXT,
    "preferredProperty" TEXT,
    "budgetMinAmount" DECIMAL(18,2),
    "budgetMaxAmount" DECIMAL(18,2),
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "paymentPreference" TEXT,
    "approvedMaterials" TEXT,
    "assignedToUserId" TEXT,
    "followUpOwnerUserId" TEXT,
    "followUpDate" DATE,
    "nextAction" TEXT,
    "notes" TEXT,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'NEW',
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "client_enquiries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_visits" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "enquiryId" TEXT,
    "stakeholderId" TEXT,
    "lifecycleId" TEXT,
    "unitId" TEXT,
    "buildingId" TEXT,
    "projectPhaseId" TEXT,
    "plotReference" TEXT,
    "type" "SiteVisitType" NOT NULL DEFAULT 'PHYSICAL',
    "status" "SiteVisitStatus" NOT NULL DEFAULT 'REQUESTED',
    "requestedDate" TIMESTAMP(3),
    "confirmedDate" TIMESTAMP(3),
    "attendees" TEXT,
    "assignedToUserId" TEXT,
    "meetingLink" TEXT,
    "clientQuestions" TEXT,
    "followUpAction" TEXT,
    "outcome" TEXT,
    "nextStage" "ClientLifecycleStage",
    "notes" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "site_visits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reservations" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "enquiryId" TEXT,
    "stakeholderId" TEXT NOT NULL,
    "lifecycleId" TEXT,
    "unitId" TEXT,
    "reservationDate" DATE,
    "expiresAt" TIMESTAMP(3),
    "reservationAmount" DECIMAL(18,2),
    "approvedPrice" DECIMAL(18,2),
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "paymentPlan" TEXT,
    "finishSpecification" TEXT,
    "status" "ReservationStatus" NOT NULL DEFAULT 'DRAFT',
    "clientVisible" BOOLEAN NOT NULL DEFAULT false,
    "cancellationReason" TEXT,
    "refundStatus" "RefundStatus" NOT NULL DEFAULT 'NOT_APPLICABLE',
    "overrideNote" TEXT,
    "overrideByUserId" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "reservations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "allocations" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "enquiryId" TEXT,
    "stakeholderId" TEXT NOT NULL,
    "lifecycleId" TEXT,
    "unitId" TEXT,
    "reservationId" TEXT,
    "allocationLetterDocumentId" TEXT,
    "allocatedOn" DATE,
    "status" "AllocationStatus" NOT NULL DEFAULT 'DRAFT',
    "clientVisible" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "issuedAt" TIMESTAMP(3),
    "issuedByUserId" TEXT,
    "acceptedAt" TIMESTAMP(3),
    "acceptedByUserId" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "cancelledByUserId" TEXT,
    "cancellationReason" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "allocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaction_documents" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "stakeholderId" TEXT,
    "lifecycleId" TEXT,
    "reservationId" TEXT,
    "allocationId" TEXT,
    "documentId" TEXT,
    "type" "TransactionDocumentType" NOT NULL DEFAULT 'OTHER',
    "title" TEXT NOT NULL,
    "status" "TransactionDocumentStatus" NOT NULL DEFAULT 'OUTSTANDING',
    "clientVisible" BOOLEAN NOT NULL DEFAULT false,
    "dueDate" DATE,
    "requestedAt" TIMESTAMP(3),
    "requestedByUserId" TEXT,
    "receivedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),
    "reviewedByUserId" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvedByUserId" TEXT,
    "rejectedReason" TEXT,
    "waivedReason" TEXT,
    "notes" TEXT,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "transaction_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "client_enquiries_organisationId_deletedAt_idx" ON "client_enquiries"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "client_enquiries_projectId_deletedAt_idx" ON "client_enquiries"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "client_enquiries_organisationId_status_idx" ON "client_enquiries"("organisationId", "status");

-- CreateIndex
CREATE INDEX "client_enquiries_assignedToUserId_idx" ON "client_enquiries"("assignedToUserId");

-- CreateIndex
CREATE INDEX "site_visits_organisationId_deletedAt_idx" ON "site_visits"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "site_visits_projectId_deletedAt_idx" ON "site_visits"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "site_visits_projectId_status_idx" ON "site_visits"("projectId", "status");

-- CreateIndex
CREATE INDEX "site_visits_enquiryId_idx" ON "site_visits"("enquiryId");

-- CreateIndex
CREATE INDEX "reservations_organisationId_deletedAt_idx" ON "reservations"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "reservations_projectId_deletedAt_idx" ON "reservations"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "reservations_unitId_status_idx" ON "reservations"("unitId", "status");

-- CreateIndex
CREATE INDEX "reservations_stakeholderId_status_idx" ON "reservations"("stakeholderId", "status");

-- CreateIndex
CREATE INDEX "allocations_organisationId_deletedAt_idx" ON "allocations"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "allocations_projectId_deletedAt_idx" ON "allocations"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "allocations_unitId_status_idx" ON "allocations"("unitId", "status");

-- CreateIndex
CREATE INDEX "allocations_stakeholderId_status_idx" ON "allocations"("stakeholderId", "status");

-- CreateIndex
CREATE INDEX "transaction_documents_organisationId_deletedAt_idx" ON "transaction_documents"("organisationId", "deletedAt");

-- CreateIndex
CREATE INDEX "transaction_documents_projectId_deletedAt_idx" ON "transaction_documents"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "transaction_documents_stakeholderId_status_idx" ON "transaction_documents"("stakeholderId", "status");

-- AddForeignKey
ALTER TABLE "client_enquiries" ADD CONSTRAINT "client_enquiries_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_enquiries" ADD CONSTRAINT "client_enquiries_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_enquiries" ADD CONSTRAINT "client_enquiries_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_enquiries" ADD CONSTRAINT "client_enquiries_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_enquiries" ADD CONSTRAINT "client_enquiries_followUpOwnerUserId_fkey" FOREIGN KEY ("followUpOwnerUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_enquiries" ADD CONSTRAINT "client_enquiries_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_visits" ADD CONSTRAINT "site_visits_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_visits" ADD CONSTRAINT "site_visits_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_visits" ADD CONSTRAINT "site_visits_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "client_enquiries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_visits" ADD CONSTRAINT "site_visits_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_visits" ADD CONSTRAINT "site_visits_lifecycleId_fkey" FOREIGN KEY ("lifecycleId") REFERENCES "client_lifecycles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_visits" ADD CONSTRAINT "site_visits_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_visits" ADD CONSTRAINT "site_visits_buildingId_fkey" FOREIGN KEY ("buildingId") REFERENCES "buildings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_visits" ADD CONSTRAINT "site_visits_projectPhaseId_fkey" FOREIGN KEY ("projectPhaseId") REFERENCES "project_phases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_visits" ADD CONSTRAINT "site_visits_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_visits" ADD CONSTRAINT "site_visits_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "client_enquiries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_lifecycleId_fkey" FOREIGN KEY ("lifecycleId") REFERENCES "client_lifecycles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_overrideByUserId_fkey" FOREIGN KEY ("overrideByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "client_enquiries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_lifecycleId_fkey" FOREIGN KEY ("lifecycleId") REFERENCES "client_lifecycles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "reservations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_allocationLetterDocumentId_fkey" FOREIGN KEY ("allocationLetterDocumentId") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_issuedByUserId_fkey" FOREIGN KEY ("issuedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_acceptedByUserId_fkey" FOREIGN KEY ("acceptedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_cancelledByUserId_fkey" FOREIGN KEY ("cancelledByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "stakeholders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_lifecycleId_fkey" FOREIGN KEY ("lifecycleId") REFERENCES "client_lifecycles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "reservations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_allocationId_fkey" FOREIGN KEY ("allocationId") REFERENCES "allocations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_requestedByUserId_fkey" FOREIGN KEY ("requestedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_reviewedByUserId_fkey" FOREIGN KEY ("reviewedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_approvedByUserId_fkey" FOREIGN KEY ("approvedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

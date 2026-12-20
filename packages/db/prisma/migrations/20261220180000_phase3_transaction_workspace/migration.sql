-- Phase 3 — transaction workspace and client decisions.
--
-- Additive only: one new enum type and new nullable/defaulted columns on the
-- existing transaction-document and client-decision tables, plus two new
-- foreign keys. No existing column or row is altered or removed. The new
-- columns default to OTHER / NULL so every existing row keeps its current
-- behaviour and the portal projection is unchanged until a value is set.

-- CreateEnum
CREATE TYPE "TransactionDocumentGroup" AS ENUM ('PRE_SALE', 'AGREEMENT', 'PAYMENT', 'IDENTITY', 'TITLE', 'COMPLIANCE', 'HANDOVER', 'OTHER');

-- AlterTable
ALTER TABLE "transaction_documents" ADD COLUMN "group" "TransactionDocumentGroup" NOT NULL DEFAULT 'OTHER';
ALTER TABLE "transaction_documents" ADD COLUMN "acknowledgedAt" TIMESTAMP(3);
ALTER TABLE "transaction_documents" ADD COLUMN "acknowledgedByUserId" TEXT;

-- AlterTable
ALTER TABLE "client_decisions" ADD COLUMN "acknowledgedAt" TIMESTAMP(3);
ALTER TABLE "client_decisions" ADD COLUMN "acknowledgedByUserId" TEXT;

-- AddForeignKey
ALTER TABLE "transaction_documents" ADD CONSTRAINT "transaction_documents_acknowledgedByUserId_fkey" FOREIGN KEY ("acknowledgedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_decisions" ADD CONSTRAINT "client_decisions_acknowledgedByUserId_fkey" FOREIGN KEY ("acknowledgedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

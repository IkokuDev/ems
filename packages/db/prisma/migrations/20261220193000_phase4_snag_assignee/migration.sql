-- Phase 4 follow-up: record who a snag is assigned to.
--
-- "Staff can assign and resolve a snag" needs an assignee on the snag itself.
-- Additive only: one nullable column and its foreign key, so existing snags are
-- untouched and simply start unassigned.

-- AlterTable
ALTER TABLE "snags" ADD COLUMN     "assignedToUserId" TEXT;

-- AddForeignKey
ALTER TABLE "snags" ADD CONSTRAINT "snags_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

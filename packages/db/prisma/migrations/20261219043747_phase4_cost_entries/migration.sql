-- CreateTable
CREATE TABLE "cost_entries" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "type" "CostEntryType" NOT NULL DEFAULT 'ACTUAL',
    "category" "CostCategory" NOT NULL DEFAULT 'OTHER',
    "name" TEXT NOT NULL,
    "description" TEXT,
    "reference" TEXT,
    "amount" DECIMAL(18,2) NOT NULL,
    "incurredOn" DATE,
    "createdByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "cost_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cost_entries_projectId_deletedAt_idx" ON "cost_entries"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "cost_entries_projectId_type_idx" ON "cost_entries"("projectId", "type");

-- AddForeignKey
ALTER TABLE "cost_entries" ADD CONSTRAINT "cost_entries_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cost_entries" ADD CONSTRAINT "cost_entries_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

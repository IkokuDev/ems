-- CreateEnum
CREATE TYPE "WeatherCondition" AS ENUM ('CLEAR', 'CLOUDY', 'RAIN', 'HEAVY_RAIN', 'WIND', 'HEAT', 'OTHER');

-- CreateTable
CREATE TABLE "site_updates" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "authorUserId" TEXT,
    "updateDate" DATE NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "weather" "WeatherCondition" NOT NULL DEFAULT 'CLEAR',
    "workforceOnSite" INTEGER NOT NULL DEFAULT 0,
    "progressPercent" INTEGER,
    "sharedWithClient" BOOLEAN NOT NULL DEFAULT false,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "site_updates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "site_updates_projectId_deletedAt_idx" ON "site_updates"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "site_updates_projectId_updateDate_idx" ON "site_updates"("projectId", "updateDate");

-- CreateIndex
CREATE INDEX "site_updates_projectId_sharedWithClient_idx" ON "site_updates"("projectId", "sharedWithClient");

-- AddForeignKey
ALTER TABLE "site_updates" ADD CONSTRAINT "site_updates_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_updates" ADD CONSTRAINT "site_updates_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

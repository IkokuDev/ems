-- CreateEnum
CREATE TYPE "PhaseStatus" AS ENUM ('PLANNED', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "BuildingStatus" AS ENUM ('PLANNED', 'UNDER_CONSTRUCTION', 'COMPLETED', 'ON_HOLD');

-- CreateEnum
CREATE TYPE "UnitType" AS ENUM ('APARTMENT', 'DUPLEX', 'TERRACE', 'DETACHED', 'BUNGALOW', 'OFFICE', 'SHOP', 'WAREHOUSE', 'PLOT', 'OTHER');

-- CreateEnum
CREATE TYPE "UnitStatus" AS ENUM ('AVAILABLE', 'RESERVED', 'SOLD', 'HANDED_OVER', 'NOT_FOR_SALE');

-- CreateEnum
CREATE TYPE "AssetCategory" AS ENUM ('STRUCTURE', 'MECHANICAL', 'ELECTRICAL', 'PLUMBING', 'FINISHES', 'EQUIPMENT', 'INFRASTRUCTURE', 'LANDSCAPE', 'OTHER');

-- CreateEnum
CREATE TYPE "AssetStatus" AS ENUM ('PLANNED', 'PROCURED', 'INSTALLED', 'OPERATIONAL', 'MAINTENANCE', 'DECOMMISSIONED');

-- CreateTable
CREATE TABLE "project_phases" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "description" TEXT,
    "sequence" INTEGER NOT NULL DEFAULT 1,
    "status" "PhaseStatus" NOT NULL DEFAULT 'PLANNED',
    "startDate" DATE,
    "targetCompletionDate" DATE,
    "actualCompletionDate" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "project_phases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "buildings" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "projectPhaseId" TEXT,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "description" TEXT,
    "floors" INTEGER,
    "status" "BuildingStatus" NOT NULL DEFAULT 'PLANNED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "buildings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "units" (
    "id" TEXT NOT NULL,
    "buildingId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unitType" "UnitType" NOT NULL DEFAULT 'APARTMENT',
    "status" "UnitStatus" NOT NULL DEFAULT 'AVAILABLE',
    "bedrooms" INTEGER,
    "bathrooms" INTEGER,
    "floorArea" DECIMAL(10,2),
    "priceAmount" DECIMAL(18,2),
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assets" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "buildingId" TEXT,
    "unitId" TEXT,
    "name" TEXT NOT NULL,
    "category" "AssetCategory" NOT NULL DEFAULT 'EQUIPMENT',
    "status" "AssetStatus" NOT NULL DEFAULT 'PLANNED',
    "serialNumber" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "valueAmount" DECIMAL(18,2),
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "acquiredOn" DATE,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "assets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "project_phases_projectId_deletedAt_idx" ON "project_phases"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "buildings_projectId_deletedAt_idx" ON "buildings"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "buildings_projectPhaseId_idx" ON "buildings"("projectPhaseId");

-- CreateIndex
CREATE INDEX "units_buildingId_deletedAt_idx" ON "units"("buildingId", "deletedAt");

-- CreateIndex
CREATE INDEX "assets_projectId_deletedAt_idx" ON "assets"("projectId", "deletedAt");

-- CreateIndex
CREATE INDEX "assets_buildingId_idx" ON "assets"("buildingId");

-- CreateIndex
CREATE INDEX "assets_unitId_idx" ON "assets"("unitId");

-- AddForeignKey
ALTER TABLE "project_phases" ADD CONSTRAINT "project_phases_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "buildings" ADD CONSTRAINT "buildings_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "buildings" ADD CONSTRAINT "buildings_projectPhaseId_fkey" FOREIGN KEY ("projectPhaseId") REFERENCES "project_phases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "units" ADD CONSTRAINT "units_buildingId_fkey" FOREIGN KEY ("buildingId") REFERENCES "buildings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assets" ADD CONSTRAINT "assets_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assets" ADD CONSTRAINT "assets_buildingId_fkey" FOREIGN KEY ("buildingId") REFERENCES "buildings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assets" ADD CONSTRAINT "assets_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

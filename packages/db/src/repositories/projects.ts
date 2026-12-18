import type {
  Prisma,
  PrismaClient,
  ProjectHealth,
  ProjectStatus,
  ProjectType,
} from "@prisma/client";

/**
 * Project repository.
 *
 * Projects and their locations live on one record in this phase. Every read
 * and write is scoped by `organisationId`, and the portfolio summary is
 * computed here so the API stays a thin translation layer.
 */

const projectListSelect = {
  id: true,
  name: true,
  slug: true,
  code: true,
  type: true,
  status: true,
  health: true,
  description: true,
  city: true,
  region: true,
  country: true,
  addressLine: true,
  latitude: true,
  longitude: true,
  budgetAmount: true,
  currency: true,
  startDate: true,
  targetCompletionDate: true,
  actualCompletionDate: true,
  managerUserId: true,
  createdAt: true,
  updatedAt: true,
  manager: { select: { id: true, name: true, email: true } },
  _count: { select: { memberships: true } },
} satisfies Prisma.ProjectSelect;

export interface ProjectListFilter {
  status?: ProjectStatus;
  type?: ProjectType;
  search?: string;
}

export function listProjects(
  db: PrismaClient,
  organisationId: string,
  filter: ProjectListFilter = {},
) {
  const where: Prisma.ProjectWhereInput = {
    organisationId,
    deletedAt: null,
  };

  if (filter.status) {
    where.status = filter.status;
  }

  if (filter.type) {
    where.type = filter.type;
  }

  if (filter.search) {
    where.OR = [
      { name: { contains: filter.search, mode: "insensitive" } },
      { code: { contains: filter.search, mode: "insensitive" } },
      { city: { contains: filter.search, mode: "insensitive" } },
    ];
  }

  return db.project.findMany({
    where,
    select: projectListSelect,
    orderBy: [{ updatedAt: "desc" }],
  });
}

export function findProjectById(db: PrismaClient, organisationId: string, projectId: string) {
  return db.project.findFirst({
    where: { id: projectId, organisationId, deletedAt: null },
    select: projectListSelect,
  });
}

export function findProjectBySlug(db: PrismaClient, organisationId: string, slug: string) {
  return db.project.findFirst({
    where: { slug, organisationId, deletedAt: null },
    select: { id: true, name: true, slug: true },
  });
}

export interface ProjectWriteInput {
  organisationId: string;
  name: string;
  slug: string;
  code?: string | null;
  type: ProjectType;
  status: ProjectStatus;
  health: ProjectHealth;
  description?: string | null;
  addressLine?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  budgetAmount?: number | null;
  currency: string;
  startDate?: Date | null;
  targetCompletionDate?: Date | null;
  actualCompletionDate?: Date | null;
  managerUserId?: string | null;
  createdByUserId?: string | null;
}

export type ProjectUpdateInput = Partial<Omit<ProjectWriteInput, "organisationId">>;

/**
 * Create a project. If a soft-deleted project already holds the slug, that
 * record is revived instead of failing the unique constraint, so archiving a
 * project does not permanently burn its URL.
 */
export async function createProject(db: PrismaClient, input: ProjectWriteInput) {
  const existing = await db.project.findUnique({
    where: { organisationId_slug: { organisationId: input.organisationId, slug: input.slug } },
    select: { id: true, deletedAt: true },
  });

  if (existing?.deletedAt) {
    return db.project.update({
      where: { id: existing.id },
      data: { ...input, deletedAt: null },
      select: projectListSelect,
    });
  }

  return db.project.create({ data: input, select: projectListSelect });
}

export function updateProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  data: ProjectUpdateInput,
) {
  return db.project.update({
    where: { id: projectId, organisationId },
    data,
    select: projectListSelect,
  });
}

export function softDeleteProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  at: Date,
) {
  return db.project.update({
    where: { id: projectId, organisationId },
    data: { deletedAt: at },
    select: { id: true, name: true, deletedAt: true },
  });
}

export interface PortfolioSummary {
  totalProjects: number;
  openProjects: number;
  totalBudget: number;
  currency: string;
  byStatus: Record<ProjectStatus, number>;
  byHealth: Record<ProjectHealth, number>;
  byType: Record<ProjectType, number>;
}

const EMPTY_STATUS_COUNTS: Record<ProjectStatus, number> = {
  PLANNING: 0,
  ACTIVE: 0,
  ON_HOLD: 0,
  COMPLETED: 0,
  CANCELLED: 0,
};

const EMPTY_HEALTH_COUNTS: Record<ProjectHealth, number> = {
  ON_TRACK: 0,
  AT_RISK: 0,
  DELAYED: 0,
  CRITICAL: 0,
};

const EMPTY_TYPE_COUNTS: Record<ProjectType, number> = {
  RESIDENTIAL: 0,
  COMMERCIAL: 0,
  MIXED_USE: 0,
  INDUSTRIAL: 0,
  LOGISTICS: 0,
  RETAIL: 0,
  HOSPITALITY: 0,
  CIVIC: 0,
};

/** Aggregate the portfolio for one organisation's dashboard. */
export async function portfolioSummary(
  db: PrismaClient,
  organisationId: string,
): Promise<PortfolioSummary> {
  const [byStatus, byHealth, byType, budget, organisation] = await Promise.all([
    db.project.groupBy({
      by: ["status"],
      where: { organisationId, deletedAt: null },
      _count: { _all: true },
    }),
    db.project.groupBy({
      by: ["health"],
      where: { organisationId, deletedAt: null },
      _count: { _all: true },
    }),
    db.project.groupBy({
      by: ["type"],
      where: { organisationId, deletedAt: null },
      _count: { _all: true },
    }),
    db.project.aggregate({
      where: { organisationId, deletedAt: null },
      _sum: { budgetAmount: true },
    }),
    db.organisation.findUnique({
      where: { id: organisationId },
      select: { currency: true },
    }),
  ]);

  const statusCounts = { ...EMPTY_STATUS_COUNTS };
  for (const row of byStatus) {
    statusCounts[row.status] = row._count._all;
  }

  const healthCounts = { ...EMPTY_HEALTH_COUNTS };
  for (const row of byHealth) {
    healthCounts[row.health] = row._count._all;
  }

  const typeCounts = { ...EMPTY_TYPE_COUNTS };
  for (const row of byType) {
    typeCounts[row.type] = row._count._all;
  }

  const totalProjects = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);

  return {
    totalProjects,
    openProjects: totalProjects - statusCounts.COMPLETED - statusCounts.CANCELLED,
    totalBudget: budget._sum.budgetAmount ? Number(budget._sum.budgetAmount) : 0,
    currency: organisation?.currency ?? "NGN",
    byStatus: statusCounts,
    byHealth: healthCounts,
    byType: typeCounts,
  };
}

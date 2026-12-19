import type {
  CostEntryType,
  Prisma,
  PrismaClient,
  VariationStatus,
  VariationType,
} from "@prisma/client";

/**
 * Portfolio repository.
 *
 * Gathers the commercial position of every project in an organisation: the
 * live budget total behind each project, and the committed and actual cost
 * entries and variations recorded against it.
 *
 * Every record hangs off a project, the row that carries `organisationId`, so
 * each read is filtered through the owning organisation and another tenant's
 * figures can never leak into the portfolio even if an id is known.
 *
 * The arithmetic — the revised contract, the committed/actual split, the
 * remainder — is domain logic and lives in `@ems/domain`; this repository only
 * fetches and groups the rows it is computed from.
 */

const portfolioProjectSelect = {
  id: true,
  name: true,
  code: true,
  currency: true,
  budgetAmount: true,
} satisfies Prisma.ProjectSelect;

export type PortfolioProjectRecord = Prisma.ProjectGetPayload<{
  select: typeof portfolioProjectSelect;
}>;

export interface PortfolioCostBucket {
  type: CostEntryType;
  amount: number;
}

export interface PortfolioVariationBucket {
  type: VariationType;
  status: VariationStatus;
  amount: number;
}

export interface PortfolioFinancialProject {
  id: string;
  name: string;
  code: string | null;
  currency: string;
  budgetTotal: number;
  costs: PortfolioCostBucket[];
  variations: PortfolioVariationBucket[];
}

export interface PortfolioFinancialData {
  currency: string;
  projects: PortfolioFinancialProject[];
}

/**
 * A project's budget total: the live budget's line total when one exists,
 * otherwise the quick `budgetAmount` recorded on the project itself. A budget
 * record is the commercial target, so it always wins when present.
 */
export async function portfolioFinancialData(
  db: PrismaClient,
  organisationId: string,
): Promise<PortfolioFinancialData> {
  const [organisation, projects] = await Promise.all([
    db.organisation.findUnique({ where: { id: organisationId }, select: { currency: true } }),
    db.project.findMany({
      where: { organisationId, deletedAt: null },
      select: portfolioProjectSelect,
      orderBy: [{ name: "asc" }],
    }),
  ]);

  const projectIds = projects.map((project) => project.id);

  if (projectIds.length === 0) {
    return { currency: organisation?.currency ?? "NGN", projects: [] };
  }

  const [budgets, costRows, variationRows] = await Promise.all([
    db.budget.findMany({
      where: { projectId: { in: projectIds }, deletedAt: null },
      select: {
        projectId: true,
        lines: { where: { deletedAt: null }, select: { amount: true } },
      },
    }),
    db.costEntry.findMany({
      where: { projectId: { in: projectIds }, deletedAt: null },
      select: { projectId: true, type: true, amount: true },
    }),
    db.variation.findMany({
      where: { projectId: { in: projectIds }, deletedAt: null },
      select: { projectId: true, type: true, status: true, amount: true },
    }),
  ]);

  const budgetTotals = new Map<string, number>();
  for (const project of projects) {
    budgetTotals.set(project.id, project.budgetAmount === null ? 0 : Number(project.budgetAmount));
  }
  for (const budget of budgets) {
    budgetTotals.set(
      budget.projectId,
      budget.lines.reduce((total, line) => total + Number(line.amount), 0),
    );
  }

  const costsByProject = new Map<string, PortfolioCostBucket[]>();
  for (const row of costRows) {
    const buckets = costsByProject.get(row.projectId) ?? [];
    buckets.push({ type: row.type, amount: Number(row.amount) });
    costsByProject.set(row.projectId, buckets);
  }

  const variationsByProject = new Map<string, PortfolioVariationBucket[]>();
  for (const row of variationRows) {
    const buckets = variationsByProject.get(row.projectId) ?? [];
    buckets.push({ type: row.type, status: row.status, amount: Number(row.amount) });
    variationsByProject.set(row.projectId, buckets);
  }

  return {
    currency: organisation?.currency ?? "NGN",
    projects: projects.map((project) => ({
      id: project.id,
      name: project.name,
      code: project.code,
      currency: project.currency,
      budgetTotal: budgetTotals.get(project.id) ?? 0,
      costs: costsByProject.get(project.id) ?? [],
      variations: variationsByProject.get(project.id) ?? [],
    })),
  };
}

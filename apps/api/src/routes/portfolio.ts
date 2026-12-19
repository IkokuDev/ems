import type { FastifyPluginAsync } from "fastify";
import { prisma } from "@ems/db";
import { listProjects, portfolioFinancialData, portfolioSummary } from "@ems/db";
import { summarisePortfolioFinancials } from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { requireOrganisation } from "../auth/guards";

export interface PortfolioRoutesOptions {
  env: ServerEnv;
}

export const registerPortfolioRoutes: FastifyPluginAsync<PortfolioRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  app.get("/portfolio/summary", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:read");

    const [summary, projects, memberCount] = await Promise.all([
      portfolioSummary(prisma, context.organisationId),
      listProjects(prisma, context.organisationId),
      prisma.organisationMembership.count({
        where: { organisationId: context.organisationId, deletedAt: null },
      }),
    ]);

    const attention = projects
      .filter(
        (project) =>
          project.health === "AT_RISK" ||
          project.health === "DELAYED" ||
          project.health === "CRITICAL",
      )
      .slice(0, 5);

    return reply.send({
      summary,
      memberCount,
      attention,
      recent: projects.slice(0, 5),
    });
  });

  /**
   * The commercial position of every project in the organisation, rolled up
   * into one view: the budget behind each project, the committed and actual
   * costs recorded against it, and what its approved variations moved.
   *
   * This reads the finances, so it needs `finance:read` rather than the
   * `project:read` the portfolio overview needs, and is scoped to the caller's
   * organisation exactly as every other read is.
   */
  app.get("/portfolio/financials", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:read");

    const data = await portfolioFinancialData(prisma, context.organisationId);

    const { positions, totals } = summarisePortfolioFinancials(
      data.projects.map((project) => ({
        projectId: project.id,
        budgetTotal: project.budgetTotal,
        costs: project.costs,
        variations: project.variations,
      })),
    );

    const projectById = new Map(data.projects.map((project) => [project.id, project]));

    return reply.send({
      currency: data.currency,
      totals,
      positions: positions.map((position) => {
        const project = projectById.get(position.projectId);
        return {
          ...position,
          name: project?.name ?? "Untitled project",
          code: project?.code ?? null,
          currency: project?.currency ?? data.currency,
        };
      }),
    });
  });
};

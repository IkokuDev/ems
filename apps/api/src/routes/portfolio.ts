import type { FastifyPluginAsync } from "fastify";
import { prisma } from "@ems/db";
import { listProjects, portfolioSummary } from "@ems/db";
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
};

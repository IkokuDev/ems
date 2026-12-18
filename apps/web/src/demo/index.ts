import {
  demoClients,
  demoHandoverChecklist,
  demoInspections,
  demoPaymentLedger,
  demoPortalIssues,
  demoSharedDocuments,
  demoUnits,
} from "./portal";
import { demoMilestones, demoTasks } from "./schedule";
import { demoProgressUpdates } from "./progress";
import { demoReports } from "./reports";
import { demoProjects } from "./projects";
import { demoTeam } from "./team";
import type {
  ClientAccount,
  HandoverItem,
  Inspection,
  Milestone,
  PaymentLedgerEntry,
  PortalIssue,
  ProgressUpdate,
  Project,
  Report,
  SharedDocument,
  Task,
  TeamMember,
  Unit,
} from "./types";

export * from "./types";
export { demoOrganisation } from "./organisation";
export { demoTeam } from "./team";
export { demoProjects } from "./projects";
export { demoMilestones, demoTasks } from "./schedule";
export { demoProgressUpdates } from "./progress";
export { demoReports } from "./reports";
export {
  demoUnits,
  demoClients,
  demoSharedDocuments,
  demoPaymentLedger,
  demoPortalIssues,
  demoInspections,
  demoHandoverChecklist,
} from "./portal";

/** Default client used by the client portal preview. */
export const DEMO_CLIENT_ID = "cl_adeyinka";

export type PortfolioTotals = {
  projectCount: number;
  activeCount: number;
  unitCount: number;
  budget: number;
  committed: number;
  spent: number;
  forecastToComplete: number;
  atRiskCount: number;
  openDelayCount: number;
};

/** Aggregate portfolio figures derived from the fictional project dataset. */
export function portfolioTotals(projects: Project[] = demoProjects): PortfolioTotals {
  const totals = projects.reduce(
    (acc, project) => {
      acc.projectCount += 1;
      if (project.status === "active") acc.activeCount += 1;
      if (project.health !== "on_track") acc.atRiskCount += 1;
      acc.unitCount += project.unitCount;
      acc.budget += project.budget;
      acc.committed += project.committed;
      acc.spent += project.spent;
      acc.forecastToComplete += project.forecastToComplete;
      return acc;
    },
    {
      projectCount: 0,
      activeCount: 0,
      unitCount: 0,
      budget: 0,
      committed: 0,
      spent: 0,
      forecastToComplete: 0,
      atRiskCount: 0,
      openDelayCount: 0,
    },
  );

  return {
    ...totals,
    openDelayCount: demoTasks.filter((task) => task.delayDays > 0).length,
  };
}

export function getProject(projectId: string): Project | undefined {
  return demoProjects.find((project) => project.id === projectId);
}

export function getTeamMember(memberId: string): TeamMember | undefined {
  return demoTeam.find((member) => member.id === memberId);
}

export function teamMemberName(memberId: string): string {
  return getTeamMember(memberId)?.name ?? "Unassigned";
}

export function getMilestones(projectId: string): Milestone[] {
  return demoMilestones
    .filter((milestone) => milestone.projectId === projectId)
    .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));
}

export function getTasks(projectId: string): Task[] {
  return demoTasks.filter((task) => task.projectId === projectId);
}

/** Returns the next milestone that is not yet complete, if there is one. */
export function getNextMilestone(projectId: string): Milestone | undefined {
  return getMilestones(projectId).find((milestone) => milestone.status !== "complete");
}

export function getProgressUpdates(projectId?: string): ProgressUpdate[] {
  const updates = projectId
    ? demoProgressUpdates.filter((update) => update.projectId === projectId)
    : demoProgressUpdates;
  return [...updates].sort((a, b) => b.date.localeCompare(a.date));
}

export function getReports(projectId?: string): Report[] {
  const reports = projectId
    ? demoReports.filter((report) => report.projectId === projectId)
    : demoReports;
  return [...reports].sort((a, b) => b.issuedOn.localeCompare(a.issuedOn));
}

export function getClients(projectId?: string): ClientAccount[] {
  return projectId ? demoClients.filter((client) => client.projectId === projectId) : demoClients;
}

export function getClient(clientId: string): ClientAccount | undefined {
  return demoClients.find((client) => client.id === clientId);
}

export function getUnit(unitId: string): Unit | undefined {
  return demoUnits.find((unit) => unit.id === unitId);
}

export function getClientDocuments(clientId: string): SharedDocument[] {
  return demoSharedDocuments.filter((document) => document.clientId === clientId);
}

export function getClientLedger(clientId: string): PaymentLedgerEntry[] {
  return demoPaymentLedger
    .filter((entry) => entry.clientId === clientId)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function getClientIssues(clientId: string): PortalIssue[] {
  return demoPortalIssues.filter((issue) => issue.clientId === clientId);
}

export function getClientInspections(clientId: string): Inspection[] {
  return demoInspections.filter((inspection) => inspection.clientId === clientId);
}

export function getClientHandover(clientId: string): HandoverItem[] {
  return demoHandoverChecklist.filter((item) => item.clientId === clientId);
}

/** Progress updates explicitly shared with a client's project. */
export function getClientVisibleUpdates(clientId: string): ProgressUpdate[] {
  const client = getClient(clientId);
  if (!client) return [];
  return getProgressUpdates(client.projectId).filter((update) => update.sharedWithClient);
}

export function getDelayedTasks(projectId?: string): Task[] {
  const tasks = projectId ? getTasks(projectId) : demoTasks;
  return tasks.filter((task) => task.delayDays > 0).sort((a, b) => b.delayDays - a.delayDays);
}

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
import {
  demoClientActions,
  demoClientDecisions,
  demoCommunications,
  demoDelayNotices,
  demoDefectReports,
  demoDocumentChecklist,
  demoEstateAnnouncements,
  demoEstateAssets,
  demoJourney,
  demoManagementTransfers,
  demoReservations,
  demoServiceCharges,
  demoServiceRequests,
  demoSnags,
  demoVariations,
} from "./journey";
import type {
  ClientAccount,
  ClientAction,
  ClientCommunication,
  ClientDecision,
  DelayNotice,
  DefectReport,
  DocumentChecklistItem,
  EstateAnnouncementView,
  EstateAssetView,
  HandoverItem,
  Inspection,
  JourneyStep,
  ManagementTransferView,
  Milestone,
  PaymentLedgerEntry,
  PortalIssue,
  ProgressUpdate,
  Project,
  Report,
  Reservation,
  ServiceChargeView,
  ServiceRequestView,
  SharedDocument,
  Snag,
  Task,
  TeamMember,
  Unit,
  Variation,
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
export {
  demoJourney,
  demoClientActions,
  demoCommunications,
  demoDelayNotices,
  demoClientDecisions,
  demoVariations,
  demoSnags,
  demoDefectReports,
  demoReservations,
  demoDocumentChecklist,
  demoServiceRequests,
  demoEstateAnnouncements,
  demoServiceCharges,
  demoEstateAssets,
  demoManagementTransfers,
} from "./journey";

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

export function getClientActions(clientId: string): ClientAction[] {
  return demoClientActions.filter((action) => action.clientId === clientId);
}

/**
 * The communication timeline for a client. Only messages shared with the client
 * are returned, so an internal note is never listed here.
 */
export function getClientCommunications(clientId: string): ClientCommunication[] {
  return demoCommunications
    .filter(
      (communication) => communication.clientId === clientId && communication.sharedWithClient,
    )
    .sort((a, b) => b.sentOn.localeCompare(a.sentOn));
}

/** Every communication for a client, including internal notes — staff view only. */
export function getClientCommunicationsAll(clientId: string): ClientCommunication[] {
  return demoCommunications
    .filter((communication) => communication.clientId === clientId)
    .sort((a, b) => b.sentOn.localeCompare(a.sentOn));
}

export function getClientDelayNotices(clientId: string): DelayNotice[] {
  return demoDelayNotices.filter((notice) => notice.clientId === clientId);
}

export function getClientDecisions(clientId: string): ClientDecision[] {
  return demoClientDecisions.filter((decision) => decision.clientId === clientId);
}

export function getClientVariations(clientId: string): Variation[] {
  return demoVariations.filter((variation) => variation.clientId === clientId);
}

export function getClientSnags(clientId: string): Snag[] {
  return demoSnags.filter((snag) => snag.clientId === clientId);
}

export function getClientDefects(clientId: string): DefectReport[] {
  return demoDefectReports.filter((defect) => defect.clientId === clientId);
}

export function getClientReservations(clientId: string): Reservation[] {
  return demoReservations.filter((reservation) => reservation.clientId === clientId);
}

export function getClientDocumentChecklist(clientId: string): DocumentChecklistItem[] {
  return demoDocumentChecklist.filter((item) => item.clientId === clientId);
}

export function getClientServiceRequests(clientId: string): ServiceRequestView[] {
  return demoServiceRequests.filter((request) => request.clientId === clientId);
}

export function getClientServiceCharges(clientId: string): ServiceChargeView[] {
  return demoServiceCharges.filter((charge) => charge.clientId === clientId);
}

/** Published estate announcements for a development. */
export function getEstateAnnouncements(projectId: string): EstateAnnouncementView[] {
  return demoEstateAnnouncements.filter(
    (announcement) => announcement.projectId === projectId && announcement.status === "published",
  );
}

export function getEstateAssets(projectId: string): EstateAssetView[] {
  return demoEstateAssets.filter((asset) => asset.projectId === projectId);
}

/** Only the shared estate facilities — never another unit's private asset. */
export function getSharedEstateAssets(projectId: string): EstateAssetView[] {
  return getEstateAssets(projectId).filter((asset) => asset.shared);
}

export function getManagementTransfers(projectId: string): ManagementTransferView[] {
  return demoManagementTransfers.filter((transfer) => transfer.projectId === projectId);
}

export function getJourney(): JourneyStep[] {
  return demoJourney;
}

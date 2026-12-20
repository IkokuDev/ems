"use server";

import { revalidatePath } from "next/cache";
import {
  acceptPortalHandoverAppointment,
  acknowledgeDefect,
  acknowledgePortalCommunication,
  acknowledgePortalDecision,
  acknowledgePortalTransactionDocument,
  acknowledgeServiceRequest,
  addBudgetLine,
  addManagementTransferItem,
  addTaskDependency,
  approveBudget,
  approveClientCommunication,
  approveClientDecision,
  approveReport,
  approveVariation,
  archiveEstateAnnouncement,
  archiveProject,
  assignDefect,
  assignProjectMember,
  assignServiceRequest,
  assignSnag,
  cancelHandoverAppointment,
  cancelManagementTransfer,
  cancelPortalServiceRequest,
  cancelServiceRequest,
  changeClientLifecycleStage,
  classifyDefect,
  closeDefect,
  closeServiceRequest,
  completeHandoverAppointment,
  completeManagementTransfer,
  completePortalAction,
  confirmPortalDefect,
  confirmPortalHandoverAppointment,
  confirmPortalInspection,
  confirmPortalSnag,
  createAccessDevice,
  createAllocation,
  createAsset,
  createBudget,
  createBuilding,
  createClientAction,
  createClientCommunication,
  createClientDecision,
  createClientEnquiry,
  createClientIssue,
  createClientLifecycle,
  createCostEntry,
  createDefect,
  createDocument,
  createDocumentRequest,
  createEstateAnnouncement,
  createEstateAsset,
  createHandoverAppointment,
  createHandoverItem,
  createInspection,
  createInvitation,
  createManagementTransfer,
  createMilestone,
  createPaymentMilestone,
  createPhase,
  createProject,
  createReport,
  createReportTemplate,
  createReservation,
  createServiceCharge,
  createServiceRequest,
  createSiteUpdate,
  createSiteVisit,
  createSnag,
  createStakeholder,
  createTask,
  createTransactionDocument,
  createUnit,
  createVariation,
  createWarranty,
  decideDocument,
  deleteAccessDevice,
  deleteAllocation,
  deleteAsset,
  deleteBudget,
  deleteBudgetLine,
  deleteBuilding,
  deleteClientAction,
  deleteClientCommunication,
  deleteClientDecision,
  deleteClientEnquiry,
  deleteClientIssue,
  deleteCostEntry,
  deleteDefect,
  deleteDocument,
  deleteDocumentRequest,
  deleteEstateAnnouncement,
  deleteEstateAsset,
  deleteHandoverAppointment,
  deleteHandoverItem,
  deleteInspection,
  deleteManagementTransfer,
  deleteMilestone,
  deletePayment,
  deletePaymentMilestone,
  deletePhase,
  deleteReport,
  deleteReportTemplate,
  deleteReservation,
  deleteServiceCharge,
  deleteServiceRequest,
  deleteSiteUpdate,
  deleteSiteVisit,
  deleteSnag,
  deleteStakeholder,
  deleteTask,
  deleteTransactionDocument,
  deleteUnit,
  deleteVariation,
  deleteWarranty,
  escalateDefect,
  escalatePortalDefect,
  fetchDocumentDownloadUrl,
  fetchPortalDocumentDownloadUrl,
  grantStakeholderAccess,
  isApiError,
  issueAccessDevice,
  issueServiceCharge,
  markAllPortalNotificationsRead,
  markPortalNotificationRead,
  payServiceCharge,
  publishClientDecision,
  publishEstateAnnouncement,
  recordPayment,
  rejectVariation,
  removeMember,
  removeProjectMember,
  removeTaskDependency,
  reopenPortalDefect,
  reopenPortalSnag,
  requestDocumentVersionUpload,
  requestPortalReinspection,
  resolveDefect,
  resolveServiceRequest,
  resolveSnag,
  respondToClientIssue,
  respondToDefect,
  respondToPortalDecision,
  returnAccessDevice,
  reviewDocumentRequest,
  revokeClientCommunication,
  revokeInvitation,
  revokeStakeholderAccess,
  setAllocationStatus,
  setClientActionStatus,
  setClientEnquiryStatus,
  setReservationStatus,
  setSiteUpdateSharedWithClient,
  setSiteVisitStatus,
  setTransactionDocumentStatus,
  shareClientCommunication,
  shareDocument,
  shareReport,
  startManagementTransfer,
  submitClientCommunication,
  submitPortalDefect,
  submitPortalDocumentRequest,
  submitPortalServiceRequest,
  submitPortalSnag,
  submitVariation,
  updateAccessDevice,
  updateAsset,
  updateBudget,
  updateBudgetLine,
  updateBuilding,
  updateCostEntry,
  updateDefect,
  updateDocument,
  updateEstateAnnouncement,
  updateEstateAsset,
  updateHandoverAppointment,
  updateHandoverItem,
  updateInspection,
  updateManagementTransfer,
  updateManagementTransferItem,
  updateMember,
  updateMilestone,
  updateOrganisation,
  updatePayment,
  updatePaymentMilestone,
  updatePhase,
  updateProject,
  updateReport,
  updateReportTemplate,
  updateServiceCharge,
  updateServiceRequest,
  updateSiteUpdate,
  updateSnag,
  updateStakeholder,
  updateTask,
  updateUnit,
  updateVariation,
  updateWarranty,
  voidServiceCharge,
  withdrawClientDecision,
} from "@/lib/api";
import type { DocumentVersionInput } from "@/lib/api";
import { requireLiveSession } from "@/lib/session";
import type { ActionState, DocumentDownloadTicket, DocumentUploadTicket } from "./action-state";
import {
  checkboxValue,
  optionalText,
  readAccessDeviceInput,
  readAllocationInput,
  readAllocationStatusInput,
  readAssetInput,
  readBudgetInput,
  readBudgetLineInput,
  readBuildingInput,
  readClientActionInput,
  readClientActionStatusInput,
  readClientCommunicationInput,
  readClientDecisionInput,
  readClientEnquiryInput,
  readClientEnquiryStatusInput,
  readClientIssueInput,
  readClientIssueResponseInput,
  readClientLifecycleInput,
  readClientStageChangeInput,
  readCostEntryInput,
  readDefectAssignInput,
  readDefectClassifyInput,
  readDefectEscalateInput,
  readDefectInput,
  readDefectReopenInput,
  readDefectResolveInput,
  readDefectRespondInput,
  readDefectUpdateInput,
  readDocumentDecisionInput,
  readDocumentInput,
  readDocumentRequestInput,
  readDocumentRequestReviewInput,
  readDocumentUpdateInput,
  readEstateAnnouncementInput,
  readEstateAnnouncementUpdateInput,
  readEstateAssetInput,
  readHandoverAppointmentAcceptInput,
  readHandoverAppointmentInput,
  readHandoverAppointmentUpdateInput,
  readHandoverItemInput,
  readHandoverItemUpdateInput,
  readInspectionInput,
  readInspectionUpdateInput,
  readInvitationInput,
  readManagementTransferCancelInput,
  readManagementTransferCompleteInput,
  readManagementTransferInput,
  readManagementTransferUpdateInput,
  readMemberInput,
  readMilestoneInput,
  readOrganisationInput,
  readPaymentInput,
  readPaymentMilestoneInput,
  readPhaseInput,
  readPortalDecisionResponseInput,
  readPortalServiceRequestCancelInput,
  readPortalServiceRequestInput,
  readProjectInput,
  readProjectTeamInput,
  readReportInput,
  readReportTemplateInput,
  readReservationInput,
  readReservationStatusInput,
  readServiceChargeInput,
  readServiceRequestAssignInput,
  readServiceRequestCancelInput,
  readServiceRequestInput,
  readServiceRequestResolveInput,
  readServiceRequestUpdateInput,
  readSiteUpdateInput,
  readSiteVisitInput,
  readSiteVisitStatusInput,
  readSnagAssignInput,
  readSnagInput,
  readSnagReopenInput,
  readSnagResolveInput,
  readSnagUpdateInput,
  readStakeholderInput,
  readTaskInput,
  readTransactionDocumentInput,
  readTransactionDocumentStatusInput,
  readTransferItemInput,
  readTransferItemUpdateInput,
  readUnitInput,
  readVariationInput,
  readWarrantyInput,
  readWarrantyUpdateInput,
  requiredText,
} from "./parse";

/**
 * Server actions for every live-mode form.
 *
 * Each one resolves the signed-in session, calls the API, and revalidates the
 * affected route. Authorisation is never decided here: the API re-checks the
 * caller's role and the organisation the request is scoped to, so a permission
 * the interface failed to hide still cannot be exercised.
 */

function messageFor(error: unknown, fallback: string): string {
  return isApiError(error) ? error.message : fallback;
}

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

export async function createProjectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const input = readProjectInput(formData);

  if (input.name.trim().length < 2) {
    return { error: "A project name needs at least two characters.", success: null };
  }

  try {
    await createProject(session, input);
  } catch (error) {
    return { error: messageFor(error, "The project could not be created."), success: null };
  }

  revalidatePath("/projects");
  revalidatePath("/dashboard");

  return { error: null, success: `“${input.name}” was added to the portfolio.` };
}

export async function updateProjectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readProjectInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }

  try {
    await updateProject(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The project could not be saved."), success: null };
  }

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/projects");

  return { error: null, success: "Project details saved." };
}

export async function archiveProjectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }

  try {
    await archiveProject(session, projectId);
  } catch (error) {
    return { error: messageFor(error, "The project could not be archived."), success: null };
  }

  revalidatePath("/projects");
  revalidatePath("/dashboard");

  return { error: null, success: "Project archived." };
}

export async function assignProjectMemberAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readProjectTeamInput(formData);

  if (!projectId || !input.userId) {
    return { error: "Choose someone to add to the project.", success: null };
  }

  try {
    await assignProjectMember(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The project team could not be updated."), success: null };
  }

  revalidatePath(`/projects/${projectId}`);

  return { error: null, success: "Project team updated." };
}

export async function removeProjectMemberAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const membershipId = requiredText(formData, "membershipId");

  if (!projectId || !membershipId) {
    return { error: "The team member is missing from the form.", success: null };
  }

  try {
    await removeProjectMember(session, projectId, membershipId);
  } catch (error) {
    return { error: messageFor(error, "The team member could not be removed."), success: null };
  }

  revalidatePath(`/projects/${projectId}`);

  return { error: null, success: "Removed from the project team." };
}

/* ------------------------------------------------------------------ */
/* Staff directory and invitations                                     */
/* ------------------------------------------------------------------ */

export async function updateMemberAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const membershipId = requiredText(formData, "membershipId");

  if (!membershipId) {
    return { error: "The member is missing from the form.", success: null };
  }

  try {
    await updateMember(session, membershipId, readMemberInput(formData));
  } catch (error) {
    return { error: messageFor(error, "The member could not be updated."), success: null };
  }

  revalidatePath("/team");

  return { error: null, success: "Member updated." };
}

export async function removeMemberAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const membershipId = requiredText(formData, "membershipId");

  if (!membershipId) {
    return { error: "The member is missing from the form.", success: null };
  }

  try {
    await removeMember(session, membershipId);
  } catch (error) {
    return { error: messageFor(error, "The member could not be removed."), success: null };
  }

  revalidatePath("/team");

  return { error: null, success: "Member removed." };
}

export async function createInvitationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const input = readInvitationInput(formData);

  if (!input.email.includes("@")) {
    return { error: "Enter the email address to invite.", success: null };
  }

  let acceptToken: string;
  try {
    const result = await createInvitation(session, input);
    acceptToken = result.acceptToken;
  } catch (error) {
    return { error: messageFor(error, "The invitation could not be created."), success: null };
  }

  revalidatePath("/team");

  return {
    error: null,
    success: `Invitation created for ${input.email}. Send them the link below.`,
    secret: acceptToken,
  };
}

export async function revokeInvitationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const invitationId = requiredText(formData, "invitationId");

  if (!invitationId) {
    return { error: "The invitation is missing from the form.", success: null };
  }

  try {
    await revokeInvitation(session, invitationId);
  } catch (error) {
    return { error: messageFor(error, "The invitation could not be revoked."), success: null };
  }

  revalidatePath("/team");

  return { error: null, success: "Invitation revoked." };
}

/* ------------------------------------------------------------------ */
/* Organisation                                                        */
/* ------------------------------------------------------------------ */

export async function updateOrganisationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const input = readOrganisationInput(formData);

  if (input.name.trim().length < 2) {
    return { error: "The organisation name needs at least two characters.", success: null };
  }

  try {
    await updateOrganisation(session, input);
  } catch (error) {
    return { error: messageFor(error, "The organisation could not be saved."), success: null };
  }

  revalidatePath("/settings");
  revalidatePath("/dashboard");

  return { error: null, success: "Organisation profile saved." };
}

/* ------------------------------------------------------------------ */
/* Delivery structure                                                  */
/* ------------------------------------------------------------------ */

/** Every structure write happens on the project structure screen. */
function revalidateStructure(projectId: string): void {
  revalidatePath(`/projects/${projectId}/structure`);
  revalidatePath(`/projects/${projectId}`);
}

export async function createPhaseAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readPhaseInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "A phase name needs at least two characters.", success: null };
  }

  try {
    await createPhase(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The phase could not be created."), success: null };
  }

  revalidateStructure(projectId);
  return { error: null, success: `Phase “${input.name}” added.` };
}

export async function updatePhaseAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const phaseId = requiredText(formData, "phaseId");
  const input = readPhaseInput(formData);

  if (!projectId || !phaseId) {
    return { error: "The phase is missing from the form.", success: null };
  }

  try {
    await updatePhase(session, phaseId, input);
  } catch (error) {
    return { error: messageFor(error, "The phase could not be saved."), success: null };
  }

  revalidateStructure(projectId);
  return { error: null, success: "Phase saved." };
}

export async function deletePhaseAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const phaseId = requiredText(formData, "phaseId");

  if (!projectId || !phaseId) {
    return { error: "The phase is missing from the form.", success: null };
  }

  try {
    await deletePhase(session, phaseId);
  } catch (error) {
    return { error: messageFor(error, "The phase could not be removed."), success: null };
  }

  revalidateStructure(projectId);
  return { error: null, success: "Phase removed." };
}

export async function createBuildingAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readBuildingInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "A building name needs at least two characters.", success: null };
  }

  try {
    await createBuilding(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The building could not be created."), success: null };
  }

  revalidateStructure(projectId);
  return { error: null, success: `Building “${input.name}” added.` };
}

export async function updateBuildingAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const buildingId = requiredText(formData, "buildingId");
  const input = readBuildingInput(formData);

  if (!projectId || !buildingId) {
    return { error: "The building is missing from the form.", success: null };
  }

  try {
    await updateBuilding(session, buildingId, input);
  } catch (error) {
    return { error: messageFor(error, "The building could not be saved."), success: null };
  }

  revalidateStructure(projectId);
  return { error: null, success: "Building saved." };
}

export async function deleteBuildingAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const buildingId = requiredText(formData, "buildingId");

  if (!projectId || !buildingId) {
    return { error: "The building is missing from the form.", success: null };
  }

  try {
    await deleteBuilding(session, buildingId);
  } catch (error) {
    return { error: messageFor(error, "The building could not be removed."), success: null };
  }

  revalidateStructure(projectId);
  return { error: null, success: "Building removed." };
}

export async function createUnitAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readUnitInput(formData);

  if (!projectId || !input.buildingId) {
    return { error: "Choose the building this unit belongs to.", success: null };
  }
  if (input.name.trim().length < 1) {
    return { error: "Give the unit a name or number.", success: null };
  }

  try {
    await createUnit(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The unit could not be created."), success: null };
  }

  revalidateStructure(projectId);
  return { error: null, success: `Unit “${input.name}” added.` };
}

export async function updateUnitAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const unitId = requiredText(formData, "unitId");
  const input = readUnitInput(formData);

  if (!projectId || !unitId) {
    return { error: "The unit is missing from the form.", success: null };
  }

  try {
    await updateUnit(session, unitId, input);
  } catch (error) {
    return { error: messageFor(error, "The unit could not be saved."), success: null };
  }

  revalidateStructure(projectId);
  return { error: null, success: "Unit saved." };
}

export async function deleteUnitAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const unitId = requiredText(formData, "unitId");

  if (!projectId || !unitId) {
    return { error: "The unit is missing from the form.", success: null };
  }

  try {
    await deleteUnit(session, unitId);
  } catch (error) {
    return { error: messageFor(error, "The unit could not be removed."), success: null };
  }

  revalidateStructure(projectId);
  return { error: null, success: "Unit removed." };
}

export async function createAssetAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readAssetInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "An asset name needs at least two characters.", success: null };
  }

  try {
    await createAsset(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The asset could not be created."), success: null };
  }

  revalidateStructure(projectId);
  return { error: null, success: `Asset “${input.name}” added.` };
}

export async function updateAssetAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const assetId = requiredText(formData, "assetId");
  const input = readAssetInput(formData);

  if (!projectId || !assetId) {
    return { error: "The asset is missing from the form.", success: null };
  }

  try {
    await updateAsset(session, assetId, input);
  } catch (error) {
    return { error: messageFor(error, "The asset could not be saved."), success: null };
  }

  revalidateStructure(projectId);
  return { error: null, success: "Asset saved." };
}

export async function deleteAssetAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const assetId = requiredText(formData, "assetId");

  if (!projectId || !assetId) {
    return { error: "The asset is missing from the form.", success: null };
  }

  try {
    await deleteAsset(session, assetId);
  } catch (error) {
    return { error: messageFor(error, "The asset could not be removed."), success: null };
  }

  revalidateStructure(projectId);
  return { error: null, success: "Asset removed." };
}

/* ------------------------------------------------------------------ */
/* Delivery schedule                                                   */
/* ------------------------------------------------------------------ */

/** Every schedule write happens on the project schedule screen. */
function revalidateSchedule(projectId: string): void {
  revalidatePath(`/projects/${projectId}/schedule`);
  revalidatePath(`/projects/${projectId}`);
}

export async function createMilestoneAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readMilestoneInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "A milestone name needs at least two characters.", success: null };
  }

  try {
    await createMilestone(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The milestone could not be created."), success: null };
  }

  revalidateSchedule(projectId);
  return { error: null, success: `Milestone “${input.name}” added.` };
}

export async function updateMilestoneAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const milestoneId = requiredText(formData, "milestoneId");
  const input = readMilestoneInput(formData);

  if (!projectId || !milestoneId) {
    return { error: "The milestone is missing from the form.", success: null };
  }

  try {
    await updateMilestone(session, milestoneId, input);
  } catch (error) {
    return { error: messageFor(error, "The milestone could not be saved."), success: null };
  }

  revalidateSchedule(projectId);
  return { error: null, success: "Milestone saved." };
}

export async function deleteMilestoneAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const milestoneId = requiredText(formData, "milestoneId");

  if (!projectId || !milestoneId) {
    return { error: "The milestone is missing from the form.", success: null };
  }

  try {
    await deleteMilestone(session, milestoneId);
  } catch (error) {
    return { error: messageFor(error, "The milestone could not be removed."), success: null };
  }

  revalidateSchedule(projectId);
  return { error: null, success: "Milestone removed." };
}

export async function createTaskAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readTaskInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "A task name needs at least two characters.", success: null };
  }

  try {
    await createTask(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The task could not be created."), success: null };
  }

  revalidateSchedule(projectId);
  return { error: null, success: `Task “${input.name}” added.` };
}

export async function updateTaskAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const taskId = requiredText(formData, "taskId");
  const input = readTaskInput(formData);

  if (!projectId || !taskId) {
    return { error: "The task is missing from the form.", success: null };
  }

  try {
    await updateTask(session, taskId, input);
  } catch (error) {
    return { error: messageFor(error, "The task could not be saved."), success: null };
  }

  revalidateSchedule(projectId);
  return { error: null, success: "Task saved." };
}

export async function deleteTaskAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const taskId = requiredText(formData, "taskId");

  if (!projectId || !taskId) {
    return { error: "The task is missing from the form.", success: null };
  }

  try {
    await deleteTask(session, taskId);
  } catch (error) {
    return { error: messageFor(error, "The task could not be removed."), success: null };
  }

  revalidateSchedule(projectId);
  return { error: null, success: "Task removed." };
}

export async function addTaskDependencyAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const taskId = requiredText(formData, "taskId");
  const dependsOnTaskId = requiredText(formData, "dependsOnTaskId");

  if (!projectId || !taskId || !dependsOnTaskId) {
    return { error: "Choose a task for this dependency first.", success: null };
  }

  if (taskId === dependsOnTaskId) {
    return { error: "A task cannot depend on itself.", success: null };
  }

  try {
    await addTaskDependency(session, taskId, dependsOnTaskId);
  } catch (error) {
    return { error: messageFor(error, "The dependency could not be added."), success: null };
  }

  revalidateSchedule(projectId);
  return { error: null, success: "Dependency added." };
}

export async function removeTaskDependencyAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const taskId = requiredText(formData, "taskId");
  const dependsOnTaskId = requiredText(formData, "dependsOnTaskId");

  if (!projectId || !taskId || !dependsOnTaskId) {
    return { error: "The dependency is missing from the form.", success: null };
  }

  try {
    await removeTaskDependency(session, taskId, dependsOnTaskId);
  } catch (error) {
    return { error: messageFor(error, "The dependency could not be removed."), success: null };
  }

  revalidateSchedule(projectId);
  return { error: null, success: "Dependency removed." };
}

/* ------------------------------------------------------------------ */
/* Site updates                                                        */
/* ------------------------------------------------------------------ */

/** Every site-update write happens on the project's site-updates screen. */
function revalidateSiteUpdates(projectId: string): void {
  revalidatePath(`/projects/${projectId}/site-updates`);
  revalidatePath(`/projects/${projectId}`);
}

export async function createSiteUpdateAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readSiteUpdateInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.title.trim().length < 2) {
    return { error: "A site update needs a title of at least two characters.", success: null };
  }
  if (input.summary.trim().length < 1) {
    return { error: "Write a short summary of the progress made.", success: null };
  }

  try {
    await createSiteUpdate(session, projectId, {
      ...input,
      sharedWithClient: checkboxValue(formData, "sharedWithClient"),
    });
  } catch (error) {
    return { error: messageFor(error, "The site update could not be filed."), success: null };
  }

  revalidateSiteUpdates(projectId);
  return { error: null, success: `Site update “${input.title}” filed.` };
}

export async function updateSiteUpdateAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const siteUpdateId = requiredText(formData, "siteUpdateId");
  const input = readSiteUpdateInput(formData);

  if (!projectId || !siteUpdateId) {
    return { error: "The site update is missing from the form.", success: null };
  }
  if (input.title.trim().length < 2) {
    return { error: "A site update needs a title of at least two characters.", success: null };
  }
  if (input.summary.trim().length < 1) {
    return { error: "Write a short summary of the progress made.", success: null };
  }

  try {
    await updateSiteUpdate(session, siteUpdateId, input);
  } catch (error) {
    return { error: messageFor(error, "The site update could not be saved."), success: null };
  }

  revalidateSiteUpdates(projectId);
  return { error: null, success: "Site update saved." };
}

export async function deleteSiteUpdateAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const siteUpdateId = requiredText(formData, "siteUpdateId");

  if (!projectId || !siteUpdateId) {
    return { error: "The site update is missing from the form.", success: null };
  }

  try {
    await deleteSiteUpdate(session, siteUpdateId);
  } catch (error) {
    return { error: messageFor(error, "The site update could not be removed."), success: null };
  }

  revalidateSiteUpdates(projectId);
  return { error: null, success: "Site update removed." };
}

export async function setSiteUpdateSharedWithClientAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const siteUpdateId = requiredText(formData, "siteUpdateId");
  const shared = requiredText(formData, "shared") === "true";

  if (!projectId || !siteUpdateId) {
    return { error: "The site update is missing from the form.", success: null };
  }

  try {
    await setSiteUpdateSharedWithClient(session, siteUpdateId, shared);
  } catch (error) {
    return { error: messageFor(error, "The sharing setting could not be changed."), success: null };
  }

  revalidateSiteUpdates(projectId);
  return { error: null, success: shared ? "Shared with the client." : "Hidden from the client." };
}

/* ------------------------------------------------------------------ */
/* Budgets                                                             */
/* ------------------------------------------------------------------ */

/** Every budget write happens on the project's finance screen. */
function revalidateFinance(projectId: string): void {
  revalidatePath(`/projects/${projectId}/finance`);
  revalidatePath(`/projects/${projectId}`);
}

export async function createBudgetAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readBudgetInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "A budget name needs at least two characters.", success: null };
  }

  try {
    await createBudget(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The budget could not be created."), success: null };
  }

  revalidateFinance(projectId);
  return { error: null, success: `Budget “${input.name}” created.` };
}

export async function updateBudgetAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const budgetId = requiredText(formData, "budgetId");
  const input = readBudgetInput(formData);

  if (!projectId || !budgetId) {
    return { error: "The budget is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "A budget name needs at least two characters.", success: null };
  }

  try {
    await updateBudget(session, budgetId, { name: input.name, notes: input.notes });
  } catch (error) {
    return { error: messageFor(error, "The budget could not be saved."), success: null };
  }

  revalidateFinance(projectId);
  return { error: null, success: "Budget saved." };
}

export async function approveBudgetAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const budgetId = requiredText(formData, "budgetId");

  if (!projectId || !budgetId) {
    return { error: "The budget is missing from the form.", success: null };
  }

  try {
    await approveBudget(session, budgetId);
  } catch (error) {
    return { error: messageFor(error, "The budget could not be approved."), success: null };
  }

  revalidateFinance(projectId);
  return { error: null, success: "Budget approved and frozen." };
}

export async function deleteBudgetAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const budgetId = requiredText(formData, "budgetId");

  if (!projectId || !budgetId) {
    return { error: "The budget is missing from the form.", success: null };
  }

  try {
    await deleteBudget(session, budgetId);
  } catch (error) {
    return { error: messageFor(error, "The budget could not be removed."), success: null };
  }

  revalidateFinance(projectId);
  return { error: null, success: "Budget removed." };
}

export async function addBudgetLineAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const budgetId = requiredText(formData, "budgetId");
  const input = readBudgetLineInput(formData);

  if (!projectId || !budgetId) {
    return { error: "The budget is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "A budget line needs a name of at least two characters.", success: null };
  }
  if (!(input.amount > 0)) {
    return { error: "Enter how much this line allocates.", success: null };
  }

  try {
    await addBudgetLine(session, budgetId, input);
  } catch (error) {
    return { error: messageFor(error, "The budget line could not be added."), success: null };
  }

  revalidateFinance(projectId);
  return { error: null, success: `Budget line “${input.name}” added.` };
}

export async function updateBudgetLineAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const budgetLineId = requiredText(formData, "budgetLineId");
  const input = readBudgetLineInput(formData);

  if (!projectId || !budgetLineId) {
    return { error: "The budget line is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "A budget line needs a name of at least two characters.", success: null };
  }
  if (!(input.amount > 0)) {
    return { error: "Enter how much this line allocates.", success: null };
  }

  try {
    await updateBudgetLine(session, budgetLineId, input);
  } catch (error) {
    return { error: messageFor(error, "The budget line could not be saved."), success: null };
  }

  revalidateFinance(projectId);
  return { error: null, success: "Budget line saved." };
}

export async function deleteBudgetLineAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const budgetLineId = requiredText(formData, "budgetLineId");

  if (!projectId || !budgetLineId) {
    return { error: "The budget line is missing from the form.", success: null };
  }

  try {
    await deleteBudgetLine(session, budgetLineId);
  } catch (error) {
    return { error: messageFor(error, "The budget line could not be removed."), success: null };
  }

  revalidateFinance(projectId);
  return { error: null, success: "Budget line removed." };
}

/* ------------------------------------------------------------------ */
/* Cost entries                                                        */
/* ------------------------------------------------------------------ */

export async function createCostEntryAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readCostEntryInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "A cost entry needs a name of at least two characters.", success: null };
  }
  if (!(input.amount > 0)) {
    return { error: "Enter how much this cost is.", success: null };
  }

  try {
    await createCostEntry(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The cost entry could not be recorded."), success: null };
  }

  revalidateFinance(projectId);
  return { error: null, success: `Cost entry “${input.name}” recorded.` };
}

export async function updateCostEntryAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const costEntryId = requiredText(formData, "costEntryId");
  const input = readCostEntryInput(formData);

  if (!projectId || !costEntryId) {
    return { error: "The cost entry is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "A cost entry needs a name of at least two characters.", success: null };
  }
  if (!(input.amount > 0)) {
    return { error: "Enter how much this cost is.", success: null };
  }

  try {
    await updateCostEntry(session, costEntryId, input);
  } catch (error) {
    return { error: messageFor(error, "The cost entry could not be saved."), success: null };
  }

  revalidateFinance(projectId);
  return { error: null, success: "Cost entry saved." };
}

export async function deleteCostEntryAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const costEntryId = requiredText(formData, "costEntryId");

  if (!projectId || !costEntryId) {
    return { error: "The cost entry is missing from the form.", success: null };
  }

  try {
    await deleteCostEntry(session, costEntryId);
  } catch (error) {
    return { error: messageFor(error, "The cost entry could not be removed."), success: null };
  }

  revalidateFinance(projectId);
  return { error: null, success: "Cost entry removed." };
}

/* ------------------------------------------------------------------ */
/* Payment plan and receipts                                           */
/* ------------------------------------------------------------------ */

/** Every payment-plan write happens between the finance and payments screens. */
function revalidatePayments(projectId: string): void {
  revalidatePath(`/projects/${projectId}/finance/payments`);
  revalidatePath(`/projects/${projectId}/finance`);
  revalidatePath(`/projects/${projectId}`);
}

export async function createPaymentMilestoneAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readPaymentMilestoneInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "A milestone needs a name of at least two characters.", success: null };
  }
  if (!(input.amount > 0)) {
    return { error: "Enter how much this milestone is due to receive.", success: null };
  }

  try {
    await createPaymentMilestone(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The payment milestone could not be added."), success: null };
  }

  revalidatePayments(projectId);
  return { error: null, success: `Payment milestone “${input.name}” added.` };
}

export async function updatePaymentMilestoneAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const paymentMilestoneId = requiredText(formData, "paymentMilestoneId");
  const input = readPaymentMilestoneInput(formData);

  if (!projectId || !paymentMilestoneId) {
    return { error: "The payment milestone is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "A milestone needs a name of at least two characters.", success: null };
  }
  if (!(input.amount > 0)) {
    return { error: "Enter how much this milestone is due to receive.", success: null };
  }

  try {
    await updatePaymentMilestone(session, paymentMilestoneId, input);
  } catch (error) {
    return { error: messageFor(error, "The payment milestone could not be saved."), success: null };
  }

  revalidatePayments(projectId);
  return { error: null, success: "Payment milestone saved." };
}

export async function deletePaymentMilestoneAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const paymentMilestoneId = requiredText(formData, "paymentMilestoneId");

  if (!projectId || !paymentMilestoneId) {
    return { error: "The payment milestone is missing from the form.", success: null };
  }

  try {
    await deletePaymentMilestone(session, paymentMilestoneId);
  } catch (error) {
    return {
      error: messageFor(error, "The payment milestone could not be removed."),
      success: null,
    };
  }

  revalidatePayments(projectId);
  return { error: null, success: "Payment milestone removed." };
}

export async function recordPaymentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readPaymentInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (!(input.amount > 0)) {
    return { error: "Enter how much was received.", success: null };
  }

  try {
    await recordPayment(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The payment could not be recorded."), success: null };
  }

  revalidatePayments(projectId);
  return { error: null, success: "Payment recorded." };
}

export async function updatePaymentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const paymentId = requiredText(formData, "paymentId");
  const input = readPaymentInput(formData);

  if (!projectId || !paymentId) {
    return { error: "The payment is missing from the form.", success: null };
  }
  if (!(input.amount > 0)) {
    return { error: "Enter how much was received.", success: null };
  }

  try {
    await updatePayment(session, paymentId, input);
  } catch (error) {
    return { error: messageFor(error, "The payment could not be saved."), success: null };
  }

  revalidatePayments(projectId);
  return { error: null, success: "Payment saved." };
}

export async function deletePaymentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const paymentId = requiredText(formData, "paymentId");

  if (!projectId || !paymentId) {
    return { error: "The payment is missing from the form.", success: null };
  }

  try {
    await deletePayment(session, paymentId);
  } catch (error) {
    return { error: messageFor(error, "The payment could not be removed."), success: null };
  }

  revalidatePayments(projectId);
  return { error: null, success: "Payment removed." };
}

/* ------------------------------------------------------------------ */
/* Variations (change orders)                                          */
/* ------------------------------------------------------------------ */

/** Every variation write happens between the finance and variations screens. */
function revalidateVariations(projectId: string): void {
  revalidatePath(`/projects/${projectId}/finance/variations`);
  revalidatePath(`/projects/${projectId}/finance`);
  revalidatePath(`/projects/${projectId}`);
}

export async function createVariationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readVariationInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.title.trim().length < 2) {
    return { error: "A variation needs a title of at least two characters.", success: null };
  }
  if (!(input.amount > 0)) {
    return { error: "Enter the value the variation changes the contract by.", success: null };
  }

  try {
    await createVariation(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The variation could not be raised."), success: null };
  }

  revalidateVariations(projectId);
  return { error: null, success: `Variation “${input.title}” raised.` };
}

export async function updateVariationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const variationId = requiredText(formData, "variationId");
  const input = readVariationInput(formData);

  if (!projectId || !variationId) {
    return { error: "The variation is missing from the form.", success: null };
  }
  if (input.title.trim().length < 2) {
    return { error: "A variation needs a title of at least two characters.", success: null };
  }
  if (!(input.amount > 0)) {
    return { error: "Enter the value the variation changes the contract by.", success: null };
  }

  try {
    await updateVariation(session, variationId, input);
  } catch (error) {
    return { error: messageFor(error, "The variation could not be saved."), success: null };
  }

  revalidateVariations(projectId);
  return { error: null, success: "Variation saved." };
}

export async function submitVariationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const variationId = requiredText(formData, "variationId");

  if (!projectId || !variationId) {
    return { error: "The variation is missing from the form.", success: null };
  }

  try {
    await submitVariation(session, variationId);
  } catch (error) {
    return { error: messageFor(error, "The variation could not be submitted."), success: null };
  }

  revalidateVariations(projectId);
  return { error: null, success: "Variation submitted for a decision." };
}

export async function approveVariationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const variationId = requiredText(formData, "variationId");

  if (!projectId || !variationId) {
    return { error: "The variation is missing from the form.", success: null };
  }

  try {
    await approveVariation(session, variationId);
  } catch (error) {
    return { error: messageFor(error, "The variation could not be approved."), success: null };
  }

  revalidateVariations(projectId);
  return { error: null, success: "Variation approved." };
}

export async function rejectVariationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const variationId = requiredText(formData, "variationId");

  if (!projectId || !variationId) {
    return { error: "The variation is missing from the form.", success: null };
  }

  try {
    await rejectVariation(session, variationId);
  } catch (error) {
    return { error: messageFor(error, "The variation could not be rejected."), success: null };
  }

  revalidateVariations(projectId);
  return { error: null, success: "Variation rejected." };
}

export async function deleteVariationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const variationId = requiredText(formData, "variationId");

  if (!projectId || !variationId) {
    return { error: "The variation is missing from the form.", success: null };
  }

  try {
    await deleteVariation(session, variationId);
  } catch (error) {
    return { error: messageFor(error, "The variation could not be removed."), success: null };
  }

  revalidateVariations(projectId);
  return { error: null, success: "Variation removed." };
}

/* ------------------------------------------------------------------ */
/* Report templates (organisation-wide)                                */
/* ------------------------------------------------------------------ */

/** Report templates are reusable across the portfolio, so they live on /reports. */
function revalidateReportTemplates(): void {
  revalidatePath("/reports");
}

export async function createReportTemplateAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const input = readReportTemplateInput(formData);

  if (input.name.trim().length < 2) {
    return { error: "A template name needs at least two characters.", success: null };
  }
  if (input.sections.length === 0) {
    return { error: "Add at least one section, one per line.", success: null };
  }

  try {
    await createReportTemplate(session, input);
  } catch (error) {
    return { error: messageFor(error, "The template could not be created."), success: null };
  }

  revalidateReportTemplates();
  return { error: null, success: `Template “${input.name}” created.` };
}

export async function updateReportTemplateAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const templateId = requiredText(formData, "templateId");
  const input = readReportTemplateInput(formData);

  if (!templateId) {
    return { error: "The template is missing from the form.", success: null };
  }
  if (input.name.trim().length < 2) {
    return { error: "A template name needs at least two characters.", success: null };
  }
  if (input.sections.length === 0) {
    return { error: "Add at least one section, one per line.", success: null };
  }

  try {
    await updateReportTemplate(session, templateId, input);
  } catch (error) {
    return { error: messageFor(error, "The template could not be saved."), success: null };
  }

  revalidateReportTemplates();
  return { error: null, success: "Template saved." };
}

export async function deleteReportTemplateAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const templateId = requiredText(formData, "templateId");

  if (!templateId) {
    return { error: "The template is missing from the form.", success: null };
  }

  try {
    await deleteReportTemplate(session, templateId);
  } catch (error) {
    return { error: messageFor(error, "The template could not be removed."), success: null };
  }

  revalidateReportTemplates();
  return { error: null, success: "Template removed." };
}

/* ------------------------------------------------------------------ */
/* Generated reports (project-scoped)                                  */
/* ------------------------------------------------------------------ */

/** A report write touches the project reports screen and the portfolio register. */
function revalidateProjectReports(projectId: string): void {
  revalidatePath(`/projects/${projectId}/reports`);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/reports");
}

export async function createReportAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readReportInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.title.trim().length < 2) {
    return { error: "A report needs a title of at least two characters.", success: null };
  }
  if (input.summary.trim().length < 1) {
    return { error: "Write a short summary of the period.", success: null };
  }

  try {
    await createReport(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The report could not be prepared."), success: null };
  }

  revalidateProjectReports(projectId);
  return { error: null, success: `Report “${input.title}” prepared.` };
}

export async function updateReportAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const reportId = requiredText(formData, "reportId");
  const input = readReportInput(formData);

  if (!projectId || !reportId) {
    return { error: "The report is missing from the form.", success: null };
  }
  if (input.title.trim().length < 2) {
    return { error: "A report needs a title of at least two characters.", success: null };
  }
  if (input.summary.trim().length < 1) {
    return { error: "Write a short summary of the period.", success: null };
  }

  try {
    await updateReport(session, reportId, input);
  } catch (error) {
    return { error: messageFor(error, "The report could not be saved."), success: null };
  }

  revalidateProjectReports(projectId);
  return { error: null, success: "Report saved." };
}

export async function approveReportAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const reportId = requiredText(formData, "reportId");

  if (!projectId || !reportId) {
    return { error: "The report is missing from the form.", success: null };
  }

  try {
    await approveReport(session, reportId);
  } catch (error) {
    return { error: messageFor(error, "The report could not be approved."), success: null };
  }

  revalidateProjectReports(projectId);
  return { error: null, success: "Report approved and frozen." };
}

export async function setReportSharedAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const reportId = requiredText(formData, "reportId");
  const shared = requiredText(formData, "shared") === "true";

  if (!projectId || !reportId) {
    return { error: "The report is missing from the form.", success: null };
  }

  try {
    await shareReport(session, reportId, shared);
  } catch (error) {
    return { error: messageFor(error, "The sharing setting could not be changed."), success: null };
  }

  revalidateProjectReports(projectId);
  return { error: null, success: shared ? "Shared with the client." : "Hidden from the client." };
}

export async function deleteReportAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const reportId = requiredText(formData, "reportId");

  if (!projectId || !reportId) {
    return { error: "The report is missing from the form.", success: null };
  }

  try {
    await deleteReport(session, reportId);
  } catch (error) {
    return { error: messageFor(error, "The report could not be removed."), success: null };
  }

  revalidateProjectReports(projectId);
  return { error: null, success: "Report removed." };
}

/* ------------------------------------------------------------------ */
/* Client register (stakeholders)                                      */
/* ------------------------------------------------------------------ */

/** Every client-register write happens on /clients. */
function revalidateClients(): void {
  revalidatePath("/clients");
}

export async function createStakeholderAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readStakeholderInput(formData);

  if (!projectId) {
    return { error: "Choose the project this person is connected to.", success: null };
  }
  if (input.name.length < 2) {
    return { error: "A client name needs at least two characters.", success: null };
  }
  if (!input.email.includes("@")) {
    return { error: "Enter a valid email address for this person.", success: null };
  }

  try {
    await createStakeholder(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The client could not be added."), success: null };
  }

  revalidateClients();
  return { error: null, success: `${input.name} was added to the client register.` };
}

export async function updateStakeholderAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const stakeholderId = requiredText(formData, "stakeholderId");
  const input = readStakeholderInput(formData);

  if (!stakeholderId) {
    return { error: "The client is missing from the form.", success: null };
  }
  if (input.name.length < 2) {
    return { error: "A client name needs at least two characters.", success: null };
  }
  if (!input.email.includes("@")) {
    return { error: "Enter a valid email address for this person.", success: null };
  }

  try {
    await updateStakeholder(session, stakeholderId, input);
  } catch (error) {
    return { error: messageFor(error, "The client could not be saved."), success: null };
  }

  revalidateClients();
  return { error: null, success: "Client saved." };
}

export async function deleteStakeholderAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const stakeholderId = requiredText(formData, "stakeholderId");

  if (!stakeholderId) {
    return { error: "The client is missing from the form.", success: null };
  }

  try {
    await deleteStakeholder(session, stakeholderId);
  } catch (error) {
    return { error: messageFor(error, "The client could not be removed."), success: null };
  }

  revalidateClients();
  return { error: null, success: "Client removed from the register." };
}

export async function grantStakeholderAccessAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const stakeholderId = requiredText(formData, "stakeholderId");
  const userId = requiredText(formData, "userId");

  if (!stakeholderId) {
    return { error: "The client is missing from the form.", success: null };
  }
  if (!userId) {
    return { error: "Choose the account to link to this client.", success: null };
  }

  try {
    await grantStakeholderAccess(session, stakeholderId, userId);
  } catch (error) {
    return { error: messageFor(error, "Portal access could not be granted."), success: null };
  }

  revalidateClients();
  return { error: null, success: "Portal access granted." };
}

export async function revokeStakeholderAccessAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const stakeholderId = requiredText(formData, "stakeholderId");

  if (!stakeholderId) {
    return { error: "The client is missing from the form.", success: null };
  }

  try {
    await revokeStakeholderAccess(session, stakeholderId);
  } catch (error) {
    return { error: messageFor(error, "Portal access could not be withdrawn."), success: null };
  }

  revalidateClients();
  return { error: null, success: "Portal access withdrawn." };
}

/* ------------------------------------------------------------------ */
/* Client relations (issues, inspections, handover)                    */
/* ------------------------------------------------------------------ */

/** Every client-relations write happens on the project's own screen. */
function revalidateClientRelations(projectId: string): void {
  revalidatePath(`/projects/${projectId}/client-relations`);
  revalidatePath(`/projects/${projectId}`);
}

export async function createClientIssueAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readClientIssueInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (!input.stakeholderId) {
    return { error: "Choose the client this concerns.", success: null };
  }
  if (input.title.length < 2) {
    return { error: "A title needs at least two characters.", success: null };
  }

  try {
    await createClientIssue(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The issue could not be logged."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: `Logged against ${input.title}.` };
}

export async function respondToClientIssueAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const issueId = requiredText(formData, "issueId");
  const input = readClientIssueResponseInput(formData);

  if (!issueId) {
    return { error: "The issue is missing from the form.", success: null };
  }
  if (input.response.length < 2) {
    return { error: "Write a response before sending it.", success: null };
  }

  try {
    await respondToClientIssue(session, issueId, input);
  } catch (error) {
    return { error: messageFor(error, "The response could not be saved."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "The client's issue was answered." };
}

export async function deleteClientIssueAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const issueId = requiredText(formData, "issueId");

  if (!issueId) {
    return { error: "The issue is missing from the form.", success: null };
  }

  try {
    await deleteClientIssue(session, issueId);
  } catch (error) {
    return { error: messageFor(error, "The issue could not be removed."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Issue removed." };
}

export async function createInspectionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readInspectionInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }

  try {
    await createInspection(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The inspection could not be scheduled."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Inspection recorded." };
}

export async function updateInspectionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const inspectionId = requiredText(formData, "inspectionId");
  const input = readInspectionUpdateInput(formData);

  if (!inspectionId) {
    return { error: "The inspection is missing from the form.", success: null };
  }

  try {
    await updateInspection(session, inspectionId, input);
  } catch (error) {
    return { error: messageFor(error, "The inspection could not be saved."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Inspection updated." };
}

export async function deleteInspectionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const inspectionId = requiredText(formData, "inspectionId");

  if (!inspectionId) {
    return { error: "The inspection is missing from the form.", success: null };
  }

  try {
    await deleteInspection(session, inspectionId);
  } catch (error) {
    return { error: messageFor(error, "The inspection could not be removed."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Inspection removed." };
}

export async function createHandoverItemAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readHandoverItemInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.label.length === 0) {
    return { error: "A handover step needs a label.", success: null };
  }

  try {
    await createHandoverItem(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The step could not be added."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: `${input.label} was added to the checklist.` };
}

export async function updateHandoverItemAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const handoverItemId = requiredText(formData, "handoverItemId");
  const input = readHandoverItemUpdateInput(formData);

  if (!handoverItemId) {
    return { error: "The handover step is missing from the form.", success: null };
  }

  try {
    await updateHandoverItem(session, handoverItemId, input);
  } catch (error) {
    return { error: messageFor(error, "The step could not be saved."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Handover step updated." };
}

export async function deleteHandoverItemAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const handoverItemId = requiredText(formData, "handoverItemId");

  if (!handoverItemId) {
    return { error: "The handover step is missing from the form.", success: null };
  }

  try {
    await deleteHandoverItem(session, handoverItemId);
  } catch (error) {
    return { error: messageFor(error, "The step could not be removed."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Handover step removed." };
}

/* ------------------------------------------------------------------ */
/* Documents (project register, versions, approvals)                   */
/* ------------------------------------------------------------------ */

/** A document write touches the project register, the portfolio register, and the portal. */
function revalidateProjectDocuments(projectId: string): void {
  revalidatePath(`/projects/${projectId}/documents`);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/documents");
  revalidatePath("/portal");
}

export async function createDocumentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readDocumentInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.title.trim().length < 2) {
    return { error: "A document needs a title of at least two characters.", success: null };
  }

  try {
    await createDocument(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The document could not be registered."), success: null };
  }

  revalidateProjectDocuments(projectId);
  return { error: null, success: `“${input.title}” registered. Upload a file to activate it.` };
}

export async function updateDocumentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const documentId = requiredText(formData, "documentId");
  const input = readDocumentUpdateInput(formData);

  if (!projectId || !documentId) {
    return { error: "The document is missing from the form.", success: null };
  }
  if (input.title !== undefined && input.title.trim().length < 2) {
    return { error: "A document needs a title of at least two characters.", success: null };
  }

  try {
    await updateDocument(session, documentId, input);
  } catch (error) {
    return { error: messageFor(error, "The document could not be saved."), success: null };
  }

  revalidateProjectDocuments(projectId);
  return { error: null, success: "Document saved." };
}

/**
 * Reserve a version and return the bounded PUT the browser uploads to. The file
 * bytes never pass through the application server; only the metadata does. The
 * version is recorded server-side, so an upload that fails in the browser still
 * leaves a traceable version row.
 */
export async function beginDocumentVersionUploadAction(
  documentId: string,
  projectId: string,
  input: DocumentVersionInput,
): Promise<DocumentUploadTicket> {
  const session = await requireLiveSession();

  if (!documentId) {
    return { error: "The document is missing.", url: null, method: null, contentType: null };
  }
  if (input.sizeBytes <= 0) {
    return { error: "Choose a file to upload.", url: null, method: null, contentType: null };
  }

  try {
    const ticket = await requestDocumentVersionUpload(session, documentId, input);
    revalidateProjectDocuments(projectId);
    return {
      error: null,
      url: ticket.upload.url,
      method: ticket.upload.method,
      contentType: ticket.upload.contentType,
    };
  } catch (error) {
    return {
      error: messageFor(error, "The upload could not be started."),
      url: null,
      method: null,
      contentType: null,
    };
  }
}

/** Issue a short-lived signed link for one version of a staff-visible document. */
export async function documentDownloadUrlAction(
  documentId: string,
  versionId: string,
): Promise<DocumentDownloadTicket> {
  const session = await requireLiveSession();

  try {
    const ticket = await fetchDocumentDownloadUrl(session, documentId, versionId);
    return { error: null, url: ticket.url };
  } catch (error) {
    return { error: messageFor(error, "A download link could not be issued."), url: null };
  }
}

/** Issue a short-lived signed link through the client's own portal relationship. */
export async function portalDocumentDownloadUrlAction(
  projectId: string,
  documentId: string,
  versionId: string,
): Promise<DocumentDownloadTicket> {
  const session = await requireLiveSession();

  try {
    const ticket = await fetchPortalDocumentDownloadUrl(session, projectId, documentId, versionId);
    return { error: null, url: ticket.url };
  } catch (error) {
    return { error: messageFor(error, "A download link could not be issued."), url: null };
  }
}

export async function decideDocumentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const documentId = requiredText(formData, "documentId");
  const input = readDocumentDecisionInput(formData);

  if (!projectId || !documentId) {
    return { error: "The document is missing from the form.", success: null };
  }

  try {
    await decideDocument(session, documentId, input);
  } catch (error) {
    return { error: messageFor(error, "The decision could not be recorded."), success: null };
  }

  revalidateProjectDocuments(projectId);
  return {
    error: null,
    success: input.decision === "APPROVED" ? "Document approved." : "Document rejected.",
  };
}

export async function setDocumentSharedAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const documentId = requiredText(formData, "documentId");
  const shared = requiredText(formData, "shared") === "true";

  if (!projectId || !documentId) {
    return { error: "The document is missing from the form.", success: null };
  }

  try {
    await shareDocument(session, documentId, shared);
  } catch (error) {
    return { error: messageFor(error, "The sharing setting could not be changed."), success: null };
  }

  revalidateProjectDocuments(projectId);
  return { error: null, success: shared ? "Shared with the client." : "Hidden from the client." };
}

export async function deleteDocumentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const documentId = requiredText(formData, "documentId");

  if (!projectId || !documentId) {
    return { error: "The document is missing from the form.", success: null };
  }

  try {
    await deleteDocument(session, documentId);
  } catch (error) {
    return { error: messageFor(error, "The document could not be removed."), success: null };
  }

  revalidateProjectDocuments(projectId);
  return { error: null, success: "Document removed." };
}

/* ------------------------------------------------------------------ */
/* Client engagement (lifecycle, actions, communication, decisions)    */
/* ------------------------------------------------------------------ */

/** An engagement write touches the project screen and the client's portal. */
function revalidateClientEngagement(projectId: string): void {
  revalidateClientRelations(projectId);
  revalidatePath("/portal");
}

export async function createClientLifecycleAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readClientLifecycleInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (!input.stakeholderId) {
    return { error: "Choose the client this lifecycle belongs to.", success: null };
  }

  try {
    await createClientLifecycle(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The lifecycle could not be opened."), success: null };
  }

  revalidateClientEngagement(projectId);
  return { error: null, success: "Client lifecycle opened." };
}

export async function changeClientStageAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const lifecycleId = requiredText(formData, "lifecycleId");
  const input = readClientStageChangeInput(formData);

  if (!lifecycleId) {
    return { error: "The lifecycle is missing from the form.", success: null };
  }

  try {
    await changeClientLifecycleStage(session, lifecycleId, input);
  } catch (error) {
    return { error: messageFor(error, "The stage could not be changed."), success: null };
  }

  revalidateClientEngagement(projectId);
  return { error: null, success: "Stage updated." };
}

export async function createClientActionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readClientActionInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (!input.stakeholderId) {
    return { error: "Choose the client this action is for.", success: null };
  }
  if (input.title.length < 2) {
    return { error: "An action needs a title of at least two characters.", success: null };
  }

  try {
    await createClientAction(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The action could not be created."), success: null };
  }

  revalidateClientEngagement(projectId);
  return { error: null, success: `“${input.title}” was added.` };
}

export async function setClientActionStatusAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const actionId = requiredText(formData, "actionId");
  const input = readClientActionStatusInput(formData);

  if (!actionId) {
    return { error: "The action is missing from the form.", success: null };
  }

  try {
    await setClientActionStatus(session, actionId, input.status);
  } catch (error) {
    return { error: messageFor(error, "The action status could not be changed."), success: null };
  }

  revalidateClientEngagement(projectId);
  return { error: null, success: "Action status updated." };
}

export async function deleteClientActionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const actionId = requiredText(formData, "actionId");

  if (!actionId) {
    return { error: "The action is missing from the form.", success: null };
  }

  try {
    await deleteClientAction(session, actionId);
  } catch (error) {
    return { error: messageFor(error, "The action could not be removed."), success: null };
  }

  revalidateClientEngagement(projectId);
  return { error: null, success: "Action removed." };
}

export async function createClientCommunicationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readClientCommunicationInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (!input.stakeholderId) {
    return { error: "Choose the client this message is for.", success: null };
  }
  if (input.subject.length < 2) {
    return { error: "A message needs a subject.", success: null };
  }
  if (input.body.length < 2) {
    return { error: "Write the message before saving it.", success: null };
  }

  try {
    await createClientCommunication(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The message could not be saved."), success: null };
  }

  revalidateClientEngagement(projectId);
  return {
    error: null,
    success: "Draft saved. The client sees nothing until it is approved and shared.",
  };
}

async function transitionCommunication(
  formData: FormData,
  run: (session: Awaited<ReturnType<typeof requireLiveSession>>, id: string) => Promise<unknown>,
  fallback: string,
  success: string,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const communicationId = requiredText(formData, "communicationId");

  if (!communicationId) {
    return { error: "The message is missing from the form.", success: null };
  }

  try {
    await run(session, communicationId);
  } catch (error) {
    return { error: messageFor(error, fallback), success: null };
  }

  revalidateClientEngagement(projectId);
  return { error: null, success };
}

export async function submitClientCommunicationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return await transitionCommunication(
    formData,
    submitClientCommunication,
    "The message could not be submitted for review.",
    "Submitted for approval.",
  );
}

export async function approveClientCommunicationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return await transitionCommunication(
    formData,
    approveClientCommunication,
    "The message could not be approved.",
    "Approved. It can now be shared with the client.",
  );
}

export async function shareClientCommunicationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return await transitionCommunication(
    formData,
    shareClientCommunication,
    "The message could not be shared.",
    "Shared with the client.",
  );
}

export async function revokeClientCommunicationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return await transitionCommunication(
    formData,
    revokeClientCommunication,
    "The message could not be revoked.",
    "Sharing withdrawn.",
  );
}

export async function deleteClientCommunicationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const communicationId = requiredText(formData, "communicationId");

  if (!communicationId) {
    return { error: "The message is missing from the form.", success: null };
  }

  try {
    await deleteClientCommunication(session, communicationId);
  } catch (error) {
    return { error: messageFor(error, "The message could not be removed."), success: null };
  }

  revalidateClientEngagement(projectId);
  return { error: null, success: "Message removed." };
}

export async function createDocumentRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readDocumentRequestInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (!input.stakeholderId) {
    return { error: "Choose the client this request is for.", success: null };
  }
  if (input.title.length < 2) {
    return { error: "A request needs a title.", success: null };
  }

  try {
    await createDocumentRequest(session, projectId, input);
  } catch (error) {
    return {
      error: messageFor(error, "The document request could not be created."),
      success: null,
    };
  }

  revalidateClientEngagement(projectId);
  return { error: null, success: `Requested “${input.title}”.` };
}

export async function reviewDocumentRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const requestId = requiredText(formData, "requestId");
  const input = readDocumentRequestReviewInput(formData);

  if (!requestId) {
    return { error: "The request is missing from the form.", success: null };
  }

  try {
    await reviewDocumentRequest(session, requestId, input);
  } catch (error) {
    return { error: messageFor(error, "The request could not be reviewed."), success: null };
  }

  revalidateClientEngagement(projectId);
  return { error: null, success: "Request reviewed." };
}

export async function deleteDocumentRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const requestId = requiredText(formData, "requestId");

  if (!requestId) {
    return { error: "The request is missing from the form.", success: null };
  }

  try {
    await deleteDocumentRequest(session, requestId);
  } catch (error) {
    return { error: messageFor(error, "The request could not be removed."), success: null };
  }

  revalidateClientEngagement(projectId);
  return { error: null, success: "Request removed." };
}

export async function createClientDecisionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readClientDecisionInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (!input.stakeholderId) {
    return { error: "Choose the client this decision is for.", success: null };
  }
  if (input.title.length < 2) {
    return { error: "A decision needs a title.", success: null };
  }

  try {
    await createClientDecision(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The decision could not be recorded."), success: null };
  }

  revalidateClientEngagement(projectId);
  return {
    error: null,
    success: "Decision saved as a draft. Publish it to ask the client to respond.",
  };
}

async function transitionDecision(
  formData: FormData,
  run: (session: Awaited<ReturnType<typeof requireLiveSession>>, id: string) => Promise<unknown>,
  fallback: string,
  success: string,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const decisionId = requiredText(formData, "decisionId");

  if (!decisionId) {
    return { error: "The decision is missing from the form.", success: null };
  }

  try {
    await run(session, decisionId);
  } catch (error) {
    return { error: messageFor(error, fallback), success: null };
  }

  revalidateClientEngagement(projectId);
  return { error: null, success };
}

export async function publishClientDecisionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return await transitionDecision(
    formData,
    publishClientDecision,
    "The decision could not be published.",
    "Decision published to the client.",
  );
}

export async function withdrawClientDecisionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return await transitionDecision(
    formData,
    withdrawClientDecision,
    "The decision could not be withdrawn.",
    "Decision withdrawn.",
  );
}

export async function approveClientDecisionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return await transitionDecision(
    formData,
    approveClientDecision,
    "The decision could not be confirmed.",
    "Decision confirmed.",
  );
}

export async function deleteClientDecisionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const decisionId = requiredText(formData, "decisionId");

  if (!decisionId) {
    return { error: "The decision is missing from the form.", success: null };
  }

  try {
    await deleteClientDecision(session, decisionId);
  } catch (error) {
    return { error: messageFor(error, "The decision could not be removed."), success: null };
  }

  revalidateClientEngagement(projectId);
  return { error: null, success: "Decision removed." };
}

/* ------------------------------------------------------------------ */
/* Client transaction (enquiries, visits, reservations, allocations)   */
/* ------------------------------------------------------------------ */

function revalidateTransactions(projectId: string): void {
  revalidateClientRelations(projectId);
  revalidatePath("/portal");
}

export async function createClientEnquiryAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readClientEnquiryInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.contactName.length < 2) {
    return { error: "An enquiry needs a contact name of at least two characters.", success: null };
  }

  try {
    await createClientEnquiry(session, { ...input, projectId });
  } catch (error) {
    return { error: messageFor(error, "The enquiry could not be recorded."), success: null };
  }

  revalidateTransactions(projectId);
  return { error: null, success: `Enquiry for ${input.contactName} recorded.` };
}

export async function setClientEnquiryStatusAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const enquiryId = requiredText(formData, "enquiryId");
  const input = readClientEnquiryStatusInput(formData);

  if (!enquiryId) {
    return { error: "The enquiry is missing from the form.", success: null };
  }

  try {
    await setClientEnquiryStatus(session, enquiryId, input);
  } catch (error) {
    return { error: messageFor(error, "The enquiry status could not be changed."), success: null };
  }

  revalidateTransactions(projectId);
  return { error: null, success: "Enquiry status updated." };
}

export async function deleteClientEnquiryAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const enquiryId = requiredText(formData, "enquiryId");

  if (!enquiryId) {
    return { error: "The enquiry is missing from the form.", success: null };
  }

  try {
    await deleteClientEnquiry(session, enquiryId);
  } catch (error) {
    return { error: messageFor(error, "The enquiry could not be removed."), success: null };
  }

  revalidateTransactions(projectId);
  return { error: null, success: "Enquiry removed." };
}

export async function createSiteVisitAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readSiteVisitInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }

  try {
    await createSiteVisit(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The site visit could not be recorded."), success: null };
  }

  revalidateTransactions(projectId);
  return { error: null, success: "Site visit recorded." };
}

export async function setSiteVisitStatusAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const visitId = requiredText(formData, "visitId");
  const input = readSiteVisitStatusInput(formData);

  if (!visitId) {
    return { error: "The site visit is missing from the form.", success: null };
  }

  try {
    await setSiteVisitStatus(session, visitId, input);
  } catch (error) {
    return { error: messageFor(error, "The site visit could not be updated."), success: null };
  }

  revalidateTransactions(projectId);
  return { error: null, success: "Site visit updated." };
}

export async function deleteSiteVisitAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const visitId = requiredText(formData, "visitId");

  if (!visitId) {
    return { error: "The site visit is missing from the form.", success: null };
  }

  try {
    await deleteSiteVisit(session, visitId);
  } catch (error) {
    return { error: messageFor(error, "The site visit could not be removed."), success: null };
  }

  revalidateTransactions(projectId);
  return { error: null, success: "Site visit removed." };
}

export async function createReservationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readReservationInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (!input.stakeholderId) {
    return { error: "Choose the client this reservation holds for.", success: null };
  }

  try {
    await createReservation(session, projectId, { ...input, stakeholderId: input.stakeholderId });
  } catch (error) {
    return { error: messageFor(error, "The reservation could not be created."), success: null };
  }

  revalidateTransactions(projectId);
  return { error: null, success: "Reservation created." };
}

export async function setReservationStatusAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const reservationId = requiredText(formData, "reservationId");
  const input = readReservationStatusInput(formData);

  if (!reservationId) {
    return { error: "The reservation is missing from the form.", success: null };
  }

  try {
    await setReservationStatus(session, reservationId, {
      ...input,
      refundStatus: input.refundStatus ?? undefined,
    });
  } catch (error) {
    return {
      error: messageFor(error, "The reservation status could not be changed."),
      success: null,
    };
  }

  revalidateTransactions(projectId);
  return { error: null, success: "Reservation status updated." };
}

export async function deleteReservationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const reservationId = requiredText(formData, "reservationId");

  if (!reservationId) {
    return { error: "The reservation is missing from the form.", success: null };
  }

  try {
    await deleteReservation(session, reservationId);
  } catch (error) {
    return { error: messageFor(error, "The reservation could not be removed."), success: null };
  }

  revalidateTransactions(projectId);
  return { error: null, success: "Reservation removed." };
}

export async function createAllocationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readAllocationInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (!input.stakeholderId) {
    return { error: "Choose the client this allocation is for.", success: null };
  }

  try {
    await createAllocation(session, projectId, { ...input, stakeholderId: input.stakeholderId });
  } catch (error) {
    return { error: messageFor(error, "The allocation could not be created."), success: null };
  }

  revalidateTransactions(projectId);
  return { error: null, success: "Allocation created." };
}

export async function setAllocationStatusAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const allocationId = requiredText(formData, "allocationId");
  const input = readAllocationStatusInput(formData);

  if (!allocationId) {
    return { error: "The allocation is missing from the form.", success: null };
  }

  try {
    await setAllocationStatus(session, allocationId, input);
  } catch (error) {
    return {
      error: messageFor(error, "The allocation status could not be changed."),
      success: null,
    };
  }

  revalidateTransactions(projectId);
  return { error: null, success: "Allocation status updated." };
}

export async function deleteAllocationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const allocationId = requiredText(formData, "allocationId");

  if (!allocationId) {
    return { error: "The allocation is missing from the form.", success: null };
  }

  try {
    await deleteAllocation(session, allocationId);
  } catch (error) {
    return { error: messageFor(error, "The allocation could not be removed."), success: null };
  }

  revalidateTransactions(projectId);
  return { error: null, success: "Allocation removed." };
}

export async function createTransactionDocumentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readTransactionDocumentInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.title.length < 2) {
    return { error: "A checklist item needs a title of at least two characters.", success: null };
  }

  try {
    await createTransactionDocument(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The checklist item could not be added."), success: null };
  }

  revalidateTransactions(projectId);
  return { error: null, success: `“${input.title}” was added to the checklist.` };
}

export async function setTransactionDocumentStatusAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const transactionDocumentId = requiredText(formData, "transactionDocumentId");
  const input = readTransactionDocumentStatusInput(formData);

  if (!transactionDocumentId) {
    return { error: "The checklist item is missing from the form.", success: null };
  }

  try {
    await setTransactionDocumentStatus(session, transactionDocumentId, input);
  } catch (error) {
    return {
      error: messageFor(error, "The checklist status could not be changed."),
      success: null,
    };
  }

  revalidateTransactions(projectId);
  return { error: null, success: "Checklist status updated." };
}

export async function deleteTransactionDocumentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const transactionDocumentId = requiredText(formData, "transactionDocumentId");

  if (!transactionDocumentId) {
    return { error: "The checklist item is missing from the form.", success: null };
  }

  try {
    await deleteTransactionDocument(session, transactionDocumentId);
  } catch (error) {
    return { error: messageFor(error, "The checklist item could not be removed."), success: null };
  }

  revalidateTransactions(projectId);
  return { error: null, success: "Checklist item removed." };
}

/* ------------------------------------------------------------------ */
/* Portal (the client's own records)                                   */
/* ------------------------------------------------------------------ */

function revalidatePortal(): void {
  revalidatePath("/portal");
}

export async function completePortalActionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const actionId = requiredText(formData, "actionId");

  if (!projectId || !actionId) {
    return { error: "The action is missing from the form.", success: null };
  }

  try {
    await completePortalAction(session, projectId, actionId);
  } catch (error) {
    return { error: messageFor(error, "The action could not be completed."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Marked as done." };
}

export async function acknowledgePortalCommunicationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const communicationId = requiredText(formData, "communicationId");

  if (!projectId || !communicationId) {
    return { error: "The message is missing from the form.", success: null };
  }

  try {
    await acknowledgePortalCommunication(session, projectId, communicationId);
  } catch (error) {
    return { error: messageFor(error, "The message could not be acknowledged."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Thank you — your acknowledgement has been recorded." };
}

export async function respondToPortalDecisionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const decisionId = requiredText(formData, "decisionId");
  const input = readPortalDecisionResponseInput(formData);

  if (!projectId || !decisionId) {
    return { error: "The decision is missing from the form.", success: null };
  }

  try {
    await respondToPortalDecision(session, projectId, decisionId, input);
  } catch (error) {
    return { error: messageFor(error, "Your response could not be recorded."), success: null };
  }

  revalidatePortal();
  return {
    error: null,
    success: input.response === "APPROVED" ? "Decision approved." : "Decision declined.",
  };
}

export async function submitPortalDocumentRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const requestId = requiredText(formData, "requestId");

  if (!projectId || !requestId) {
    return { error: "The request is missing from the form.", success: null };
  }

  try {
    await submitPortalDocumentRequest(session, projectId, requestId);
  } catch (error) {
    return { error: messageFor(error, "The document could not be submitted."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Document submitted for review." };
}

export async function acknowledgePortalDecisionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const decisionId = requiredText(formData, "decisionId");

  if (!projectId || !decisionId) {
    return { error: "The decision is missing from the form.", success: null };
  }

  try {
    await acknowledgePortalDecision(session, projectId, decisionId);
  } catch (error) {
    return { error: messageFor(error, "The decision could not be acknowledged."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Thank you — your acknowledgement has been recorded." };
}

export async function acknowledgePortalTransactionDocumentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const transactionDocumentId = requiredText(formData, "transactionDocumentId");

  if (!projectId || !transactionDocumentId) {
    return { error: "The document is missing from the form.", success: null };
  }

  try {
    await acknowledgePortalTransactionDocument(session, projectId, transactionDocumentId);
  } catch (error) {
    return { error: messageFor(error, "The document could not be acknowledged."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Thank you — your acknowledgement has been recorded." };
}

export async function markPortalNotificationReadAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const notificationId = requiredText(formData, "notificationId");

  if (!notificationId) {
    return { error: "The notification is missing from the form.", success: null };
  }

  try {
    await markPortalNotificationRead(session, notificationId);
  } catch (error) {
    return { error: messageFor(error, "The notification could not be updated."), success: null };
  }

  revalidatePortal();
  return { error: null, success: null };
}

export async function markAllPortalNotificationsReadAction(
  _previous: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();

  try {
    await markAllPortalNotificationsRead(session);
  } catch (error) {
    return { error: messageFor(error, "The notifications could not be updated."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "All notifications marked as read." };
}

/* The construction-participation moves a client makes on their own records. */

export async function confirmPortalInspectionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const inspectionId = requiredText(formData, "inspectionId");

  if (!projectId || !inspectionId) {
    return { error: "The inspection is missing from the form.", success: null };
  }

  try {
    await confirmPortalInspection(session, projectId, inspectionId);
  } catch (error) {
    return { error: messageFor(error, "The inspection could not be confirmed."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Thank you — your confirmation has been recorded." };
}

export async function requestPortalReinspectionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const inspectionId = requiredText(formData, "inspectionId");

  if (!projectId || !inspectionId) {
    return { error: "The inspection is missing from the form.", success: null };
  }

  try {
    await requestPortalReinspection(session, projectId, inspectionId);
  } catch (error) {
    return { error: messageFor(error, "A reinspection could not be requested."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Your reinspection request has been recorded." };
}

export async function submitPortalSnagAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const title = requiredText(formData, "title");

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (title.length < 2) {
    return { error: "Describe the snag with at least two characters.", success: null };
  }

  try {
    await submitPortalSnag(session, projectId, {
      title,
      description: optionalText(formData, "description"),
      location: optionalText(formData, "location"),
    });
  } catch (error) {
    return { error: messageFor(error, "The snag could not be submitted."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Your snag has been recorded and passed to the team." };
}

export async function confirmPortalSnagAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const snagId = requiredText(formData, "snagId");

  if (!projectId || !snagId) {
    return { error: "The snag is missing from the form.", success: null };
  }

  try {
    await confirmPortalSnag(session, projectId, snagId);
  } catch (error) {
    return { error: messageFor(error, "The snag could not be confirmed."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Thank you — the fix is confirmed." };
}

export async function reopenPortalSnagAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const snagId = requiredText(formData, "snagId");
  const input = readSnagReopenInput(formData);

  if (!projectId || !snagId) {
    return { error: "The snag is missing from the form.", success: null };
  }
  if (input.reopenNote.length < 2) {
    return { error: "Tell the team what still needs attention.", success: null };
  }

  try {
    await reopenPortalSnag(session, projectId, snagId, input);
  } catch (error) {
    return { error: messageFor(error, "The snag could not be reopened."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "The snag has been reopened for the team." };
}

export async function confirmPortalHandoverAppointmentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const appointmentId = requiredText(formData, "appointmentId");

  if (!projectId || !appointmentId) {
    return { error: "The appointment is missing from the form.", success: null };
  }

  try {
    await confirmPortalHandoverAppointment(session, projectId, appointmentId);
  } catch (error) {
    return { error: messageFor(error, "The appointment could not be confirmed."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Thank you — the appointment is confirmed." };
}

export async function acceptPortalHandoverAppointmentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const appointmentId = requiredText(formData, "appointmentId");
  const input = readHandoverAppointmentAcceptInput(formData);

  if (!projectId || !appointmentId) {
    return { error: "The appointment is missing from the form.", success: null };
  }

  try {
    await acceptPortalHandoverAppointment(session, projectId, appointmentId, input);
  } catch (error) {
    return { error: messageFor(error, "Your acceptance could not be recorded."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Thank you — your acceptance has been recorded." };
}

/* ------------------------------------------------------------------ */
/* Snags (staff side)                                                  */
/* ------------------------------------------------------------------ */

export async function createSnagAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readSnagInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.title.trim().length < 2) {
    return { error: "A snag needs a title.", success: null };
  }

  try {
    await createSnag(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The snag could not be recorded."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Snag recorded." };
}

export async function updateSnagAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const snagId = requiredText(formData, "snagId");
  const input = readSnagUpdateInput(formData);

  if (!projectId || !snagId) {
    return { error: "The snag is missing from the form.", success: null };
  }

  try {
    await updateSnag(session, snagId, input);
  } catch (error) {
    return { error: messageFor(error, "The snag could not be saved."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Snag saved." };
}

export async function assignSnagAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const snagId = requiredText(formData, "snagId");
  const input = readSnagAssignInput(formData);

  if (!projectId || !snagId) {
    return { error: "The snag is missing from the form.", success: null };
  }

  try {
    await assignSnag(session, snagId, input.assignedToUserId);
  } catch (error) {
    return { error: messageFor(error, "The snag could not be assigned."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Snag assignment updated." };
}

export async function resolveSnagAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const snagId = requiredText(formData, "snagId");
  const input = readSnagResolveInput(formData);

  if (!projectId || !snagId) {
    return { error: "The snag is missing from the form.", success: null };
  }
  if (input.resolutionNote.length < 2) {
    return { error: "Record what was done to fix the snag.", success: null };
  }

  try {
    await resolveSnag(session, snagId, input);
  } catch (error) {
    return { error: messageFor(error, "The fix could not be recorded."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Fix recorded. The client can now confirm it." };
}

export async function deleteSnagAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const snagId = requiredText(formData, "snagId");

  if (!projectId || !snagId) {
    return { error: "The snag is missing from the form.", success: null };
  }

  try {
    await deleteSnag(session, snagId);
  } catch (error) {
    return { error: messageFor(error, "The snag could not be removed."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Snag removed." };
}

/* ------------------------------------------------------------------ */
/* Handover appointments (staff side)                                  */
/* ------------------------------------------------------------------ */

export async function createHandoverAppointmentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readHandoverAppointmentInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }

  try {
    await createHandoverAppointment(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The appointment could not be booked."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Handover appointment booked." };
}

export async function updateHandoverAppointmentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const appointmentId = requiredText(formData, "appointmentId");
  const input = readHandoverAppointmentUpdateInput(formData);

  if (!projectId || !appointmentId) {
    return { error: "The appointment is missing from the form.", success: null };
  }

  try {
    await updateHandoverAppointment(session, appointmentId, input);
  } catch (error) {
    return { error: messageFor(error, "The appointment could not be saved."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Appointment saved." };
}

export async function completeHandoverAppointmentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const appointmentId = requiredText(formData, "appointmentId");

  if (!projectId || !appointmentId) {
    return { error: "The appointment is missing from the form.", success: null };
  }

  try {
    await completeHandoverAppointment(session, appointmentId);
  } catch (error) {
    return { error: messageFor(error, "The appointment could not be completed."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Handover appointment completed." };
}

export async function cancelHandoverAppointmentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const appointmentId = requiredText(formData, "appointmentId");

  if (!projectId || !appointmentId) {
    return { error: "The appointment is missing from the form.", success: null };
  }

  try {
    await cancelHandoverAppointment(session, appointmentId);
  } catch (error) {
    return { error: messageFor(error, "The appointment could not be cancelled."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Appointment cancelled." };
}

export async function deleteHandoverAppointmentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const appointmentId = requiredText(formData, "appointmentId");

  if (!projectId || !appointmentId) {
    return { error: "The appointment is missing from the form.", success: null };
  }

  try {
    await deleteHandoverAppointment(session, appointmentId);
  } catch (error) {
    return { error: messageFor(error, "The appointment could not be removed."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Appointment removed." };
}

/* ------------------------------------------------------------------ */
/* Access devices (staff side)                                         */
/* ------------------------------------------------------------------ */

export async function createAccessDeviceAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readAccessDeviceInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.label.trim().length < 1) {
    return { error: "Give the device a label.", success: null };
  }

  try {
    await createAccessDevice(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The device could not be recorded."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Access device recorded." };
}

export async function updateAccessDeviceAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const accessDeviceId = requiredText(formData, "accessDeviceId");
  const input = readAccessDeviceInput(formData);

  if (!projectId || !accessDeviceId) {
    return { error: "The device is missing from the form.", success: null };
  }

  try {
    await updateAccessDevice(session, accessDeviceId, input);
  } catch (error) {
    return { error: messageFor(error, "The device could not be saved."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Access device saved." };
}

export async function issueAccessDeviceAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const accessDeviceId = requiredText(formData, "accessDeviceId");

  if (!projectId || !accessDeviceId) {
    return { error: "The device is missing from the form.", success: null };
  }

  try {
    await issueAccessDevice(session, accessDeviceId);
  } catch (error) {
    return { error: messageFor(error, "The device could not be issued."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Device marked as issued." };
}

export async function returnAccessDeviceAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const accessDeviceId = requiredText(formData, "accessDeviceId");

  if (!projectId || !accessDeviceId) {
    return { error: "The device is missing from the form.", success: null };
  }

  try {
    await returnAccessDevice(session, accessDeviceId);
  } catch (error) {
    return { error: messageFor(error, "The device could not be marked returned."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Device marked as returned." };
}

export async function deleteAccessDeviceAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const accessDeviceId = requiredText(formData, "accessDeviceId");

  if (!projectId || !accessDeviceId) {
    return { error: "The device is missing from the form.", success: null };
  }

  try {
    await deleteAccessDevice(session, accessDeviceId);
  } catch (error) {
    return { error: messageFor(error, "The device could not be removed."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Access device removed." };
}

/* ------------------------------------------------------------------ */
/* Warranty periods (staff side)                                       */
/* ------------------------------------------------------------------ */

export async function createWarrantyAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readWarrantyInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.label.trim().length < 1) {
    return { error: "Give the warranty period a label.", success: null };
  }

  try {
    await createWarranty(session, projectId, input);
  } catch (error) {
    return {
      error: messageFor(error, "The warranty period could not be recorded."),
      success: null,
    };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Warranty period recorded." };
}

export async function updateWarrantyAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const warrantyId = requiredText(formData, "warrantyId");
  const input = readWarrantyUpdateInput(formData);

  if (!projectId || !warrantyId) {
    return { error: "The warranty period is missing from the form.", success: null };
  }

  try {
    await updateWarranty(session, warrantyId, input);
  } catch (error) {
    return { error: messageFor(error, "The warranty period could not be saved."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Warranty period saved." };
}

export async function deleteWarrantyAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const warrantyId = requiredText(formData, "warrantyId");

  if (!projectId || !warrantyId) {
    return { error: "The warranty period is missing from the form.", success: null };
  }

  try {
    await deleteWarranty(session, warrantyId);
  } catch (error) {
    return { error: messageFor(error, "The warranty period could not be removed."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Warranty period removed." };
}

/* ------------------------------------------------------------------ */
/* Defect cases (staff side)                                           */
/* ------------------------------------------------------------------ */

export async function createDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readDefectInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.title.trim().length < 2) {
    return { error: "A defect needs a title.", success: null };
  }

  try {
    await createDefect(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The defect could not be recorded."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Defect case recorded." };
}

export async function updateDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const defectId = requiredText(formData, "defectId");
  const input = readDefectUpdateInput(formData);

  if (!projectId || !defectId) {
    return { error: "The defect is missing from the form.", success: null };
  }

  try {
    await updateDefect(session, defectId, input);
  } catch (error) {
    return { error: messageFor(error, "The defect could not be saved."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Defect case saved." };
}

export async function classifyDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const defectId = requiredText(formData, "defectId");
  const input = readDefectClassifyInput(formData);

  if (!projectId || !defectId) {
    return { error: "The defect is missing from the form.", success: null };
  }

  try {
    await classifyDefect(session, defectId, input);
  } catch (error) {
    return { error: messageFor(error, "The defect could not be classified."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Defect classified." };
}

export async function assignDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const defectId = requiredText(formData, "defectId");
  const input = readDefectAssignInput(formData);

  if (!projectId || !defectId) {
    return { error: "The defect is missing from the form.", success: null };
  }

  try {
    await assignDefect(session, defectId, input.assignedToUserId);
  } catch (error) {
    return { error: messageFor(error, "The defect could not be assigned."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Defect assignment updated." };
}

export async function acknowledgeDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const defectId = requiredText(formData, "defectId");

  if (!projectId || !defectId) {
    return { error: "The defect is missing from the form.", success: null };
  }

  try {
    await acknowledgeDefect(session, defectId);
  } catch (error) {
    return { error: messageFor(error, "The defect could not be acknowledged."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Defect acknowledged." };
}

export async function respondDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const defectId = requiredText(formData, "defectId");
  const input = readDefectRespondInput(formData);

  if (!projectId || !defectId) {
    return { error: "The defect is missing from the form.", success: null };
  }
  if (input.responseNote.length < 2) {
    return { error: "Record the organisation's response.", success: null };
  }

  try {
    await respondToDefect(session, defectId, input);
  } catch (error) {
    return { error: messageFor(error, "The response could not be recorded."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Response recorded. The case is now in progress." };
}

export async function resolveDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const defectId = requiredText(formData, "defectId");
  const input = readDefectResolveInput(formData);

  if (!projectId || !defectId) {
    return { error: "The defect is missing from the form.", success: null };
  }
  if (input.resolutionNote.length < 2) {
    return { error: "Record what was done to fix the defect.", success: null };
  }

  try {
    await resolveDefect(session, defectId, input);
  } catch (error) {
    return { error: messageFor(error, "The fix could not be recorded."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Fix recorded. The client can now confirm it." };
}

export async function escalateDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const defectId = requiredText(formData, "defectId");
  const input = readDefectEscalateInput(formData);

  if (!projectId || !defectId) {
    return { error: "The defect is missing from the form.", success: null };
  }
  if (input.escalationNote.length < 2) {
    return { error: "Explain why the case is being escalated.", success: null };
  }

  try {
    await escalateDefect(session, defectId, input);
  } catch (error) {
    return { error: messageFor(error, "The defect could not be escalated."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Defect escalated." };
}

export async function closeDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const defectId = requiredText(formData, "defectId");

  if (!projectId || !defectId) {
    return { error: "The defect is missing from the form.", success: null };
  }

  try {
    await closeDefect(session, defectId);
  } catch (error) {
    return { error: messageFor(error, "The defect could not be closed."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Defect closed." };
}

export async function deleteDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const defectId = requiredText(formData, "defectId");

  if (!projectId || !defectId) {
    return { error: "The defect is missing from the form.", success: null };
  }

  try {
    await deleteDefect(session, defectId);
  } catch (error) {
    return { error: messageFor(error, "The defect could not be removed."), success: null };
  }

  revalidateClientRelations(projectId);
  return { error: null, success: "Defect removed." };
}

/* ------------------------------------------------------------------ */
/* Defect cases (portal / client side)                                 */
/* ------------------------------------------------------------------ */

export async function submitPortalDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const title = requiredText(formData, "title");

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (title.length < 2) {
    return { error: "Describe the defect with at least two characters.", success: null };
  }

  try {
    await submitPortalDefect(session, projectId, {
      title,
      description: optionalText(formData, "description"),
      location: optionalText(formData, "location"),
    });
  } catch (error) {
    return { error: messageFor(error, "The defect could not be submitted."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Your defect has been recorded and passed to the team." };
}

export async function confirmPortalDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const defectId = requiredText(formData, "defectId");

  if (!projectId || !defectId) {
    return { error: "The defect is missing from the form.", success: null };
  }

  try {
    await confirmPortalDefect(session, projectId, defectId);
  } catch (error) {
    return { error: messageFor(error, "The defect could not be confirmed."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Thank you — the fix is confirmed." };
}

export async function reopenPortalDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const defectId = requiredText(formData, "defectId");
  const input = readDefectReopenInput(formData);

  if (!projectId || !defectId) {
    return { error: "The defect is missing from the form.", success: null };
  }
  if (input.reopenNote.length < 2) {
    return { error: "Tell the team what still needs attention.", success: null };
  }

  try {
    await reopenPortalDefect(session, projectId, defectId, input);
  } catch (error) {
    return { error: messageFor(error, "The defect could not be reopened."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "The defect has been reopened for the team." };
}

export async function escalatePortalDefectAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const defectId = requiredText(formData, "defectId");
  const input = readDefectEscalateInput(formData);

  if (!projectId || !defectId) {
    return { error: "The defect is missing from the form.", success: null };
  }
  if (input.escalationNote.length < 2) {
    return { error: "Explain why the case is being escalated.", success: null };
  }

  try {
    await escalatePortalDefect(session, projectId, defectId, input);
  } catch (error) {
    return { error: messageFor(error, "The defect could not be escalated."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Your case has been escalated." };
}

/* ------------------------------------------------------------------ */
/* Estate operations (shared assets, service requests, notices,        */
/* service charges, and management transfers)                          */
/* ------------------------------------------------------------------ */

/** Every estate-operations write happens on the project's estate screen. */
function revalidateEstateOperations(projectId: string): void {
  revalidatePath(`/projects/${projectId}/estate-operations`);
  revalidatePath(`/projects/${projectId}`);
}

export async function createEstateAssetAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readEstateAssetInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.name.length < 2) {
    return { error: "A name needs at least two characters.", success: null };
  }

  try {
    await createEstateAsset(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The shared asset could not be recorded."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: `“${input.name}” was added to the estate register.` };
}

export async function updateEstateAssetAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const estateAssetId = requiredText(formData, "estateAssetId");
  const input = readEstateAssetInput(formData);

  if (!estateAssetId) {
    return { error: "The shared asset is missing from the form.", success: null };
  }
  if (input.name.length < 2) {
    return { error: "A name needs at least two characters.", success: null };
  }

  try {
    await updateEstateAsset(session, estateAssetId, input);
  } catch (error) {
    return { error: messageFor(error, "The shared asset could not be saved."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Shared asset saved." };
}

export async function deleteEstateAssetAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const estateAssetId = requiredText(formData, "estateAssetId");

  if (!estateAssetId) {
    return { error: "The shared asset is missing from the form.", success: null };
  }

  try {
    await deleteEstateAsset(session, estateAssetId);
  } catch (error) {
    return { error: messageFor(error, "The shared asset could not be removed."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Shared asset removed." };
}

export async function createServiceRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readServiceRequestInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (!input.unitId && !input.estateAssetId) {
    return { error: "Choose the unit or the shared asset this concerns.", success: null };
  }
  if (input.title.length < 2) {
    return { error: "A title needs at least two characters.", success: null };
  }

  try {
    await createServiceRequest(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The service request could not be raised."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: `Raised: ${input.title}.` };
}

export async function updateServiceRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const serviceRequestId = requiredText(formData, "serviceRequestId");
  const input = readServiceRequestUpdateInput(formData);

  if (!serviceRequestId) {
    return { error: "The request is missing from the form.", success: null };
  }
  if (input.title.length < 2) {
    return { error: "A title needs at least two characters.", success: null };
  }

  try {
    await updateServiceRequest(session, serviceRequestId, input);
  } catch (error) {
    return { error: messageFor(error, "The service request could not be saved."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Service request saved." };
}

export async function assignServiceRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const serviceRequestId = requiredText(formData, "serviceRequestId");
  const input = readServiceRequestAssignInput(formData);

  if (!serviceRequestId) {
    return { error: "The request is missing from the form.", success: null };
  }

  try {
    await assignServiceRequest(session, serviceRequestId, input.assignedToUserId);
  } catch (error) {
    return { error: messageFor(error, "The request could not be assigned."), success: null };
  }

  revalidateEstateOperations(projectId);
  return {
    error: null,
    success: input.assignedToUserId ? "Request assigned." : "Assignment cleared.",
  };
}

export async function acknowledgeServiceRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const serviceRequestId = requiredText(formData, "serviceRequestId");

  if (!serviceRequestId) {
    return { error: "The request is missing from the form.", success: null };
  }

  try {
    await acknowledgeServiceRequest(session, serviceRequestId);
  } catch (error) {
    return { error: messageFor(error, "The request could not be acknowledged."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Request acknowledged." };
}

export async function resolveServiceRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const serviceRequestId = requiredText(formData, "serviceRequestId");
  const input = readServiceRequestResolveInput(formData);

  if (!serviceRequestId) {
    return { error: "The request is missing from the form.", success: null };
  }
  if (input.resolutionNote.length < 2) {
    return { error: "Record what was done to resolve it.", success: null };
  }

  try {
    await resolveServiceRequest(session, serviceRequestId, input);
  } catch (error) {
    return { error: messageFor(error, "The request could not be resolved."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Request marked resolved." };
}

export async function closeServiceRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const serviceRequestId = requiredText(formData, "serviceRequestId");

  if (!serviceRequestId) {
    return { error: "The request is missing from the form.", success: null };
  }

  try {
    await closeServiceRequest(session, serviceRequestId);
  } catch (error) {
    return { error: messageFor(error, "The request could not be closed."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Request closed." };
}

export async function cancelServiceRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const serviceRequestId = requiredText(formData, "serviceRequestId");
  const input = readServiceRequestCancelInput(formData);

  if (!serviceRequestId) {
    return { error: "The request is missing from the form.", success: null };
  }

  try {
    await cancelServiceRequest(session, serviceRequestId, input);
  } catch (error) {
    return { error: messageFor(error, "The request could not be cancelled."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Request cancelled." };
}

export async function deleteServiceRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const serviceRequestId = requiredText(formData, "serviceRequestId");

  if (!serviceRequestId) {
    return { error: "The request is missing from the form.", success: null };
  }

  try {
    await deleteServiceRequest(session, serviceRequestId);
  } catch (error) {
    return { error: messageFor(error, "The request could not be removed."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Request removed." };
}

export async function createEstateAnnouncementAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readEstateAnnouncementInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.title.length < 2) {
    return { error: "A title needs at least two characters.", success: null };
  }
  if (input.body.length < 2) {
    return { error: "Write the notice before saving it.", success: null };
  }

  try {
    await createEstateAnnouncement(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The notice could not be drafted."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: `“${input.title}” was drafted.` };
}

export async function updateEstateAnnouncementAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const announcementId = requiredText(formData, "announcementId");
  const input = readEstateAnnouncementUpdateInput(formData);

  if (!announcementId) {
    return { error: "The notice is missing from the form.", success: null };
  }
  if (input.title.length < 2) {
    return { error: "A title needs at least two characters.", success: null };
  }
  if (input.body.length < 2) {
    return { error: "Write the notice before saving it.", success: null };
  }

  try {
    await updateEstateAnnouncement(session, announcementId, input);
  } catch (error) {
    return { error: messageFor(error, "The notice could not be saved."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Notice saved." };
}

export async function publishEstateAnnouncementAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const announcementId = requiredText(formData, "announcementId");

  if (!announcementId) {
    return { error: "The notice is missing from the form.", success: null };
  }

  try {
    await publishEstateAnnouncement(session, announcementId);
  } catch (error) {
    return { error: messageFor(error, "The notice could not be published."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Notice published to residents." };
}

export async function archiveEstateAnnouncementAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const announcementId = requiredText(formData, "announcementId");

  if (!announcementId) {
    return { error: "The notice is missing from the form.", success: null };
  }

  try {
    await archiveEstateAnnouncement(session, announcementId);
  } catch (error) {
    return { error: messageFor(error, "The notice could not be archived."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Notice archived." };
}

export async function deleteEstateAnnouncementAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const announcementId = requiredText(formData, "announcementId");

  if (!announcementId) {
    return { error: "The notice is missing from the form.", success: null };
  }

  try {
    await deleteEstateAnnouncement(session, announcementId);
  } catch (error) {
    return { error: messageFor(error, "The notice could not be removed."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Notice removed." };
}

export async function createServiceChargeAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readServiceChargeInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.periodLabel.length < 2) {
    return { error: "Give the statement a period, such as 2026 Q1.", success: null };
  }

  try {
    await createServiceCharge(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The statement could not be created."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: `Statement for ${input.periodLabel} drafted.` };
}

export async function updateServiceChargeAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const serviceChargeId = requiredText(formData, "serviceChargeId");
  const input = readServiceChargeInput(formData);

  if (!serviceChargeId) {
    return { error: "The statement is missing from the form.", success: null };
  }
  if (input.periodLabel.length < 2) {
    return { error: "Give the statement a period, such as 2026 Q1.", success: null };
  }

  try {
    await updateServiceCharge(session, serviceChargeId, input);
  } catch (error) {
    return { error: messageFor(error, "The statement could not be saved."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Statement saved." };
}

export async function issueServiceChargeAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const serviceChargeId = requiredText(formData, "serviceChargeId");

  if (!serviceChargeId) {
    return { error: "The statement is missing from the form.", success: null };
  }

  try {
    await issueServiceCharge(session, serviceChargeId);
  } catch (error) {
    return { error: messageFor(error, "The statement could not be issued."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Statement issued." };
}

export async function payServiceChargeAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const serviceChargeId = requiredText(formData, "serviceChargeId");

  if (!serviceChargeId) {
    return { error: "The statement is missing from the form.", success: null };
  }

  try {
    await payServiceCharge(session, serviceChargeId);
  } catch (error) {
    return { error: messageFor(error, "The payment could not be recorded."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Payment recorded." };
}

export async function voidServiceChargeAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const serviceChargeId = requiredText(formData, "serviceChargeId");

  if (!serviceChargeId) {
    return { error: "The statement is missing from the form.", success: null };
  }

  try {
    await voidServiceCharge(session, serviceChargeId);
  } catch (error) {
    return { error: messageFor(error, "The statement could not be voided."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Statement voided." };
}

export async function deleteServiceChargeAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const serviceChargeId = requiredText(formData, "serviceChargeId");

  if (!serviceChargeId) {
    return { error: "The statement is missing from the form.", success: null };
  }

  try {
    await deleteServiceCharge(session, serviceChargeId);
  } catch (error) {
    return { error: messageFor(error, "The statement could not be removed."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Statement removed." };
}

export async function createManagementTransferAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readManagementTransferInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.fromPartyName.length < 2) {
    return { error: "Name the party handing over responsibility.", success: null };
  }
  if (input.toPartyName.length < 2) {
    return { error: "Name the party taking responsibility on.", success: null };
  }

  try {
    await createManagementTransfer(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The transfer could not be recorded."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Management transfer drafted." };
}

export async function updateManagementTransferAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const transferId = requiredText(formData, "transferId");
  const input = readManagementTransferUpdateInput(formData);

  if (!transferId) {
    return { error: "The transfer is missing from the form.", success: null };
  }
  if (input.fromPartyName.length < 2 || input.toPartyName.length < 2) {
    return { error: "Both parties need a name.", success: null };
  }

  try {
    await updateManagementTransfer(session, transferId, input);
  } catch (error) {
    return { error: messageFor(error, "The transfer could not be saved."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Transfer saved." };
}

export async function startManagementTransferAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const transferId = requiredText(formData, "transferId");

  if (!transferId) {
    return { error: "The transfer is missing from the form.", success: null };
  }

  try {
    await startManagementTransfer(session, transferId);
  } catch (error) {
    return { error: messageFor(error, "The transfer could not be started."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Transfer started." };
}

export async function addManagementTransferItemAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const transferId = requiredText(formData, "transferId");
  const input = readTransferItemInput(formData);

  if (!transferId) {
    return { error: "The transfer is missing from the form.", success: null };
  }
  if (input.label.length < 2) {
    return { error: "A checklist step needs a label.", success: null };
  }

  try {
    await addManagementTransferItem(session, transferId, input);
  } catch (error) {
    return { error: messageFor(error, "The checklist step could not be added."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: `Added: ${input.label}.` };
}

export async function updateManagementTransferItemAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const transferId = requiredText(formData, "transferId");
  const itemId = requiredText(formData, "itemId");
  const input = readTransferItemUpdateInput(formData);

  if (!transferId || !itemId) {
    return { error: "The checklist step is missing from the form.", success: null };
  }
  if (input.label.length < 2) {
    return { error: "A checklist step needs a label.", success: null };
  }

  try {
    await updateManagementTransferItem(session, transferId, itemId, input);
  } catch (error) {
    return { error: messageFor(error, "The checklist step could not be saved."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Checklist step saved." };
}

export async function completeManagementTransferAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const transferId = requiredText(formData, "transferId");
  const input = readManagementTransferCompleteInput(formData);

  if (!transferId) {
    return { error: "The transfer is missing from the form.", success: null };
  }

  try {
    await completeManagementTransfer(session, transferId, input);
  } catch (error) {
    return { error: messageFor(error, "The transfer could not be completed."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Transfer completed — responsibility recorded." };
}

export async function cancelManagementTransferAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const transferId = requiredText(formData, "transferId");
  const input = readManagementTransferCancelInput(formData);

  if (!transferId) {
    return { error: "The transfer is missing from the form.", success: null };
  }

  try {
    await cancelManagementTransfer(session, transferId, input);
  } catch (error) {
    return { error: messageFor(error, "The transfer could not be cancelled."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Transfer cancelled." };
}

export async function deleteManagementTransferAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const transferId = requiredText(formData, "transferId");

  if (!transferId) {
    return { error: "The transfer is missing from the form.", success: null };
  }

  try {
    await deleteManagementTransfer(session, transferId);
  } catch (error) {
    return { error: messageFor(error, "The transfer could not be removed."), success: null };
  }

  revalidateEstateOperations(projectId);
  return { error: null, success: "Transfer removed." };
}

/* ------------------------------------------------------------------ */
/* Estate operations (portal / client side)                            */
/* ------------------------------------------------------------------ */

export async function submitPortalServiceRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const input = readPortalServiceRequestInput(formData);

  if (!projectId) {
    return { error: "The project is missing from the form.", success: null };
  }
  if (input.title.length < 2) {
    return { error: "Describe what you need with at least two characters.", success: null };
  }

  try {
    await submitPortalServiceRequest(session, projectId, input);
  } catch (error) {
    return { error: messageFor(error, "The request could not be submitted."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Your request has been passed to the estate team." };
}

export async function cancelPortalServiceRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireLiveSession();
  const projectId = requiredText(formData, "projectId");
  const serviceRequestId = requiredText(formData, "serviceRequestId");
  const input = readPortalServiceRequestCancelInput(formData);

  if (!projectId || !serviceRequestId) {
    return { error: "The request is missing from the form.", success: null };
  }

  try {
    await cancelPortalServiceRequest(session, projectId, serviceRequestId, input);
  } catch (error) {
    return { error: messageFor(error, "The request could not be cancelled."), success: null };
  }

  revalidatePortal();
  return { error: null, success: "Your request has been cancelled." };
}

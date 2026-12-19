"use server";

import { revalidatePath } from "next/cache";
import {
  addBudgetLine,
  addTaskDependency,
  approveBudget,
  approveReport,
  approveVariation,
  archiveProject,
  assignProjectMember,
  createAsset,
  createBudget,
  createBuilding,
  createClientIssue,
  createCostEntry,
  createDocument,
  createHandoverItem,
  createInspection,
  createInvitation,
  createMilestone,
  createPaymentMilestone,
  createPhase,
  createProject,
  createReport,
  createReportTemplate,
  createSiteUpdate,
  createStakeholder,
  createTask,
  createUnit,
  createVariation,
  decideDocument,
  deleteAsset,
  deleteBudget,
  deleteBudgetLine,
  deleteBuilding,
  deleteClientIssue,
  deleteCostEntry,
  deleteDocument,
  deleteHandoverItem,
  deleteInspection,
  deleteMilestone,
  deletePayment,
  deletePaymentMilestone,
  deletePhase,
  deleteReport,
  deleteReportTemplate,
  deleteSiteUpdate,
  deleteStakeholder,
  deleteTask,
  deleteUnit,
  deleteVariation,
  fetchDocumentDownloadUrl,
  fetchPortalDocumentDownloadUrl,
  grantStakeholderAccess,
  isApiError,
  recordPayment,
  rejectVariation,
  removeMember,
  removeProjectMember,
  removeTaskDependency,
  requestDocumentVersionUpload,
  respondToClientIssue,
  revokeInvitation,
  revokeStakeholderAccess,
  setSiteUpdateSharedWithClient,
  shareDocument,
  shareReport,
  submitVariation,
  updateAsset,
  updateBudget,
  updateBudgetLine,
  updateBuilding,
  updateCostEntry,
  updateDocument,
  updateHandoverItem,
  updateInspection,
  updateMember,
  updateMilestone,
  updateOrganisation,
  updatePayment,
  updatePaymentMilestone,
  updatePhase,
  updateProject,
  updateReport,
  updateReportTemplate,
  updateSiteUpdate,
  updateStakeholder,
  updateTask,
  updateUnit,
  updateVariation,
} from "@/lib/api";
import type { DocumentVersionInput } from "@/lib/api";
import { requireLiveSession } from "@/lib/session";
import type { ActionState, DocumentDownloadTicket, DocumentUploadTicket } from "./action-state";
import {
  checkboxValue,
  readAssetInput,
  readBudgetInput,
  readBudgetLineInput,
  readBuildingInput,
  readClientIssueInput,
  readClientIssueResponseInput,
  readCostEntryInput,
  readDocumentDecisionInput,
  readDocumentInput,
  readDocumentUpdateInput,
  readHandoverItemInput,
  readHandoverItemUpdateInput,
  readInspectionInput,
  readInspectionUpdateInput,
  readInvitationInput,
  readMemberInput,
  readMilestoneInput,
  readOrganisationInput,
  readPaymentInput,
  readPaymentMilestoneInput,
  readPhaseInput,
  readProjectInput,
  readProjectTeamInput,
  readReportInput,
  readReportTemplateInput,
  readSiteUpdateInput,
  readStakeholderInput,
  readTaskInput,
  readUnitInput,
  readVariationInput,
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

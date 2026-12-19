"use server";

import { revalidatePath } from "next/cache";
import {
  addBudgetLine,
  addTaskDependency,
  approveBudget,
  approveVariation,
  archiveProject,
  assignProjectMember,
  createAsset,
  createBudget,
  createBuilding,
  createCostEntry,
  createInvitation,
  createMilestone,
  createPaymentMilestone,
  createPhase,
  createProject,
  createSiteUpdate,
  createTask,
  createUnit,
  createVariation,
  deleteAsset,
  deleteBudget,
  deleteBudgetLine,
  deleteBuilding,
  deleteCostEntry,
  deleteMilestone,
  deletePayment,
  deletePaymentMilestone,
  deletePhase,
  deleteSiteUpdate,
  deleteTask,
  deleteUnit,
  deleteVariation,
  isApiError,
  recordPayment,
  rejectVariation,
  removeMember,
  removeProjectMember,
  removeTaskDependency,
  revokeInvitation,
  setSiteUpdateSharedWithClient,
  submitVariation,
  updateAsset,
  updateBudget,
  updateBudgetLine,
  updateBuilding,
  updateCostEntry,
  updateMember,
  updateMilestone,
  updateOrganisation,
  updatePayment,
  updatePaymentMilestone,
  updatePhase,
  updateProject,
  updateSiteUpdate,
  updateTask,
  updateUnit,
  updateVariation,
} from "@/lib/api";
import { requireLiveSession } from "@/lib/session";
import type { ActionState } from "./action-state";
import {
  checkboxValue,
  readAssetInput,
  readBudgetInput,
  readBudgetLineInput,
  readBuildingInput,
  readCostEntryInput,
  readInvitationInput,
  readMemberInput,
  readMilestoneInput,
  readOrganisationInput,
  readPaymentInput,
  readPaymentMilestoneInput,
  readPhaseInput,
  readProjectInput,
  readProjectTeamInput,
  readSiteUpdateInput,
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

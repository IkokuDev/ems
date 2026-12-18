"use server";

import { revalidatePath } from "next/cache";
import {
  archiveProject,
  assignProjectMember,
  createInvitation,
  createProject,
  isApiError,
  removeMember,
  removeProjectMember,
  revokeInvitation,
  updateMember,
  updateOrganisation,
  updateProject,
} from "@/lib/api";
import { requireLiveSession } from "@/lib/session";
import type { ActionState } from "./action-state";
import {
  readInvitationInput,
  readMemberInput,
  readOrganisationInput,
  readProjectInput,
  readProjectTeamInput,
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

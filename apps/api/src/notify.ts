import {
  createClientNotification,
  findOwnedStakeholder,
  prisma,
  type ClientNotificationType,
} from "@ems/db";

/**
 * Notification helper.
 *
 * A notification is a record for the client's own user account. Where a
 * relationship has no linked account there is nobody to notify, so nothing is
 * written — the record model stays honest about who was told.
 */

export interface NotifyStakeholderInput {
  organisationId: string;
  stakeholderId: string;
  projectId?: string | null;
  unitId?: string | null;
  lifecycleId?: string | null;
  communicationId?: string | null;
  actionId?: string | null;
  type: ClientNotificationType;
  title: string;
  body?: string | null;
}

export async function notifyStakeholderUser(input: NotifyStakeholderInput): Promise<void> {
  const stakeholder = await findOwnedStakeholder(prisma, input.organisationId, input.stakeholderId);
  if (!stakeholder?.userId) {
    return;
  }

  await createClientNotification(prisma, {
    organisationId: input.organisationId,
    recipientUserId: stakeholder.userId,
    projectId: input.projectId ?? null,
    unitId: input.unitId ?? null,
    lifecycleId: input.lifecycleId ?? null,
    communicationId: input.communicationId ?? null,
    actionId: input.actionId ?? null,
    type: input.type,
    title: input.title,
    body: input.body ?? null,
  });
}

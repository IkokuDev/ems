/**
 * Audit vocabulary.
 *
 * Audit events are append-only and are written by the API whenever a record is
 * created, changed, shared, or has its access altered. Keeping the action names
 * in one place stops typos from silently splitting a history in two.
 */

export const AUDIT_ACTIONS = {
  organisationRegistered: "organisation.registered",
  organisationUpdated: "organisation.updated",
  memberInvited: "member.invited",
  memberInvitationRevoked: "member.invitation_revoked",
  memberInvitationAccepted: "member.invitation_accepted",
  memberRoleChanged: "member.role_changed",
  memberRemoved: "member.removed",
  projectCreated: "project.created",
  projectUpdated: "project.updated",
  projectArchived: "project.archived",
  projectMemberAssigned: "project.member_assigned",
  projectMemberRemoved: "project.member_removed",
  phaseCreated: "phase.created",
  phaseUpdated: "phase.updated",
  phaseDeleted: "phase.deleted",
  buildingCreated: "building.created",
  buildingUpdated: "building.updated",
  buildingDeleted: "building.deleted",
  unitCreated: "unit.created",
  unitUpdated: "unit.updated",
  unitDeleted: "unit.deleted",
  assetCreated: "asset.created",
  assetUpdated: "asset.updated",
  assetDeleted: "asset.deleted",
  milestoneCreated: "milestone.created",
  milestoneUpdated: "milestone.updated",
  milestoneDeleted: "milestone.deleted",
  taskCreated: "task.created",
  taskUpdated: "task.updated",
  taskDeleted: "task.deleted",
  taskDependencyAdded: "task.dependency_added",
  taskDependencyRemoved: "task.dependency_removed",
  siteUpdateCreated: "site_update.created",
  siteUpdateUpdated: "site_update.updated",
  siteUpdateDeleted: "site_update.deleted",
  siteUpdateSharedWithClient: "site_update.shared_with_client",
  budgetCreated: "budget.created",
  budgetUpdated: "budget.updated",
  budgetApproved: "budget.approved",
  budgetDeleted: "budget.deleted",
  budgetLineAdded: "budget_line.added",
  budgetLineUpdated: "budget_line.updated",
  budgetLineRemoved: "budget_line.removed",
  costEntryCreated: "cost_entry.created",
  costEntryUpdated: "cost_entry.updated",
  costEntryDeleted: "cost_entry.deleted",
  paymentMilestoneCreated: "payment_milestone.created",
  paymentMilestoneUpdated: "payment_milestone.updated",
  paymentMilestoneDeleted: "payment_milestone.deleted",
  paymentRecorded: "payment.recorded",
  paymentUpdated: "payment.updated",
  paymentDeleted: "payment.deleted",
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

export const AUDIT_ENTITY_TYPES = {
  organisation: "organisation",
  membership: "organisation_membership",
  invitation: "invitation",
  project: "project",
  projectMembership: "project_membership",
  projectPhase: "project_phase",
  building: "building",
  unit: "unit",
  asset: "asset",
  milestone: "milestone",
  task: "task",
  siteUpdate: "site_update",
  budget: "budget",
  budgetLine: "budget_line",
  costEntry: "cost_entry",
  paymentMilestone: "payment_milestone",
  payment: "payment",
} as const;

export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[keyof typeof AUDIT_ENTITY_TYPES];

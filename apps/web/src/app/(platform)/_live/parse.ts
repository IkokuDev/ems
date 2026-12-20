import {
  ACCESS_DEVICE_KINDS,
  ALLOCATION_STATUSES,
  APPROVAL_DECISIONS,
  ASSET_CATEGORIES,
  ASSET_STATUSES,
  BUILDING_STATUSES,
  CLIENT_ACTION_STATUSES,
  CLIENT_ACTION_TYPES,
  CLIENT_COMMUNICATION_CATEGORIES,
  CLIENT_COMMUNICATION_CHANNELS,
  CLIENT_DECISION_TYPES,
  CLIENT_ISSUE_CATEGORIES,
  CLIENT_ISSUE_STATUSES,
  CLIENT_LIFECYCLE_STAGES,
  CLIENT_VISIBILITIES,
  COST_CATEGORIES,
  COST_ENTRY_TYPES,
  DEFECT_CATEGORIES,
  DEFECT_SEVERITIES,
  DEFECT_STATUSES,
  DELAY_REASON_CATEGORIES,
  DOCUMENT_CATEGORIES,
  DOCUMENT_STATUSES,
  ENQUIRY_CLIENT_TYPES,
  ENQUIRY_INTENDED_USES,
  ENQUIRY_PROFILES,
  ENQUIRY_SOURCES,
  ENQUIRY_STATUSES,
  ESTATE_ANNOUNCEMENT_CATEGORIES,
  ESTATE_ASSET_CATEGORIES,
  ESTATE_ASSET_STATUSES,
  HANDOVER_STATUSES,
  INSPECTION_STATUSES,
  INSPECTION_TYPES,
  MANAGEMENT_TRANSFER_ITEM_STATUSES,
  MANAGEMENT_TRANSFER_TYPES,
  MEMBERSHIP_ROLES,
  MILESTONE_STATUSES,
  PAYMENT_METHODS,
  PHASE_STATUSES,
  PROJECT_HEALTHS,
  PROJECT_ROLES,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  REFUND_STATUSES,
  REPORT_KINDS,
  RESERVATION_STATUSES,
  SERVICE_REQUEST_CATEGORIES,
  SERVICE_REQUEST_PRIORITIES,
  SITE_VISIT_STATUSES,
  SITE_VISIT_TYPES,
  SNAG_STATUSES,
  STAKEHOLDER_RELATIONSHIPS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TRANSACTION_DOCUMENT_GROUPS,
  TRANSACTION_DOCUMENT_STATUSES,
  TRANSACTION_DOCUMENT_TYPES,
  UNIT_STATUSES,
  UNIT_TYPES,
  VARIATION_TYPES,
  WARRANTY_KINDS,
  WEATHER_CONDITIONS,
} from "@ems/domain";
import type {
  AccessDeviceInput,
  AllocationInput,
  AssetInput,
  BudgetInput,
  BudgetLineInput,
  BuildingInput,
  ClientActionInput,
  ClientCommunicationInput,
  ClientDecisionInput,
  ClientEnquiryInput,
  ClientLifecycleInput,
  ClientStageChangeInput,
  CostEntryInput,
  CreateClientIssueInput,
  CreateHandoverItemInput,
  CreateInspectionInput,
  DefectInput,
  DocumentDecisionInput,
  DocumentInput,
  DocumentRequestInput,
  DocumentUpdateInput,
  EstateAnnouncementInput,
  EstateAssetInput,
  HandoverAppointmentInput,
  ManagementTransferInput,
  MilestoneInput,
  PaymentInput,
  PaymentMilestoneInput,
  PhaseInput,
  ProjectInput,
  ReportInput,
  ReportTemplateInput,
  ReservationInput,
  ServiceChargeInput,
  ServiceRequestInput,
  SiteUpdateInput,
  SiteVisitInput,
  SnagInput,
  StakeholderInput,
  TaskInput,
  TransactionDocumentInput,
  UnitInput,
  VariationInput,
  WarrantyPeriodInput,
} from "@/lib/api";

/**
 * FormData readers for the live-mode forms.
 *
 * HTML forms submit strings, while the API expects numbers, ISO dates, and
 * explicit nulls for cleared fields. These helpers do that translation in one
 * place so every action sends the same shape. The enum vocabularies come from
 * the domain package, so a value the API would reject can never be posted.
 */

export function requiredText(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

export function optionalText(formData: FormData, name: string): string | null {
  const value = requiredText(formData, name);
  return value === "" ? null : value;
}

export function optionalNumber(formData: FormData, name: string): number | null {
  const value = requiredText(formData, name);
  if (value === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** A `date` input submits `YYYY-MM-DD`, which is stored as UTC midnight. */
export function optionalDate(formData: FormData, name: string): string | null {
  const value = requiredText(formData, name);
  return value === "" ? null : new Date(`${value}T00:00:00.000Z`).toISOString();
}

/** Read one of a fixed set of enum values, falling back when absent. */
export function enumValue<T extends string>(
  formData: FormData,
  name: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const value = requiredText(formData, name);
  return (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

export function checkboxValue(formData: FormData, name: string): boolean {
  const value = formData.get(name);
  return value === "on" || value === "true";
}

/* ------------------------------------------------------------------ */
/* Per-form readers                                                    */
/* ------------------------------------------------------------------ */

export function readProjectInput(formData: FormData): ProjectInput {
  return {
    name: requiredText(formData, "name"),
    code: optionalText(formData, "code"),
    type: enumValue(formData, "type", PROJECT_TYPES, "RESIDENTIAL"),
    status: enumValue(formData, "status", PROJECT_STATUSES, "PLANNING"),
    health: enumValue(formData, "health", PROJECT_HEALTHS, "ON_TRACK"),
    description: optionalText(formData, "description"),
    addressLine: optionalText(formData, "addressLine"),
    city: optionalText(formData, "city"),
    region: optionalText(formData, "region"),
    country: optionalText(formData, "country"),
    latitude: optionalNumber(formData, "latitude"),
    longitude: optionalNumber(formData, "longitude"),
    budgetAmount: optionalNumber(formData, "budgetAmount"),
    currency: (requiredText(formData, "currency") || "NGN").toUpperCase(),
    startDate: optionalDate(formData, "startDate"),
    targetCompletionDate: optionalDate(formData, "targetCompletionDate"),
    actualCompletionDate: optionalDate(formData, "actualCompletionDate"),
    managerUserId: optionalText(formData, "managerUserId"),
  };
}

export function readProjectTeamInput(formData: FormData) {
  return {
    userId: requiredText(formData, "userId"),
    projectRole: enumValue(formData, "projectRole", PROJECT_ROLES, "PROJECT_MANAGER"),
    isPrimary: checkboxValue(formData, "isPrimary"),
  };
}

export function readInvitationInput(formData: FormData) {
  return {
    email: requiredText(formData, "email"),
    role: enumValue(formData, "role", MEMBERSHIP_ROLES, "MEMBER"),
  };
}

export function readMemberInput(formData: FormData) {
  return {
    role: enumValue(formData, "role", MEMBERSHIP_ROLES, "MEMBER"),
    jobTitle: optionalText(formData, "jobTitle"),
  };
}

export function readOrganisationInput(formData: FormData) {
  return {
    name: requiredText(formData, "name"),
    description: optionalText(formData, "description"),
    website: optionalText(formData, "website"),
    city: optionalText(formData, "city"),
    region: optionalText(formData, "region"),
    country: optionalText(formData, "country"),
    currency: (requiredText(formData, "currency") || "NGN").toUpperCase(),
    timezone: requiredText(formData, "timezone") || "UTC",
  };
}

/* ------------------------------------------------------------------ */
/* Delivery structure                                                  */
/* ------------------------------------------------------------------ */

/** A blank currency field leaves the API default (the organisation's) in place. */
function optionalCurrency(formData: FormData): string | undefined {
  return requiredText(formData, "currency").toUpperCase() || undefined;
}

export function readPhaseInput(formData: FormData): PhaseInput {
  return {
    name: requiredText(formData, "name"),
    code: optionalText(formData, "code"),
    description: optionalText(formData, "description"),
    sequence: optionalNumber(formData, "sequence") ?? undefined,
    status: enumValue(formData, "status", PHASE_STATUSES, "PLANNED"),
    startDate: optionalDate(formData, "startDate"),
    targetCompletionDate: optionalDate(formData, "targetCompletionDate"),
    actualCompletionDate: optionalDate(formData, "actualCompletionDate"),
  };
}

export function readBuildingInput(formData: FormData): BuildingInput {
  return {
    name: requiredText(formData, "name"),
    code: optionalText(formData, "code"),
    description: optionalText(formData, "description"),
    projectPhaseId: optionalText(formData, "projectPhaseId"),
    floors: optionalNumber(formData, "floors"),
    status: enumValue(formData, "status", BUILDING_STATUSES, "PLANNED"),
  };
}

export function readUnitInput(formData: FormData): UnitInput {
  return {
    buildingId: requiredText(formData, "buildingId"),
    name: requiredText(formData, "name"),
    unitType: enumValue(formData, "unitType", UNIT_TYPES, "APARTMENT"),
    status: enumValue(formData, "status", UNIT_STATUSES, "AVAILABLE"),
    bedrooms: optionalNumber(formData, "bedrooms"),
    bathrooms: optionalNumber(formData, "bathrooms"),
    floorArea: optionalNumber(formData, "floorArea"),
    priceAmount: optionalNumber(formData, "priceAmount"),
    currency: optionalCurrency(formData),
    notes: optionalText(formData, "notes"),
  };
}

export function readAssetInput(formData: FormData): AssetInput {
  return {
    name: requiredText(formData, "name"),
    category: enumValue(formData, "category", ASSET_CATEGORIES, "EQUIPMENT"),
    status: enumValue(formData, "status", ASSET_STATUSES, "PLANNED"),
    serialNumber: optionalText(formData, "serialNumber"),
    quantity: optionalNumber(formData, "quantity") ?? undefined,
    valueAmount: optionalNumber(formData, "valueAmount"),
    currency: optionalCurrency(formData),
    acquiredOn: optionalDate(formData, "acquiredOn"),
    notes: optionalText(formData, "notes"),
    buildingId: optionalText(formData, "buildingId"),
    unitId: optionalText(formData, "unitId"),
  };
}

/* ------------------------------------------------------------------ */
/* Delivery schedule                                                   */
/* ------------------------------------------------------------------ */

export function readMilestoneInput(formData: FormData): MilestoneInput {
  return {
    name: requiredText(formData, "name"),
    description: optionalText(formData, "description"),
    projectPhaseId: optionalText(formData, "projectPhaseId"),
    status: enumValue(formData, "status", MILESTONE_STATUSES, "NOT_STARTED"),
    plannedDate: optionalDate(formData, "plannedDate"),
    originalPlannedDate: optionalDate(formData, "originalPlannedDate"),
    actualDate: optionalDate(formData, "actualDate"),
    weightPercent: optionalNumber(formData, "weightPercent"),
    sequence: optionalNumber(formData, "sequence") ?? undefined,
    clientVisible: checkboxValue(formData, "clientVisible"),
  };
}

export function readTaskInput(formData: FormData): TaskInput {
  return {
    name: requiredText(formData, "name"),
    description: optionalText(formData, "description"),
    projectPhaseId: optionalText(formData, "projectPhaseId"),
    milestoneId: optionalText(formData, "milestoneId"),
    assigneeUserId: optionalText(formData, "assigneeUserId"),
    status: enumValue(formData, "status", TASK_STATUSES, "TODO"),
    priority: enumValue(formData, "priority", TASK_PRIORITIES, "MEDIUM"),
    progressPercent: optionalNumber(formData, "progressPercent") ?? undefined,
    plannedStart: optionalDate(formData, "plannedStart"),
    plannedEnd: optionalDate(formData, "plannedEnd"),
    actualStart: optionalDate(formData, "actualStart"),
    actualEnd: optionalDate(formData, "actualEnd"),
  };
}

/* ------------------------------------------------------------------ */
/* Site updates                                                        */
/* ------------------------------------------------------------------ */

export function readSiteUpdateInput(formData: FormData): SiteUpdateInput {
  return {
    // A blank date falls back to today; the field is otherwise required.
    updateDate: optionalDate(formData, "updateDate") ?? new Date().toISOString(),
    title: requiredText(formData, "title"),
    summary: requiredText(formData, "summary"),
    weather: enumValue(formData, "weather", WEATHER_CONDITIONS, "CLEAR"),
    workforceOnSite: optionalNumber(formData, "workforceOnSite") ?? 0,
    progressPercent: optionalNumber(formData, "progressPercent"),
    latitude: optionalNumber(formData, "latitude"),
    longitude: optionalNumber(formData, "longitude"),
  };
}

/* ------------------------------------------------------------------ */
/* Budgets                                                             */
/* ------------------------------------------------------------------ */

export function readBudgetInput(formData: FormData): BudgetInput {
  return {
    name: requiredText(formData, "name"),
    currency: (requiredText(formData, "currency") || "NGN").toUpperCase(),
    notes: optionalText(formData, "notes"),
  };
}

export function readBudgetLineInput(formData: FormData): BudgetLineInput {
  return {
    category: enumValue(formData, "category", COST_CATEGORIES, "OTHER"),
    name: requiredText(formData, "name"),
    description: optionalText(formData, "description"),
    amount: optionalNumber(formData, "amount") ?? 0,
  };
}

/* ------------------------------------------------------------------ */
/* Cost entries                                                        */
/* ------------------------------------------------------------------ */

export function readCostEntryInput(formData: FormData): CostEntryInput {
  return {
    type: enumValue(formData, "type", COST_ENTRY_TYPES, "ACTUAL"),
    category: enumValue(formData, "category", COST_CATEGORIES, "OTHER"),
    name: requiredText(formData, "name"),
    description: optionalText(formData, "description"),
    reference: optionalText(formData, "reference"),
    amount: optionalNumber(formData, "amount") ?? 0,
    incurredOn: optionalDate(formData, "incurredOn"),
  };
}

/* ------------------------------------------------------------------ */
/* Payment plan and receipts                                           */
/* ------------------------------------------------------------------ */

export function readPaymentMilestoneInput(formData: FormData): PaymentMilestoneInput {
  return {
    name: requiredText(formData, "name"),
    description: optionalText(formData, "description"),
    sequence: optionalNumber(formData, "sequence") ?? undefined,
    dueDate: optionalDate(formData, "dueDate"),
    amount: optionalNumber(formData, "amount") ?? 0,
  };
}

export function readPaymentInput(formData: FormData): PaymentInput {
  return {
    paymentMilestoneId: optionalText(formData, "paymentMilestoneId"),
    amount: optionalNumber(formData, "amount") ?? 0,
    // A blank date falls back to today; the field is otherwise required.
    receivedOn: optionalDate(formData, "receivedOn") ?? new Date().toISOString(),
    method: enumValue(formData, "method", PAYMENT_METHODS, "BANK_TRANSFER"),
    reference: optionalText(formData, "reference"),
    notes: optionalText(formData, "notes"),
  };
}

/* ------------------------------------------------------------------ */
/* Variations (change orders)                                          */
/* ------------------------------------------------------------------ */

export function readVariationInput(formData: FormData): VariationInput {
  return {
    reference: optionalText(formData, "reference"),
    title: requiredText(formData, "title"),
    description: optionalText(formData, "description"),
    type: enumValue(formData, "type", VARIATION_TYPES, "ADDITION"),
    amount: optionalNumber(formData, "amount") ?? 0,
    reason: optionalText(formData, "reason"),
  };
}

/* ------------------------------------------------------------------ */
/* Reports                                                             */
/* ------------------------------------------------------------------ */

/** A textarea of one value per line, trimmed with the blanks dropped. */
export function linesValue(formData: FormData, name: string): string[] {
  return requiredText(formData, name)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function readReportTemplateInput(formData: FormData): ReportTemplateInput {
  return {
    name: requiredText(formData, "name"),
    kind: enumValue(formData, "kind", REPORT_KINDS, "WEEKLY"),
    description: optionalText(formData, "description"),
    sections: linesValue(formData, "sections"),
    isActive: checkboxValue(formData, "isActive"),
  };
}

export function readReportInput(formData: FormData): ReportInput {
  return {
    templateId: optionalText(formData, "templateId"),
    title: requiredText(formData, "title"),
    kind: enumValue(formData, "kind", REPORT_KINDS, "WEEKLY"),
    periodLabel: requiredText(formData, "periodLabel"),
    summary: requiredText(formData, "summary"),
    highlights: linesValue(formData, "highlights"),
    progressPercent: optionalNumber(formData, "progressPercent"),
  };
}

/* ------------------------------------------------------------------ */
/* Client register (stakeholders)                                      */
/* ------------------------------------------------------------------ */

export function readStakeholderInput(formData: FormData): StakeholderInput {
  return {
    name: requiredText(formData, "name"),
    email: requiredText(formData, "email"),
    phone: optionalText(formData, "phone"),
    relationship: enumValue(formData, "relationship", STAKEHOLDER_RELATIONSHIPS, "HOMEOWNER"),
    unitId: optionalText(formData, "unitId"),
    notes: optionalText(formData, "notes"),
  };
}

/* ------------------------------------------------------------------ */
/* Client relations (issues, inspections, handover)                    */
/* ------------------------------------------------------------------ */

export function readClientIssueInput(formData: FormData): CreateClientIssueInput {
  return {
    stakeholderId: requiredText(formData, "stakeholderId"),
    title: requiredText(formData, "title"),
    body: optionalText(formData, "body"),
    category: enumValue(formData, "category", CLIENT_ISSUE_CATEGORIES, "QUESTION"),
  };
}

/** Read the answer a member records against a client's issue. */
export function readClientIssueResponseInput(formData: FormData) {
  return {
    response: requiredText(formData, "response"),
    status: enumValue(formData, "status", CLIENT_ISSUE_STATUSES, "RESOLVED"),
  };
}

export function readInspectionInput(formData: FormData): CreateInspectionInput {
  return {
    unitId: optionalText(formData, "unitId"),
    stakeholderId: optionalText(formData, "stakeholderId"),
    inspectionType: enumValue(formData, "inspectionType", INSPECTION_TYPES, "SNAGGING"),
    status: enumValue(formData, "status", INSPECTION_STATUSES, "SCHEDULED"),
    scheduledFor: optionalDate(formData, "scheduledFor"),
    completedAt: optionalDate(formData, "completedAt"),
    inspectorName: optionalText(formData, "inspectorName"),
    findings: optionalText(formData, "findings"),
    openSnags: optionalNumber(formData, "openSnags") ?? 0,
  };
}

export function readHandoverItemInput(formData: FormData): CreateHandoverItemInput {
  return {
    stakeholderId: optionalText(formData, "stakeholderId"),
    label: requiredText(formData, "label"),
    owner: optionalText(formData, "owner"),
    status: enumValue(formData, "status", HANDOVER_STATUSES, "PENDING"),
    sequence: optionalNumber(formData, "sequence") ?? undefined,
    completedAt: optionalDate(formData, "completedAt"),
  };
}

/** The subset a member can amend once an inspection exists. */
export function readInspectionUpdateInput(formData: FormData) {
  return {
    status: enumValue(formData, "status", INSPECTION_STATUSES, "SCHEDULED"),
    completedAt: optionalDate(formData, "completedAt"),
    findings: optionalText(formData, "findings"),
    openSnags: optionalNumber(formData, "openSnags") ?? 0,
  };
}

/** The subset a member can amend once a handover step exists. */
export function readHandoverItemUpdateInput(formData: FormData) {
  return {
    status: enumValue(formData, "status", HANDOVER_STATUSES, "PENDING"),
    completedAt: optionalDate(formData, "completedAt"),
  };
}

/* ------------------------------------------------------------------ */
/* Client lifecycle, actions, and communication                        */
/* ------------------------------------------------------------------ */

/** Read one of a fixed set of enum values, or `null` when left blank. */
function optionalEnumValue<T extends string>(
  formData: FormData,
  name: string,
  allowed: readonly T[],
): T | null {
  const value = requiredText(formData, name);
  return (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

export function readClientLifecycleInput(formData: FormData): ClientLifecycleInput {
  return {
    stakeholderId: requiredText(formData, "stakeholderId"),
    unitId: optionalText(formData, "unitId"),
    summary: optionalText(formData, "summary"),
    assignedToUserId: optionalText(formData, "assignedToUserId"),
    nextAction: optionalText(formData, "nextAction"),
    nextActionDue: optionalDate(formData, "nextActionDue"),
  };
}

export function readClientStageChangeInput(formData: FormData): ClientStageChangeInput {
  return {
    newStage: enumValue(formData, "newStage", CLIENT_LIFECYCLE_STAGES, "QUALIFIED"),
    reason: optionalText(formData, "reason"),
    note: optionalText(formData, "note"),
    visibility: enumValue(formData, "visibility", CLIENT_VISIBILITIES, "INTERNAL"),
    relatedUnitId: optionalText(formData, "relatedUnitId"),
    relatedContractRef: optionalText(formData, "relatedContractRef"),
  };
}

export function readClientActionInput(formData: FormData): ClientActionInput {
  return {
    stakeholderId: requiredText(formData, "stakeholderId"),
    lifecycleId: optionalText(formData, "lifecycleId"),
    type: enumValue(formData, "type", CLIENT_ACTION_TYPES, "OTHER"),
    title: requiredText(formData, "title"),
    description: optionalText(formData, "description"),
    dueDate: optionalDate(formData, "dueDate"),
    visibility: enumValue(formData, "visibility", CLIENT_VISIBILITIES, "CLIENT"),
    relatedEntityType: optionalText(formData, "relatedEntityType"),
    relatedEntityId: optionalText(formData, "relatedEntityId"),
  };
}

/** The status a member sets on a client action from the staff screen. */
export function readClientActionStatusInput(formData: FormData) {
  return {
    status: enumValue(formData, "status", CLIENT_ACTION_STATUSES, "COMPLETE"),
  };
}

export function readClientCommunicationInput(formData: FormData): ClientCommunicationInput {
  return {
    stakeholderId: requiredText(formData, "stakeholderId"),
    lifecycleId: optionalText(formData, "lifecycleId"),
    category: enumValue(formData, "category", CLIENT_COMMUNICATION_CATEGORIES, "GENERAL"),
    channel: enumValue(formData, "channel", CLIENT_COMMUNICATION_CHANNELS, "PORTAL"),
    subject: requiredText(formData, "subject"),
    body: requiredText(formData, "body"),
    visibility: enumValue(formData, "visibility", CLIENT_VISIBILITIES, "INTERNAL"),
    requiresAcknowledgement: checkboxValue(formData, "requiresAcknowledgement"),
    originalCommitmentDate: optionalDate(formData, "originalCommitmentDate"),
    revisedCommitmentDate: optionalDate(formData, "revisedCommitmentDate"),
    delayReason: optionalEnumValue(formData, "delayReason", DELAY_REASON_CATEGORIES),
    externalRef: optionalText(formData, "externalRef"),
  };
}

export function readDocumentRequestInput(formData: FormData): DocumentRequestInput {
  return {
    stakeholderId: requiredText(formData, "stakeholderId"),
    lifecycleId: optionalText(formData, "lifecycleId"),
    title: requiredText(formData, "title"),
    description: optionalText(formData, "description"),
    category: optionalEnumValue(formData, "category", DOCUMENT_CATEGORIES),
    dueDate: optionalDate(formData, "dueDate"),
  };
}

/** The review outcome a member records against a document request. */
export function readDocumentRequestReviewInput(formData: FormData) {
  return {
    status: enumValue(
      formData,
      "status",
      ["UNDER_REVIEW", "ACCEPTED", "REJECTED", "CANCELLED"] as const,
      "ACCEPTED",
    ),
    reviewNote: optionalText(formData, "reviewNote"),
  };
}

export function readClientDecisionInput(formData: FormData): ClientDecisionInput {
  return {
    stakeholderId: requiredText(formData, "stakeholderId"),
    lifecycleId: optionalText(formData, "lifecycleId"),
    title: requiredText(formData, "title"),
    description: optionalText(formData, "description"),
    type: enumValue(formData, "type", CLIENT_DECISION_TYPES, "OTHER"),
    variationId: optionalText(formData, "variationId"),
    costImpact: optionalNumber(formData, "costImpact"),
    scheduleImpactDays: optionalNumber(formData, "scheduleImpactDays"),
    expiresAt: optionalDate(formData, "expiresAt"),
  };
}

/** The choice a client makes on a decision from the portal. */
export function readPortalDecisionResponseInput(formData: FormData) {
  return {
    response: enumValue(formData, "response", ["APPROVED", "REJECTED"] as const, "APPROVED"),
    note: optionalText(formData, "note"),
  };
}

/* ------------------------------------------------------------------ */
/* Documents                                                           */
/* ------------------------------------------------------------------ */

/** The metadata that identifies a document and the records it is filed against. */
export function readDocumentInput(formData: FormData): DocumentInput {
  return {
    projectPhaseId: optionalText(formData, "projectPhaseId"),
    unitId: optionalText(formData, "unitId"),
    taskId: optionalText(formData, "taskId"),
    stakeholderId: optionalText(formData, "stakeholderId"),
    title: requiredText(formData, "title"),
    category: enumValue(formData, "category", DOCUMENT_CATEGORIES, "OTHER"),
    description: optionalText(formData, "description"),
    expiresOn: optionalDate(formData, "expiresOn"),
  };
}

/** The same fields, plus a status change when the form offers one. */
export function readDocumentUpdateInput(formData: FormData): DocumentUpdateInput {
  const input: DocumentUpdateInput = readDocumentInput(formData);
  if (requiredText(formData, "status") !== "") {
    input.status = enumValue(formData, "status", DOCUMENT_STATUSES, "ACTIVE");
  }
  return input;
}

/** An approval decision on a document, optionally tied to one version. */
export function readDocumentDecisionInput(formData: FormData): DocumentDecisionInput {
  return {
    decision: enumValue(formData, "decision", APPROVAL_DECISIONS, "APPROVED"),
    note: optionalText(formData, "note"),
    documentVersionId: optionalText(formData, "documentVersionId"),
  };
}

/* ------------------------------------------------------------------ */
/* Enquiries                                                           */
/* ------------------------------------------------------------------ */

export function readClientEnquiryInput(
  formData: FormData,
): ClientEnquiryInput & { contactName: string } {
  return {
    stakeholderId: optionalText(formData, "stakeholderId"),
    source: enumValue(formData, "source", ENQUIRY_SOURCES, "OTHER"),
    referralName: optionalText(formData, "referralName"),
    clientType: enumValue(formData, "clientType", ENQUIRY_CLIENT_TYPES, "INDIVIDUAL"),
    intendedUse: enumValue(formData, "intendedUse", ENQUIRY_INTENDED_USES, "HOME"),
    profile: enumValue(formData, "profile", ENQUIRY_PROFILES, "LOCAL"),
    contactName: requiredText(formData, "contactName"),
    contactEmail: optionalText(formData, "contactEmail"),
    contactPhone: optionalText(formData, "contactPhone"),
    preferredLocation: optionalText(formData, "preferredLocation"),
    preferredProperty: optionalText(formData, "preferredProperty"),
    budgetMinAmount: optionalNumber(formData, "budgetMinAmount"),
    budgetMaxAmount: optionalNumber(formData, "budgetMaxAmount"),
    currency: optionalCurrency(formData),
    paymentPreference: optionalText(formData, "paymentPreference"),
    approvedMaterials: optionalText(formData, "approvedMaterials"),
    assignedToUserId: optionalText(formData, "assignedToUserId"),
    followUpOwnerUserId: optionalText(formData, "followUpOwnerUserId"),
    followUpDate: optionalDate(formData, "followUpDate"),
    nextAction: optionalText(formData, "nextAction"),
    notes: optionalText(formData, "notes"),
  };
}

/** The move a member makes on an enquiry, and the relationship a conversion links. */
export function readClientEnquiryStatusInput(formData: FormData) {
  return {
    status: enumValue(formData, "status", ENQUIRY_STATUSES, "QUALIFYING"),
    stakeholderId: optionalText(formData, "stakeholderId"),
  };
}

/* ------------------------------------------------------------------ */
/* Site visits                                                         */
/* ------------------------------------------------------------------ */

export function readSiteVisitInput(formData: FormData): SiteVisitInput {
  return {
    stakeholderId: optionalText(formData, "stakeholderId"),
    enquiryId: optionalText(formData, "enquiryId"),
    lifecycleId: optionalText(formData, "lifecycleId"),
    unitId: optionalText(formData, "unitId"),
    buildingId: optionalText(formData, "buildingId"),
    projectPhaseId: optionalText(formData, "projectPhaseId"),
    plotReference: optionalText(formData, "plotReference"),
    type: enumValue(formData, "type", SITE_VISIT_TYPES, "PHYSICAL"),
    requestedDate: optionalDate(formData, "requestedDate"),
    confirmedDate: optionalDate(formData, "confirmedDate"),
    attendees: optionalText(formData, "attendees"),
    assignedToUserId: optionalText(formData, "assignedToUserId"),
    meetingLink: optionalText(formData, "meetingLink"),
    clientQuestions: optionalText(formData, "clientQuestions"),
    followUpAction: optionalText(formData, "followUpAction"),
    outcome: optionalText(formData, "outcome"),
    nextStage: optionalEnumValue(formData, "nextStage", CLIENT_LIFECYCLE_STAGES),
    notes: optionalText(formData, "notes"),
  };
}

/** Schedule, complete, cancel, or mark a visit as a no-show, with its details. */
export function readSiteVisitStatusInput(formData: FormData) {
  return {
    status: enumValue(formData, "status", SITE_VISIT_STATUSES, "SCHEDULED"),
    confirmedDate: optionalDate(formData, "confirmedDate"),
    meetingLink: optionalText(formData, "meetingLink"),
    outcome: optionalText(formData, "outcome"),
    clientQuestions: optionalText(formData, "clientQuestions"),
    followUpAction: optionalText(formData, "followUpAction"),
    nextStage: optionalEnumValue(formData, "nextStage", CLIENT_LIFECYCLE_STAGES),
  };
}

/* ------------------------------------------------------------------ */
/* Reservations                                                        */
/* ------------------------------------------------------------------ */

export function readReservationInput(formData: FormData): ReservationInput {
  return {
    stakeholderId: requiredText(formData, "stakeholderId"),
    enquiryId: optionalText(formData, "enquiryId"),
    lifecycleId: optionalText(formData, "lifecycleId"),
    unitId: optionalText(formData, "unitId"),
    reservationDate: optionalDate(formData, "reservationDate"),
    expiresAt: optionalDate(formData, "expiresAt"),
    reservationAmount: optionalNumber(formData, "reservationAmount"),
    approvedPrice: optionalNumber(formData, "approvedPrice"),
    currency: optionalCurrency(formData),
    paymentPlan: optionalText(formData, "paymentPlan"),
    finishSpecification: optionalText(formData, "finishSpecification"),
    clientVisible: checkboxValue(formData, "clientVisible"),
  };
}

/** Activate (with an optional override), expire, cancel, or convert a hold. */
export function readReservationStatusInput(formData: FormData) {
  return {
    status: enumValue(formData, "status", RESERVATION_STATUSES, "ACTIVE"),
    cancellationReason: optionalText(formData, "cancellationReason"),
    refundStatus: optionalEnumValue(formData, "refundStatus", REFUND_STATUSES),
    override: checkboxValue(formData, "override"),
    overrideNote: optionalText(formData, "overrideNote"),
  };
}

/* ------------------------------------------------------------------ */
/* Allocations                                                         */
/* ------------------------------------------------------------------ */

export function readAllocationInput(formData: FormData): AllocationInput {
  return {
    stakeholderId: requiredText(formData, "stakeholderId"),
    enquiryId: optionalText(formData, "enquiryId"),
    lifecycleId: optionalText(formData, "lifecycleId"),
    unitId: optionalText(formData, "unitId"),
    reservationId: optionalText(formData, "reservationId"),
    allocationLetterDocumentId: optionalText(formData, "allocationLetterDocumentId"),
    allocatedOn: optionalDate(formData, "allocatedOn"),
    clientVisible: checkboxValue(formData, "clientVisible"),
    notes: optionalText(formData, "notes"),
  };
}

/** Issue, accept, or cancel an allocation. */
export function readAllocationStatusInput(formData: FormData) {
  return {
    status: enumValue(formData, "status", ALLOCATION_STATUSES, "ISSUED"),
    cancellationReason: optionalText(formData, "cancellationReason"),
  };
}

/* ------------------------------------------------------------------ */
/* Transaction documents                                               */
/* ------------------------------------------------------------------ */

export function readTransactionDocumentInput(
  formData: FormData,
): TransactionDocumentInput & { title: string } {
  return {
    stakeholderId: optionalText(formData, "stakeholderId"),
    lifecycleId: optionalText(formData, "lifecycleId"),
    reservationId: optionalText(formData, "reservationId"),
    allocationId: optionalText(formData, "allocationId"),
    documentId: optionalText(formData, "documentId"),
    type: enumValue(formData, "type", TRANSACTION_DOCUMENT_TYPES, "OTHER"),
    group: enumValue(formData, "group", TRANSACTION_DOCUMENT_GROUPS, "OTHER"),
    title: requiredText(formData, "title"),
    clientVisible: checkboxValue(formData, "clientVisible"),
    dueDate: optionalDate(formData, "dueDate"),
    notes: optionalText(formData, "notes"),
  };
}

/** Move a checklist row along its review, with the reason it needs. */
export function readTransactionDocumentStatusInput(formData: FormData) {
  return {
    status: enumValue(formData, "status", TRANSACTION_DOCUMENT_STATUSES, "OUTSTANDING"),
    reason: optionalText(formData, "reason"),
  };
}

/* ------------------------------------------------------------------ */
/* Snags (construction participation)                                  */
/* ------------------------------------------------------------------ */

export function readSnagInput(formData: FormData): SnagInput {
  return {
    inspectionId: optionalText(formData, "inspectionId"),
    unitId: optionalText(formData, "unitId"),
    stakeholderId: optionalText(formData, "stakeholderId"),
    sequence: optionalNumber(formData, "sequence") ?? undefined,
    title: requiredText(formData, "title"),
    description: optionalText(formData, "description"),
    location: optionalText(formData, "location"),
    status: enumValue(formData, "status", SNAG_STATUSES, "OPEN"),
    raisedByClient: checkboxValue(formData, "raisedByClient"),
  };
}

/** The narrower edit a member makes on an existing snag's details. */
export function readSnagUpdateInput(formData: FormData) {
  return {
    title: requiredText(formData, "title"),
    description: optionalText(formData, "description"),
    location: optionalText(formData, "location"),
    status: enumValue(formData, "status", SNAG_STATUSES, "OPEN"),
  };
}

/** The member who takes a snag on. */
export function readSnagAssignInput(formData: FormData) {
  return { assignedToUserId: optionalText(formData, "assignedToUserId") };
}

/** The organisation's fix, with a note and optional evidence document. */
export function readSnagResolveInput(formData: FormData) {
  return {
    resolutionNote: requiredText(formData, "resolutionNote"),
    evidenceDocumentId: optionalText(formData, "evidenceDocumentId"),
  };
}

/** The note a client leaves when a fix is not good enough. */
export function readSnagReopenInput(formData: FormData) {
  return { reopenNote: requiredText(formData, "reopenNote") };
}

/* ------------------------------------------------------------------ */
/* Handover appointments                                               */
/* ------------------------------------------------------------------ */

export function readHandoverAppointmentInput(formData: FormData): HandoverAppointmentInput {
  return {
    stakeholderId: optionalText(formData, "stakeholderId"),
    unitId: optionalText(formData, "unitId"),
    scheduledFor: optionalDate(formData, "scheduledFor"),
    location: optionalText(formData, "location"),
    notes: optionalText(formData, "notes"),
  };
}

/** The amended details of an appointment a member reschedules. */
export function readHandoverAppointmentUpdateInput(formData: FormData) {
  return {
    scheduledFor: optionalDate(formData, "scheduledFor"),
    location: optionalText(formData, "location"),
    notes: optionalText(formData, "notes"),
  };
}

/** The exception a client records when they accept handover with reservations. */
export function readHandoverAppointmentAcceptInput(formData: FormData) {
  return { exceptionNote: optionalText(formData, "exceptionNote") };
}

/* ------------------------------------------------------------------ */
/* Access devices                                                      */
/* ------------------------------------------------------------------ */

export function readAccessDeviceInput(formData: FormData): AccessDeviceInput {
  return {
    unitId: optionalText(formData, "unitId"),
    stakeholderId: optionalText(formData, "stakeholderId"),
    label: requiredText(formData, "label"),
    kind: enumValue(formData, "kind", ACCESS_DEVICE_KINDS, "KEY"),
    reference: optionalText(formData, "reference"),
    notes: optionalText(formData, "notes"),
  };
}

/* ------------------------------------------------------------------ */
/* Warranty periods (after-sales)                                      */
/* ------------------------------------------------------------------ */

export function readWarrantyInput(formData: FormData): WarrantyPeriodInput {
  return {
    unitId: optionalText(formData, "unitId"),
    stakeholderId: optionalText(formData, "stakeholderId"),
    label: requiredText(formData, "label"),
    kind: enumValue(formData, "kind", WARRANTY_KINDS, "COMPREHENSIVE"),
    startDate: optionalDate(formData, "startDate"),
    endDate: optionalDate(formData, "endDate"),
    notes: optionalText(formData, "notes"),
  };
}

/** The amended details of a warranty period a member edits. */
export function readWarrantyUpdateInput(formData: FormData) {
  return {
    label: requiredText(formData, "label"),
    kind: enumValue(formData, "kind", WARRANTY_KINDS, "COMPREHENSIVE"),
    startDate: optionalDate(formData, "startDate"),
    endDate: optionalDate(formData, "endDate"),
    notes: optionalText(formData, "notes"),
  };
}

/* ------------------------------------------------------------------ */
/* Defect cases (after-sales)                                          */
/* ------------------------------------------------------------------ */

export function readDefectInput(formData: FormData): DefectInput {
  return {
    unitId: optionalText(formData, "unitId"),
    stakeholderId: optionalText(formData, "stakeholderId"),
    warrantyId: optionalText(formData, "warrantyId"),
    reference: optionalText(formData, "reference"),
    title: requiredText(formData, "title"),
    description: optionalText(formData, "description"),
    location: optionalText(formData, "location"),
    category: enumValue(formData, "category", DEFECT_CATEGORIES, "OTHER"),
    severity: enumValue(formData, "severity", DEFECT_SEVERITIES, "MEDIUM"),
    status: enumValue(formData, "status", DEFECT_STATUSES, "REPORTED"),
    raisedByClient: checkboxValue(formData, "raisedByClient"),
  };
}

/** The narrower edit a member makes on an existing case's details. */
export function readDefectUpdateInput(formData: FormData) {
  return {
    title: requiredText(formData, "title"),
    description: optionalText(formData, "description"),
    location: optionalText(formData, "location"),
    category: enumValue(formData, "category", DEFECT_CATEGORIES, "OTHER"),
    severity: enumValue(formData, "severity", DEFECT_SEVERITIES, "MEDIUM"),
  };
}

/** The organisation's triage: a case's category and severity. */
export function readDefectClassifyInput(formData: FormData) {
  return {
    category: enumValue(formData, "category", DEFECT_CATEGORIES, "OTHER"),
    severity: enumValue(formData, "severity", DEFECT_SEVERITIES, "MEDIUM"),
  };
}

/** The member who takes a case on. */
export function readDefectAssignInput(formData: FormData) {
  return { assignedToUserId: optionalText(formData, "assignedToUserId") };
}

/** The organisation's first response to a case. */
export function readDefectRespondInput(formData: FormData) {
  return { responseNote: requiredText(formData, "responseNote") };
}

/** The organisation's fix, with a note and optional evidence document. */
export function readDefectResolveInput(formData: FormData) {
  return {
    resolutionNote: requiredText(formData, "resolutionNote"),
    evidenceDocumentId: optionalText(formData, "evidenceDocumentId"),
  };
}

/** The note added when either side escalates a case. */
export function readDefectEscalateInput(formData: FormData) {
  return { escalationNote: requiredText(formData, "escalationNote") };
}

/** The note a client leaves when a fix is not good enough. */
export function readDefectReopenInput(formData: FormData) {
  return { reopenNote: requiredText(formData, "reopenNote") };
}

/* ------------------------------------------------------------------ */
/* Estate operations                                                   */
/* ------------------------------------------------------------------ */

export function readEstateAssetInput(formData: FormData): EstateAssetInput {
  return {
    buildingId: optionalText(formData, "buildingId"),
    unitId: optionalText(formData, "unitId"),
    name: requiredText(formData, "name"),
    category: enumValue(formData, "category", ESTATE_ASSET_CATEGORIES, "OTHER"),
    status: enumValue(formData, "status", ESTATE_ASSET_STATUSES, "PLANNED"),
    location: optionalText(formData, "location"),
    quantity: optionalNumber(formData, "quantity") ?? undefined,
    notes: optionalText(formData, "notes"),
  };
}

export function readServiceRequestInput(formData: FormData): ServiceRequestInput {
  return {
    unitId: optionalText(formData, "unitId"),
    estateAssetId: optionalText(formData, "estateAssetId"),
    stakeholderId: optionalText(formData, "stakeholderId"),
    title: requiredText(formData, "title"),
    description: optionalText(formData, "description"),
    category: enumValue(formData, "category", SERVICE_REQUEST_CATEGORIES, "OTHER"),
    priority: enumValue(formData, "priority", SERVICE_REQUEST_PRIORITIES, "MEDIUM"),
  };
}

/** The narrower edit a member makes on an existing request's details. */
export function readServiceRequestUpdateInput(formData: FormData) {
  return {
    title: requiredText(formData, "title"),
    description: optionalText(formData, "description"),
    category: enumValue(formData, "category", SERVICE_REQUEST_CATEGORIES, "OTHER"),
    priority: enumValue(formData, "priority", SERVICE_REQUEST_PRIORITIES, "MEDIUM"),
  };
}

/** The member who takes a request on. */
export function readServiceRequestAssignInput(formData: FormData) {
  return { assignedToUserId: optionalText(formData, "assignedToUserId") };
}

/** The work done to resolve a request. */
export function readServiceRequestResolveInput(formData: FormData) {
  return { resolutionNote: requiredText(formData, "resolutionNote") };
}

/** The reason a request is cancelled. */
export function readServiceRequestCancelInput(formData: FormData) {
  return { cancellationReason: optionalText(formData, "cancellationReason") };
}

export function readEstateAnnouncementInput(formData: FormData): EstateAnnouncementInput {
  return {
    title: requiredText(formData, "title"),
    body: requiredText(formData, "body"),
    category: enumValue(formData, "category", ESTATE_ANNOUNCEMENT_CATEGORIES, "GENERAL"),
  };
}

/** The narrower edit a member makes on a drafted notice. */
export function readEstateAnnouncementUpdateInput(formData: FormData) {
  return {
    title: requiredText(formData, "title"),
    body: requiredText(formData, "body"),
    category: enumValue(formData, "category", ESTATE_ANNOUNCEMENT_CATEGORIES, "GENERAL"),
  };
}

export function readServiceChargeInput(formData: FormData): ServiceChargeInput {
  return {
    unitId: optionalText(formData, "unitId"),
    stakeholderId: optionalText(formData, "stakeholderId"),
    periodLabel: requiredText(formData, "periodLabel"),
    amount: optionalNumber(formData, "amount"),
    currency: optionalCurrency(formData),
    dueDate: optionalDate(formData, "dueDate"),
    notes: optionalText(formData, "notes"),
  };
}

export function readManagementTransferInput(formData: FormData): ManagementTransferInput {
  return {
    type: enumValue(formData, "type", MANAGEMENT_TRANSFER_TYPES, "DEVELOPER_TO_ASSOCIATION"),
    fromPartyName: requiredText(formData, "fromPartyName"),
    toPartyName: requiredText(formData, "toPartyName"),
    effectiveDate: optionalDate(formData, "effectiveDate"),
    notes: optionalText(formData, "notes"),
    items: linesValue(formData, "items"),
  };
}

/** The narrower edit a member makes on a transfer's details. */
export function readManagementTransferUpdateInput(formData: FormData) {
  return {
    type: enumValue(formData, "type", MANAGEMENT_TRANSFER_TYPES, "DEVELOPER_TO_ASSOCIATION"),
    fromPartyName: requiredText(formData, "fromPartyName"),
    toPartyName: requiredText(formData, "toPartyName"),
    effectiveDate: optionalDate(formData, "effectiveDate"),
    notes: optionalText(formData, "notes"),
  };
}

/** The effective date a transfer completes against. */
export function readManagementTransferCompleteInput(formData: FormData) {
  return { effectiveDate: optionalDate(formData, "effectiveDate") };
}

/** The reason a transfer is cancelled. */
export function readManagementTransferCancelInput(formData: FormData) {
  return { cancellationReason: optionalText(formData, "cancellationReason") };
}

/** One step added to a transfer's checklist. */
export function readTransferItemInput(formData: FormData) {
  return {
    label: requiredText(formData, "label"),
    sequence: optionalNumber(formData, "sequence") ?? undefined,
  };
}

/** The amended state of a checklist step. */
export function readTransferItemUpdateInput(formData: FormData) {
  return {
    label: requiredText(formData, "label"),
    status: enumValue(formData, "status", MANAGEMENT_TRANSFER_ITEM_STATUSES, "PENDING"),
    notes: optionalText(formData, "notes"),
  };
}

/* The estate-operations actions a client takes, through the portal. */

export function readPortalServiceRequestInput(formData: FormData) {
  return {
    title: requiredText(formData, "title"),
    description: optionalText(formData, "description"),
    category: enumValue(formData, "category", SERVICE_REQUEST_CATEGORIES, "OTHER"),
    priority: enumValue(formData, "priority", SERVICE_REQUEST_PRIORITIES, "MEDIUM"),
    estateAssetId: optionalText(formData, "estateAssetId"),
  };
}

export function readPortalServiceRequestCancelInput(formData: FormData) {
  return { cancellationReason: optionalText(formData, "cancellationReason") };
}

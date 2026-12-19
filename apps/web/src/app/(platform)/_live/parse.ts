import {
  APPROVAL_DECISIONS,
  ASSET_CATEGORIES,
  ASSET_STATUSES,
  BUILDING_STATUSES,
  CLIENT_ISSUE_CATEGORIES,
  CLIENT_ISSUE_STATUSES,
  COST_CATEGORIES,
  COST_ENTRY_TYPES,
  DOCUMENT_CATEGORIES,
  DOCUMENT_STATUSES,
  HANDOVER_STATUSES,
  INSPECTION_STATUSES,
  INSPECTION_TYPES,
  MEMBERSHIP_ROLES,
  MILESTONE_STATUSES,
  PAYMENT_METHODS,
  PHASE_STATUSES,
  PROJECT_HEALTHS,
  PROJECT_ROLES,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  REPORT_KINDS,
  STAKEHOLDER_RELATIONSHIPS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  UNIT_STATUSES,
  UNIT_TYPES,
  VARIATION_TYPES,
  WEATHER_CONDITIONS,
} from "@ems/domain";
import type {
  AssetInput,
  BudgetInput,
  BudgetLineInput,
  BuildingInput,
  CostEntryInput,
  CreateClientIssueInput,
  CreateHandoverItemInput,
  CreateInspectionInput,
  DocumentDecisionInput,
  DocumentInput,
  DocumentUpdateInput,
  MilestoneInput,
  PaymentInput,
  PaymentMilestoneInput,
  PhaseInput,
  ProjectInput,
  ReportInput,
  ReportTemplateInput,
  SiteUpdateInput,
  StakeholderInput,
  TaskInput,
  UnitInput,
  VariationInput,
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
    actualDate: optionalDate(formData, "actualDate"),
    weightPercent: optionalNumber(formData, "weightPercent"),
    sequence: optionalNumber(formData, "sequence") ?? undefined,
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

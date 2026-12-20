import type {
  ClientAction,
  ClientCommunication,
  ClientDecision,
  DelayNotice,
  DefectReport,
  DocumentChecklistItem,
  EstateAnnouncementView,
  EstateAssetView,
  JourneyStep,
  ManagementTransferView,
  Reservation,
  ServiceChargeView,
  ServiceRequestView,
  Snag,
  Variation,
} from "./types";

/**
 * Fictional client-journey records for the presentation build.
 *
 * These records dramatise the twelve-step client journey in the specification
 * using the same fictional client as the rest of the demo dataset
 * (`cl_adeyinka` — Ayotunde Adeyinka, Marine Drive, unit A-1204). One record
 * belongs to a different client (`cl_marchetti`) so the demo can show that a
 * client never sees another client's records. An internal note is present with
 * `sharedWithClient: false` so the demo can show that internal notes stay
 * internal.
 */

/** The twelve-step journey, with the internal view and portal view side by side. */
export const demoJourney: JourneyStep[] = [
  {
    number: 1,
    title: "A prospect is qualified",
    description:
      "Sales records a qualified buyer against a development and links them to the organisation as a stakeholder.",
    internalView:
      "Client record created with contact details, budget range, and the development the buyer is interested in.",
    clientView:
      "The client is invited to the portal and sees only their own name, their development, and an empty action centre.",
    internalHref: "/projects/prj_marine_drive/client-relations",
    clientAnchor: "journey",
  },
  {
    number: 2,
    title: "A site visit is booked",
    description: "A site visit is scheduled and recorded against the client's record.",
    internalView:
      "Site visit entry with date, host, party size, and outcome notes for the sales team.",
    clientView: "The confirmed visit date, time, and meeting point appear in the client's portal.",
    internalHref: "/projects/prj_marine_drive/client-relations",
    clientAnchor: "communications",
  },
  {
    number: 3,
    title: "A unit is reserved",
    description: "The client reserves a specific unit with a reservation deposit.",
    internalView:
      "Reservation record linking the client to a unit, with deposit, expiry date, and sales agreement.",
    clientView:
      "The reserved unit, deposit recorded, reservation expiry, and the sales agreement appear in the portal.",
    internalHref: "/projects/prj_marine_drive/structure",
    clientAnchor: "reservation",
  },
  {
    number: 4,
    title: "A document is requested",
    description:
      "The organisation requests a document (for example identification) from the client.",
    internalView:
      "Document request raised against the client with type, due date, and review status.",
    clientView:
      "The request appears in the action centre and the document checklist with guidance and a due date.",
    internalHref: "/projects/prj_marine_drive/documents",
    clientAnchor: "documents",
  },
  {
    number: 5,
    title: "A deposit is recorded",
    description: "A receipt is recorded against the client's payment ledger.",
    internalView:
      "Payment entry against the client ledger, with amount, method, reference, and approver.",
    clientView:
      "The receipt appears in the client's payment ledger with the running balance and the next instalment.",
    internalHref: "/projects/prj_marine_drive/finance",
    clientAnchor: "payments",
  },
  {
    number: 6,
    title: "A construction milestone is shared",
    description: "A construction milestone is completed and the update is shared with the client.",
    internalView:
      "Milestone marked complete against the project schedule, with the progress update approved for sharing.",
    clientView:
      "An approved progress update with photographs and percentage complete appears in the portal.",
    internalHref: "/projects/prj_marine_drive/timeline",
    clientAnchor: "journey",
  },
  {
    number: 7,
    title: "A delay notice is issued",
    description: "A delay is recorded and a notice with a revised date is issued to the client.",
    internalView:
      "Delay recorded against the milestone with a reason and a revised forecast completion date.",
    clientView:
      "A delay notice with the reason and revised date appears in the portal — the original date stays visible.",
    internalHref: "/projects/prj_marine_drive/timeline",
    clientAnchor: "delay",
  },
  {
    number: 8,
    title: "A variation is presented for decision",
    description: "A variation or finish option is presented and the client's decision is recorded.",
    internalView:
      "Decision record with each option, its cost and time impact, and the client's chosen option.",
    clientView:
      "The presented options, costs, and time impacts appear in the portal so the client can decide.",
    internalHref: "/projects/prj_marine_drive/client-relations",
    clientAnchor: "decisions",
  },
  {
    number: 9,
    title: "An inspection is scheduled",
    description: "An inspection is booked against the client's unit.",
    internalView:
      "Inspection record with type, inspector, date, and the snags raised during the visit.",
    clientView:
      "The scheduled inspection and its outcome appear in the client's portal inspections list.",
    internalHref: "/projects/prj_marine_drive/client-relations",
    clientAnchor: "inspections",
  },
  {
    number: 10,
    title: "Snags are recorded and resolved",
    description: "Snags raised at inspection are tracked through to resolution.",
    internalView:
      "Snag register with location, sequence, owner, and resolution status for each item.",
    clientView:
      "Each snag and its progress appear in the portal, including snags the client raised themselves.",
    internalHref: "/projects/prj_marine_drive/client-relations",
    clientAnchor: "snags",
  },
  {
    number: 11,
    title: "Handover is completed",
    description: "The handover appointment is held and the handover checklist is signed off.",
    internalView:
      "Handover appointment and checklist with keys, meters, manuals, and warranty documents.",
    clientView:
      "The handover appointment and completed checklist appear in the portal once confirmed.",
    internalHref: "/projects/prj_marine_drive/client-relations",
    clientAnchor: "handover",
  },
  {
    number: 12,
    title: "A defect is reported and resolved",
    description:
      "After handover the client reports a defect and it is resolved within the warranty.",
    internalView:
      "Defect report routed to the responsible team, with acknowledgement, work, and resolution notes.",
    clientView:
      "The client raises the defect in the portal and follows its status through to resolution.",
    internalHref: "/projects/prj_marine_drive/client-relations",
    clientAnchor: "defects",
  },
];

/** Outstanding and completed tasks waiting on the demo client. */
export const demoClientActions: ClientAction[] = [
  {
    id: "act_adeyinka_photo_id",
    clientId: "cl_adeyinka",
    title: "Upload your government-issued photo identification",
    actionType: "Review a document",
    status: "outstanding",
    dueDate: "2025-05-02",
    guidance:
      "Upload a clear photo of your ID. The organisation reviews it and records the outcome against your record.",
  },
  {
    id: "act_adeyinka_variation",
    clientId: "cl_adeyinka",
    title: "Decide on the kitchen finish variation",
    actionType: "Approve a decision",
    status: "outstanding",
    dueDate: "2025-08-15",
    guidance:
      "Two finish options have been presented with their cost and time impacts. Choose the option you would like built.",
  },
  {
    id: "act_adeyinka_instalment",
    clientId: "cl_adeyinka",
    title: "Pay the next instalment",
    actionType: "Make a payment",
    status: "in_progress",
    dueDate: "2025-09-01",
    guidance:
      "A receipt will be recorded against your ledger once payment is received. Your balance updates immediately.",
  },
  {
    id: "act_adeyinka_handover",
    clientId: "cl_adeyinka",
    title: "Confirm your handover appointment",
    actionType: "Confirm handover",
    status: "outstanding",
    dueDate: "2026-01-20",
    guidance: "Confirm the proposed handover date and time, or ask for a change.",
  },
  {
    id: "act_adeyinka_inspection",
    clientId: "cl_adeyinka",
    title: "Book your pre-handover inspection",
    actionType: "Book an inspection",
    status: "completed",
    dueDate: "2025-11-13",
    guidance: "Choose a date for your pre-handover inspection. The team confirms the appointment.",
  },
  {
    id: "act_adeyinka_defect",
    clientId: "cl_adeyinka",
    title: "Report any defect you notice after handover",
    actionType: "Respond to a request",
    status: "completed",
    dueDate: "2026-02-01",
    guidance:
      "Tell the team about anything that is not right so it can be fixed within the warranty period.",
  },
  {
    id: "act_marchetti_instalment",
    clientId: "cl_marchetti",
    title: "Pay the next instalment",
    actionType: "Make a payment",
    status: "overdue",
    dueDate: "2025-07-01",
    guidance: "This action belongs to a different client and is never visible to the demo client.",
  },
];

/**
 * The communication timeline. The final entry is an internal note
 * (`sharedWithClient: false`) that must never appear in the client portal.
 */
export const demoCommunications: ClientCommunication[] = [
  {
    id: "com_adeyinka_qualified",
    clientId: "cl_adeyinka",
    channel: "Phone note",
    category: "Update",
    subject: "Qualified after an introductory call",
    body: "Discussed budget, preferred floor, and completion window. Client is ready to view Marine Drive.",
    sentOn: "2025-04-12",
    sentBy: "Bola Okonkwo",
    sharedWithClient: true,
  },
  {
    id: "com_adeyinka_site_visit",
    clientId: "cl_adeyinka",
    channel: "Email",
    category: "Notice",
    subject: "Your site visit is confirmed",
    body: "Your visit to Marine Drive is booked for 18 April at 11:00. Please meet the sales team at the site office.",
    sentOn: "2025-04-15",
    sentBy: "Bola Okonkwo",
    sharedWithClient: true,
  },
  {
    id: "com_adeyinka_deposit",
    clientId: "cl_adeyinka",
    channel: "Portal message",
    category: "Financial",
    subject: "Reservation deposit received",
    body: "We have recorded your reservation deposit of ₦2,000,000 against unit A-1204. Your reservation is confirmed.",
    sentOn: "2025-04-18",
    sentBy: "Ngozi Eze",
    sharedWithClient: true,
  },
  {
    id: "com_adeyinka_document_request",
    clientId: "cl_adeyinka",
    channel: "Portal message",
    category: "Request",
    subject: "We need your photo identification",
    body: "Please upload a government-issued photo ID so we can complete your buyer file.",
    sentOn: "2025-04-22",
    sentBy: "Ngozi Eze",
    sharedWithClient: true,
  },
  {
    id: "com_adeyinka_milestone",
    clientId: "cl_adeyinka",
    channel: "Email",
    category: "Update",
    subject: "Structural frame complete on Tower A",
    body: "The structural frame for your floor is complete. Photographs from site are in your portal.",
    sentOn: "2025-09-30",
    sentBy: "Pere Adekunle",
    sharedWithClient: true,
  },
  {
    id: "com_adeyinka_delay",
    clientId: "cl_adeyinka",
    channel: "Email",
    category: "Notice",
    subject: "Revised completion date for unit A-1204",
    body: "Following extended rainfall, we have moved your forecast completion to 10 January 2026. The reason and the original date are shown in your portal.",
    sentOn: "2025-10-06",
    sentBy: "Pere Adekunle",
    sharedWithClient: true,
  },
  {
    id: "com_adeyinka_variation",
    clientId: "cl_adeyinka",
    channel: "Portal message",
    category: "Decision",
    subject: "Kitchen finish options for your decision",
    body: "Two kitchen finish options are available. Each shows its cost and time impact. Please choose the option you prefer.",
    sentOn: "2025-08-01",
    sentBy: "Bola Okonkwo",
    sharedWithClient: true,
  },
  {
    id: "com_adeyinka_defect",
    clientId: "cl_adeyinka",
    channel: "Portal message",
    category: "Request",
    subject: "Your defect report has been received",
    body: "Thank you for reporting the slow drainage in the second bathroom. Our team has been assigned and will contact you.",
    sentOn: "2026-01-25",
    sentBy: "Ngozi Eze",
    sharedWithClient: true,
  },
  {
    id: "com_adeyinka_internal",
    clientId: "cl_adeyinka",
    channel: "Site meeting",
    category: "Update",
    subject: "INTERNAL — pricing floor for the kitchen upgrade",
    body: "Internal note: hold the upgrade floor price at ₦1,450,000 until the Q2 cost review. Do not share supplier pricing with the client.",
    sentOn: "2025-08-02",
    sentBy: "Bola Okonkwo",
    sharedWithClient: false,
  },
];

/** Delay notices issued to the demo client. */
export const demoDelayNotices: DelayNotice[] = [
  {
    id: "dly_adeyinka_rain",
    clientId: "cl_adeyinka",
    title: "Forecast completion moved to 10 January 2026",
    reason: "Extended rainfall delayed external works",
    originalDate: "2025-12-15",
    revisedDate: "2026-01-10",
    issuedOn: "2025-10-06",
    note: "External works and landscaping were paused for eleven working days. Internal fit-out was not affected.",
  },
];

/** Variations presented to, or approved by, the demo client. */
export const demoVariations: Variation[] = [
  {
    id: "var_adeyinka_kitchen",
    clientId: "cl_adeyinka",
    reference: "VAR-2025-014",
    title: "Kitchen finish upgrade",
    description: "Upgrade to quartz worktops and soft-close units throughout the kitchen.",
    costImpact: 1_450_000,
    timeImpactDays: 0,
    status: "proposed",
  },
  {
    id: "var_adeyinka_balcony",
    clientId: "cl_adeyinka",
    reference: "VAR-2025-021",
    title: "Balcony glass balustrade",
    description: "Replace the painted balustrade with a frameless glass balustrade.",
    costImpact: 980_000,
    timeImpactDays: 4,
    status: "approved",
  },
];

/** Decisions presented to the demo client. */
export const demoClientDecisions: ClientDecision[] = [
  {
    id: "dec_adeyinka_kitchen",
    clientId: "cl_adeyinka",
    title: "Kitchen finish",
    decisionType: "Variation",
    status: "presented",
    presentedOn: "2025-08-01",
    options: [
      { label: "Standard laminate (included)", costImpact: 0, timeImpactDays: 0 },
      { label: "Quartz upgrade", costImpact: 1_450_000, timeImpactDays: 0 },
      { label: "Premium stone with soft-close", costImpact: 2_100_000, timeImpactDays: 5 },
    ],
  },
  {
    id: "dec_adeyinka_balcony",
    clientId: "cl_adeyinka",
    title: "Balcony balustrade",
    decisionType: "Upgrade",
    status: "decided",
    presentedOn: "2025-07-10",
    decidedOn: "2025-07-14",
    chosenOption: "Glass balustrade",
    response: "Approved — please proceed with the glass balustrade.",
    options: [
      { label: "Painted metal (included)", costImpact: 0, timeImpactDays: 0 },
      { label: "Glass balustrade", costImpact: 980_000, timeImpactDays: 4 },
    ],
  },
];

/** Snags raised at the demo client's inspections. */
export const demoSnags: Snag[] = [
  {
    id: "snag_adeyinka_01",
    clientId: "cl_adeyinka",
    inspectionType: "Pre-handover",
    sequence: 1,
    title: "Scratch on the master bedroom wardrobe door",
    location: "Master bedroom",
    status: "resolved",
    raisedByClient: true,
  },
  {
    id: "snag_adeyinka_02",
    clientId: "cl_adeyinka",
    inspectionType: "Pre-handover",
    sequence: 2,
    title: "Kitchen tap drips after use",
    location: "Kitchen",
    status: "resolved",
    raisedByClient: true,
  },
  {
    id: "snag_adeyinka_03",
    clientId: "cl_adeyinka",
    inspectionType: "Pre-handover",
    sequence: 3,
    title: "Living room window seal to be re-seated",
    location: "Living room",
    status: "confirmed",
    raisedByClient: false,
  },
];

/** Post-handover defect reports. */
export const demoDefectReports: DefectReport[] = [
  {
    id: "def_adeyinka_drainage",
    clientId: "cl_adeyinka",
    reference: "DEF-2026-003",
    title: "Slow drainage in the second bathroom",
    category: "Plumbing",
    severity: "medium",
    status: "resolved",
    raisedOn: "2026-01-24",
    response: "Drain rodded and flow tested. Please let us know if it recurs within the warranty.",
    resolvedOn: "2026-01-28",
  },
];

/** The demo client's reservation. */
export const demoReservations: Reservation[] = [
  {
    id: "res_adeyinka_a1204",
    clientId: "cl_adeyinka",
    reference: "RES-2025-058",
    unitId: "u_md_a1204",
    reservedOn: "2025-04-18",
    expiryDate: "2025-05-18",
    depositAmount: 2_000_000,
    status: "converted",
    salesAgreement: "Sales agreement executed 20 May 2025",
  },
];

/** The required-document checklist for the demo client. */
export const demoDocumentChecklist: DocumentChecklistItem[] = [
  {
    id: "dc_adeyinka_id",
    clientId: "cl_adeyinka",
    title: "Government-issued photo identification",
    required: true,
    status: "outstanding",
    requestedOn: "2025-04-22",
  },
  {
    id: "dc_adeyinka_agreement",
    clientId: "cl_adeyinka",
    title: "Executed sales agreement",
    required: true,
    status: "approved",
    requestedOn: "2025-04-18",
  },
  {
    id: "dc_adeyinka_proof",
    clientId: "cl_adeyinka",
    title: "Proof of address",
    required: false,
    status: "received",
    requestedOn: "2025-04-25",
  },
  {
    id: "dc_adeyinka_mortgage",
    clientId: "cl_adeyinka",
    title: "Mortgage offer letter",
    required: false,
    status: "superseded",
    requestedOn: "2025-05-02",
  },
];

/** Estate service requests for the demo development. */
export const demoServiceRequests: ServiceRequestView[] = [
  {
    id: "srv_marine_inner_road",
    clientId: "cl_adeyinka",
    title: "Pothole on the inner estate road",
    target: "Inner estate road (shared)",
    category: "Roads and drainage",
    priority: "medium",
    status: "in_progress",
    raisedOn: "2026-02-03",
  },
  {
    id: "srv_marine_gen",
    clientId: "cl_adeyinka",
    title: "Communal generator servicing",
    target: "Communal generator (shared)",
    category: "Utilities",
    priority: "low",
    status: "closed",
    raisedOn: "2026-01-12",
    resolutionNote: "Service completed and log book updated.",
  },
  {
    id: "srv_marine_unit_a1204",
    clientId: "cl_adeyinka",
    title: "Gate remote not syncing",
    target: "Unit A-1204 (private)",
    category: "Security",
    priority: "low",
    status: "acknowledged",
    raisedOn: "2026-02-10",
  },
];

/** Estate announcements for the demo development. */
export const demoEstateAnnouncements: EstateAnnouncementView[] = [
  {
    id: "ann_marine_maintenance",
    projectId: "prj_marine_drive",
    title: "Scheduled borehole maintenance, 6 March",
    category: "Maintenance",
    publishedOn: "2026-02-20",
    body: "Water supply will pause between 09:00 and 13:00 while the borehole pump is serviced. Please store water in advance.",
    status: "published",
  },
  {
    id: "ann_marine_fees",
    projectId: "prj_marine_drive",
    title: "2026 first-quarter service charge",
    category: "Fees",
    publishedOn: "2026-01-05",
    body: "The first-quarter service charge has been issued. The statement is available in your portal.",
    status: "published",
  },
  {
    id: "ann_marine_event",
    projectId: "prj_marine_drive",
    title: "Residents' association meeting (draft)",
    category: "Event",
    publishedOn: "2026-03-01",
    body: "A draft notice for the first residents' association meeting. Not yet published.",
    status: "draft",
  },
];

/** Service-charge statements for the demo client. */
export const demoServiceCharges: ServiceChargeView[] = [
  {
    id: "sc_adeyinka_2026q1",
    clientId: "cl_adeyinka",
    periodLabel: "2026 · Q1",
    amount: 12_000,
    currency: "NGN",
    dueDate: "2026-02-28",
    status: "issued",
  },
  {
    id: "sc_adeyinka_2025q4",
    clientId: "cl_adeyinka",
    periodLabel: "2025 · Q4",
    amount: 11_500,
    currency: "NGN",
    dueDate: "2025-11-30",
    status: "paid",
  },
];

/** Shared and private estate assets for the demo development. */
export const demoEstateAssets: EstateAssetView[] = [
  {
    id: "asset_marine_inner_road",
    projectId: "prj_marine_drive",
    name: "Inner estate road",
    category: "Roads",
    location: "Whole estate",
    status: "active",
    shared: true,
  },
  {
    id: "asset_marine_gatehouse",
    projectId: "prj_marine_drive",
    name: "Gatehouse",
    category: "Security",
    location: "Main entrance",
    status: "active",
    shared: true,
  },
  {
    id: "asset_marine_borehole",
    projectId: "prj_marine_drive",
    name: "Borehole",
    category: "Utilities",
    location: "Utilities compound",
    status: "maintenance",
    shared: true,
  },
  {
    id: "asset_marine_private_wall",
    projectId: "prj_marine_drive",
    name: "Boundary wall (unit A-1204)",
    category: "Other",
    location: "Unit A-1204",
    status: "active",
    shared: false,
  },
];

/** Management-transfer checklists for the demo development. */
export const demoManagementTransfers: ManagementTransferView[] = [
  {
    id: "mt_marine_association",
    projectId: "prj_marine_drive",
    type: "Developer to residents' association",
    status: "in_progress",
    fromParty: "Marine Drive Developments",
    toParty: "Marine Drive Residents' Association",
    effectiveDate: "2026-06-30",
    checklist: [
      { label: "Asset register handed over", status: "complete" },
      { label: "Service contracts transferred", status: "in_progress" },
      { label: "Reserve fund reconciled", status: "pending" },
      { label: "As-built drawings lodged", status: "pending" },
    ],
  },
  {
    id: "mt_marine_manager",
    projectId: "prj_marine_drive",
    type: "Developer to managing agent",
    status: "completed",
    fromParty: "Marine Drive Developments",
    toParty: "Harbour Facilities Management",
    effectiveDate: "2024-12-31",
    checklist: [
      { label: "Management agreement signed", status: "complete" },
      { label: "Operations handover meeting held", status: "complete" },
    ],
  },
];

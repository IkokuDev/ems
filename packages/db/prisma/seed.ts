/**
 * Seed the fictional demonstration dataset.
 *
 * Everything here is fictional and idempotent: re-running the seed updates the
 * same records rather than duplicating them. It exists so the live-mode
 * application can be explored without a real customer's data.
 *
 * The password hash is produced by the API's own hashing routine (imported
 * directly from the API source) so seeded sign-in credentials are verified by
 * exactly the same code path as a real sign-in.
 */
import { createHash } from "node:crypto";
import { MembershipRole, PrismaClient, ProjectRole } from "@prisma/client";
import type {
  AccessDeviceKind,
  AllocationStatus,
  ApprovalDecision,
  AssetCategory,
  AssetStatus,
  BuildingStatus,
  ClientActionStatus,
  ClientActionType,
  ClientCommunicationCategory,
  ClientCommunicationChannel,
  ClientCommunicationStatus,
  ClientDecisionStatus,
  ClientDecisionType,
  ClientIssueCategory,
  ClientIssueStatus,
  ClientLifecycleStage,
  ClientNotificationType,
  ClientVisibility,
  CostCategory,
  CostEntryType,
  DefectCategory,
  DefectSeverity,
  DefectStatus,
  DelayReasonCategory,
  DocumentApprovalStatus,
  DocumentCategory,
  DocumentRequestStatus,
  DocumentStatus,
  EnquiryClientType,
  EnquiryIntendedUse,
  EnquiryProfile,
  EnquirySource,
  EnquiryStatus,
  EstateAnnouncementCategory,
  EstateAnnouncementStatus,
  EstateAssetCategory,
  EstateAssetStatus,
  HandoverAppointmentStatus,
  HandoverStatus,
  InspectionStatus,
  InspectionType,
  ManagementTransferItemStatus,
  ManagementTransferStatus,
  ManagementTransferType,
  MilestoneStatus,
  NotificationDeliveryState,
  PaymentMethod,
  PhaseStatus,
  ProjectHealth,
  ProjectStatus,
  ProjectType,
  RefundStatus,
  ReportKind,
  ReportStatus,
  ReservationStatus,
  ServiceChargeStatus,
  ServiceRequestCategory,
  ServiceRequestPriority,
  ServiceRequestStatus,
  SiteVisitStatus,
  SiteVisitType,
  SnagStatus,
  StakeholderRelationship,
  TaskPriority,
  TaskStatus,
  TransactionDocumentGroup,
  TransactionDocumentStatus,
  TransactionDocumentType,
  UnitStatus,
  UnitType,
  VariationStatus,
  VariationType,
  WarrantyKind,
  WeatherCondition,
} from "@prisma/client";
import { hashPassword } from "../../../apps/api/src/auth/password";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "DemoPassw0rd!";
// Deterministic so re-seeding does not create a second pending invitation.
const DEMO_INVITATION_TOKEN = "seeded-demo-invitation-token-not-usable-in-production";

interface DemoMember {
  email: string;
  name: string;
  role: MembershipRole;
  jobTitle: string;
}

const MEMBERS: DemoMember[] = [
  {
    email: "owner@example.com",
    name: "Amara Okonkwo",
    role: "OWNER",
    jobTitle: "Managing Director",
  },
  {
    email: "admin@example.com",
    name: "Tunde Bello",
    role: "ADMIN",
    jobTitle: "Head of Operations",
  },
  {
    email: "manager@example.com",
    name: "Chiamaka Eze",
    role: "MANAGER",
    jobTitle: "Development Manager",
  },
  {
    email: "member@example.com",
    name: "Ifeanyi Nwosu",
    role: "MEMBER",
    jobTitle: "Project Engineer",
  },
  { email: "viewer@example.com", name: "Zainab Musa", role: "VIEWER", jobTitle: "Analyst" },
  {
    email: "contractor@example.com",
    name: "Site Works Ltd",
    role: "CONTRACTOR",
    jobTitle: "Main contractor",
  },
  {
    email: "client@example.com",
    name: "Grace Adeyemi",
    role: "CLIENT",
    jobTitle: "Off-plan buyer",
  },
];

interface DemoProject {
  name: string;
  slug: string;
  code: string;
  type: ProjectType;
  status: ProjectStatus;
  health: ProjectHealth;
  description: string;
  addressLine: string;
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  budgetAmount: number;
  startDate: string;
  targetCompletionDate: string;
  managerEmail: string;
}

const PROJECTS: DemoProject[] = [
  {
    name: "Marine Drive Estate",
    slug: "marine-drive-estate",
    code: "MDE-01",
    type: "RESIDENTIAL",
    status: "ACTIVE",
    health: "ON_TRACK",
    description: "42-unit gated residential estate with shared amenities.",
    addressLine: "Plot 12, Marine Drive",
    city: "Lagos",
    region: "Lagos State",
    country: "Nigeria",
    latitude: 6.4281,
    longitude: 3.4219,
    budgetAmount: 1_850_000_000,
    startDate: "2025-03-01",
    targetCompletionDate: "2027-02-28",
    managerEmail: "manager@example.com",
  },
  {
    name: "Aberdeen Heights",
    slug: "aberdeen-heights",
    code: "ABH-02",
    type: "MIXED_USE",
    status: "ACTIVE",
    health: "AT_RISK",
    description: "Retail podium with eight residential floors above.",
    addressLine: "5 Aberdeen Road",
    city: "Abuja",
    region: "Federal Capital Territory",
    country: "Nigeria",
    latitude: 9.0579,
    longitude: 7.4951,
    budgetAmount: 3_400_000_000,
    startDate: "2024-09-15",
    targetCompletionDate: "2026-12-31",
    managerEmail: "manager@example.com",
  },
  {
    name: "Lekki Logistics Park",
    slug: "lekki-logistics-park",
    code: "LLP-03",
    type: "LOGISTICS",
    status: "PLANNING",
    health: "ON_TRACK",
    description: "Warehousing and distribution park on a 12-hectare site.",
    addressLine: "Km 42, Lekki-Epe Expressway",
    city: "Lekki",
    region: "Lagos State",
    country: "Nigeria",
    latitude: 6.4698,
    longitude: 3.5852,
    budgetAmount: 5_100_000_000,
    startDate: "2026-04-01",
    targetCompletionDate: "2028-06-30",
    managerEmail: "admin@example.com",
  },
  {
    name: "Palm Court Retail",
    slug: "palm-court-retail",
    code: "PCR-04",
    type: "RETAIL",
    status: "ON_HOLD",
    health: "DELAYED",
    description: "Neighbourhood retail centre, paused pending a site re-survey.",
    addressLine: "18 Palm Court Avenue",
    city: "Port Harcourt",
    region: "Rivers State",
    country: "Nigeria",
    latitude: 4.8156,
    longitude: 7.0498,
    budgetAmount: 780_000_000,
    startDate: "2025-07-01",
    targetCompletionDate: "2026-11-30",
    managerEmail: "admin@example.com",
  },
];

interface DemoUnit {
  name: string;
  unitType: UnitType;
  status: UnitStatus;
  bedrooms?: number;
  bathrooms?: number;
  floorArea?: number;
  priceAmount?: number;
}

interface DemoBuilding {
  name: string;
  code: string;
  floors?: number;
  status: BuildingStatus;
  units: DemoUnit[];
}

interface DemoPhase {
  name: string;
  code: string;
  sequence: number;
  status: PhaseStatus;
  startDate?: string;
  targetCompletionDate?: string;
  actualCompletionDate?: string;
  buildings: DemoBuilding[];
}

interface DemoAsset {
  name: string;
  category: AssetCategory;
  status: AssetStatus;
  serialNumber?: string;
  quantity?: number;
  valueAmount?: number;
  acquiredOn?: string;
  buildingName?: string;
  unitName?: string;
}

interface DemoStructure {
  slug: string;
  phases: DemoPhase[];
  assets: DemoAsset[];
}

/**
 * Delivery structure for the demonstration projects. Unit names are unique
 * within a project so a seeded asset can be attached to one by name.
 */
const STRUCTURES: DemoStructure[] = [
  {
    slug: "marine-drive-estate",
    phases: [
      {
        name: "Enabling works",
        code: "MDE-P0",
        sequence: 1,
        status: "COMPLETED",
        startDate: "2025-03-01",
        targetCompletionDate: "2025-06-30",
        actualCompletionDate: "2025-07-10",
        buildings: [
          { name: "Site Office", code: "SO-01", floors: 1, status: "COMPLETED", units: [] },
        ],
      },
      {
        name: "Phase 1 — Blocks A–C",
        code: "MDE-P1",
        sequence: 2,
        status: "IN_PROGRESS",
        startDate: "2025-07-01",
        targetCompletionDate: "2026-12-31",
        buildings: [
          {
            name: "Block A",
            code: "A",
            floors: 4,
            status: "UNDER_CONSTRUCTION",
            units: [
              {
                name: "A-01",
                unitType: "APARTMENT",
                status: "AVAILABLE",
                bedrooms: 3,
                bathrooms: 3,
                floorArea: 165.5,
                priceAmount: 145_000_000,
              },
              {
                name: "A-02",
                unitType: "APARTMENT",
                status: "RESERVED",
                bedrooms: 3,
                bathrooms: 2,
                floorArea: 158,
                priceAmount: 138_000_000,
              },
              {
                name: "A-03",
                unitType: "DUPLEX",
                status: "AVAILABLE",
                bedrooms: 4,
                bathrooms: 4,
                floorArea: 240,
                priceAmount: 265_000_000,
              },
            ],
          },
          {
            name: "Block B",
            code: "B",
            floors: 4,
            status: "UNDER_CONSTRUCTION",
            units: [
              {
                name: "B-01",
                unitType: "APARTMENT",
                status: "AVAILABLE",
                bedrooms: 2,
                bathrooms: 2,
                floorArea: 120,
                priceAmount: 98_000_000,
              },
              {
                name: "B-02",
                unitType: "APARTMENT",
                status: "SOLD",
                bedrooms: 2,
                bathrooms: 2,
                floorArea: 118,
                priceAmount: 96_000_000,
              },
            ],
          },
          { name: "Block C", code: "C", floors: 4, status: "PLANNED", units: [] },
        ],
      },
      {
        name: "Phase 2 — Amenities",
        code: "MDE-P2",
        sequence: 3,
        status: "PLANNED",
        startDate: "2027-01-01",
        targetCompletionDate: "2027-02-28",
        buildings: [
          {
            name: "Clubhouse",
            code: "CH",
            floors: 2,
            status: "PLANNED",
            units: [
              {
                name: "CH-SHOP-01",
                unitType: "SHOP",
                status: "AVAILABLE",
                bathrooms: 1,
                floorArea: 45,
                priceAmount: 32_000_000,
              },
            ],
          },
        ],
      },
    ],
    assets: [
      {
        name: "Standby generator 500kVA",
        category: "MECHANICAL",
        status: "OPERATIONAL",
        serialNumber: "GEN-500-0192",
        valueAmount: 42_000_000,
        acquiredOn: "2025-08-15",
        buildingName: "Site Office",
      },
      {
        name: "Borehole pump",
        category: "PLUMBING",
        status: "OPERATIONAL",
        quantity: 2,
        valueAmount: 8_500_000,
        buildingName: "Block A",
      },
      {
        name: "Passenger lift",
        category: "MECHANICAL",
        status: "INSTALLED",
        quantity: 2,
        valueAmount: 72_000_000,
        buildingName: "Block A",
        unitName: "A-01",
      },
    ],
  },
  {
    slug: "aberdeen-heights",
    phases: [
      {
        name: "Podium and parking",
        code: "ABH-P1",
        sequence: 1,
        status: "IN_PROGRESS",
        startDate: "2024-09-15",
        targetCompletionDate: "2026-03-31",
        buildings: [
          {
            name: "Retail podium",
            code: "POD",
            floors: 2,
            status: "UNDER_CONSTRUCTION",
            units: [
              {
                name: "SHOP-01",
                unitType: "SHOP",
                status: "RESERVED",
                bathrooms: 1,
                floorArea: 60,
                priceAmount: 55_000_000,
              },
              {
                name: "SHOP-02",
                unitType: "SHOP",
                status: "AVAILABLE",
                bathrooms: 1,
                floorArea: 55,
                priceAmount: 48_000_000,
              },
              {
                name: "OFFICE-01",
                unitType: "OFFICE",
                status: "AVAILABLE",
                bathrooms: 2,
                floorArea: 140,
                priceAmount: 120_000_000,
              },
            ],
          },
        ],
      },
      {
        name: "Residential tower",
        code: "ABH-P2",
        sequence: 2,
        status: "PLANNED",
        startDate: "2026-04-01",
        targetCompletionDate: "2026-12-31",
        buildings: [
          {
            name: "Tower 1",
            code: "T1",
            floors: 8,
            status: "PLANNED",
            units: [
              {
                name: "T1-1201",
                unitType: "APARTMENT",
                status: "AVAILABLE",
                bedrooms: 3,
                bathrooms: 3,
                floorArea: 190,
                priceAmount: 210_000_000,
              },
              {
                name: "T1-1202",
                unitType: "APARTMENT",
                status: "AVAILABLE",
                bedrooms: 3,
                bathrooms: 3,
                floorArea: 188,
                priceAmount: 205_000_000,
              },
            ],
          },
        ],
      },
    ],
    assets: [
      {
        name: "Tower crane",
        category: "EQUIPMENT",
        status: "OPERATIONAL",
        valueAmount: 250_000_000,
        acquiredOn: "2024-10-01",
        buildingName: "Retail podium",
      },
      {
        name: "Fire pump set",
        category: "MECHANICAL",
        status: "PROCURED",
        valueAmount: 18_000_000,
        buildingName: "Retail podium",
      },
    ],
  },
  {
    slug: "lekki-logistics-park",
    phases: [
      {
        name: "Site preparation",
        code: "LLP-P1",
        sequence: 1,
        status: "PLANNED",
        startDate: "2026-04-01",
        targetCompletionDate: "2026-11-30",
        buildings: [{ name: "Gatehouse", code: "GH", floors: 1, status: "PLANNED", units: [] }],
      },
    ],
    assets: [
      {
        name: "Earth-moving equipment",
        category: "EQUIPMENT",
        status: "PLANNED",
        quantity: 3,
        valueAmount: 90_000_000,
      },
    ],
  },
  {
    slug: "palm-court-retail",
    phases: [
      {
        name: "Shell and core",
        code: "PCR-P1",
        sequence: 1,
        status: "ON_HOLD",
        startDate: "2025-07-01",
        targetCompletionDate: "2026-11-30",
        buildings: [
          {
            name: "Retail block",
            code: "RB",
            floors: 2,
            status: "ON_HOLD",
            units: [
              {
                name: "RB-01",
                unitType: "SHOP",
                status: "NOT_FOR_SALE",
                bathrooms: 1,
                floorArea: 70,
                priceAmount: 65_000_000,
              },
            ],
          },
        ],
      },
    ],
    assets: [],
  },
];

interface DemoTask {
  name: string;
  status: TaskStatus;
  priority?: TaskPriority;
  progressPercent?: number;
  plannedStart?: string;
  plannedEnd?: string;
  actualStart?: string;
  actualEnd?: string;
  assigneeEmail?: string;
  phaseName?: string;
  /** Names of the tasks this one waits on, within the same project. */
  dependsOn?: string[];
}

interface DemoMilestone {
  name: string;
  status: MilestoneStatus;
  plannedDate: string;
  actualDate?: string;
  weightPercent?: number;
  sequence?: number;
  phaseName?: string;
  tasks: DemoTask[];
}

interface DemoSchedule {
  slug: string;
  milestones: DemoMilestone[];
}

/**
 * Delivery schedules for the demonstration projects. Phase names must match the
 * phases in `STRUCTURES` so a milestone or task can be attached to one by name.
 */
const SCHEDULES: DemoSchedule[] = [
  {
    slug: "marine-drive-estate",
    milestones: [
      {
        name: "Enabling works complete",
        status: "COMPLETE",
        plannedDate: "2025-06-30",
        actualDate: "2025-07-10",
        weightPercent: 10,
        sequence: 1,
        phaseName: "Enabling works",
        tasks: [
          {
            name: "Clear and level the site",
            status: "DONE",
            priority: "HIGH",
            progressPercent: 100,
            plannedStart: "2025-03-01",
            plannedEnd: "2025-05-15",
            actualStart: "2025-03-03",
            actualEnd: "2025-05-20",
            assigneeEmail: "member@example.com",
            phaseName: "Enabling works",
          },
          {
            name: "Perimeter fencing and gate",
            status: "DONE",
            priority: "MEDIUM",
            progressPercent: 100,
            plannedStart: "2025-04-01",
            plannedEnd: "2025-06-30",
            actualEnd: "2025-07-10",
            assigneeEmail: "member@example.com",
            phaseName: "Enabling works",
            dependsOn: ["Clear and level the site"],
          },
        ],
      },
      {
        name: "Block A reaches roof level",
        status: "IN_PROGRESS",
        plannedDate: "2026-03-31",
        weightPercent: 20,
        sequence: 2,
        phaseName: "Phase 1 — Blocks A–C",
        tasks: [
          {
            name: "Block A superstructure",
            status: "IN_PROGRESS",
            priority: "HIGH",
            progressPercent: 60,
            plannedStart: "2025-07-01",
            plannedEnd: "2026-03-31",
            actualStart: "2025-07-14",
            assigneeEmail: "member@example.com",
            phaseName: "Phase 1 — Blocks A–C",
          },
          {
            name: "Block B substructure",
            status: "IN_PROGRESS",
            priority: "MEDIUM",
            progressPercent: 40,
            plannedStart: "2025-09-01",
            plannedEnd: "2026-02-28",
            phaseName: "Phase 1 — Blocks A–C",
          },
        ],
      },
      {
        name: "Blocks A–C available for sale",
        status: "NOT_STARTED",
        plannedDate: "2026-12-31",
        weightPercent: 30,
        sequence: 3,
        phaseName: "Phase 1 — Blocks A–C",
        tasks: [
          {
            name: "Internal fit-out, Block A",
            status: "TODO",
            priority: "MEDIUM",
            plannedStart: "2026-04-01",
            plannedEnd: "2026-11-30",
            phaseName: "Phase 1 — Blocks A–C",
            dependsOn: ["Block A superstructure"],
          },
        ],
      },
    ],
  },
  {
    slug: "aberdeen-heights",
    milestones: [
      {
        name: "Podium shell complete",
        status: "AT_RISK",
        plannedDate: "2026-03-31",
        weightPercent: 25,
        sequence: 1,
        phaseName: "Podium and parking",
        tasks: [
          {
            name: "Podium concrete frame",
            status: "IN_PROGRESS",
            priority: "HIGH",
            progressPercent: 55,
            plannedStart: "2024-09-15",
            plannedEnd: "2026-03-31",
            actualStart: "2024-10-01",
            assigneeEmail: "member@example.com",
            phaseName: "Podium and parking",
          },
          {
            name: "Basement waterproofing",
            status: "BLOCKED",
            priority: "CRITICAL",
            progressPercent: 10,
            plannedStart: "2025-11-01",
            plannedEnd: "2026-01-31",
            phaseName: "Podium and parking",
            dependsOn: ["Podium concrete frame"],
          },
        ],
      },
    ],
  },
];

interface DemoSiteUpdate {
  updateDate: string;
  title: string;
  summary: string;
  weather: WeatherCondition;
  workforceOnSite: number;
  progressPercent?: number;
  sharedWithClient?: boolean;
  authorEmail?: string;
}

interface DemoSiteUpdateSet {
  slug: string;
  updates: DemoSiteUpdate[];
}

/**
 * Progress notes filed from site for the demonstration projects. Updates marked
 * `sharedWithClient` stand in for the notes a buyer would see in the portal.
 */
const SITE_UPDATES: DemoSiteUpdateSet[] = [
  {
    slug: "marine-drive-estate",
    updates: [
      {
        updateDate: "2026-01-12",
        title: "Block A second-floor slab poured",
        summary:
          "Formwork struck on the second-floor slab and 42 cubic metres of concrete poured without incident. Curing under hessian for the next seven days.",
        weather: "CLEAR",
        workforceOnSite: 38,
        progressPercent: 46,
        sharedWithClient: true,
        authorEmail: "member@example.com",
      },
      {
        updateDate: "2026-01-05",
        title: "Block B excavation complete",
        summary:
          "Bulk excavation for Block B reached formation level. Setting out for the pad foundations begins next week, weather permitting.",
        weather: "CLOUDY",
        workforceOnSite: 24,
        progressPercent: 41,
        sharedWithClient: true,
        authorEmail: "member@example.com",
      },
      {
        updateDate: "2025-12-18",
        title: "Rebar delivery delayed",
        summary:
          "The scheduled reinforcement delivery did not arrive; the supplier cites a haulage strike. Steel fixing on Block A is paused until the consignment lands.",
        weather: "RAIN",
        workforceOnSite: 12,
        progressPercent: 38,
        sharedWithClient: false,
        authorEmail: "manager@example.com",
      },
    ],
  },
  {
    slug: "aberdeen-heights",
    updates: [
      {
        updateDate: "2026-01-09",
        title: "Podium frame reaches level 2",
        summary:
          "Columns and soffit for the second podium level completed. Waterproofing to the basement has been held back pending the membrane test results.",
        weather: "HEAVY_RAIN",
        workforceOnSite: 51,
        progressPercent: 58,
        sharedWithClient: true,
        authorEmail: "member@example.com",
      },
      {
        updateDate: "2025-12-20",
        title: "Tower crane back in service",
        summary:
          "Annual inspection passed and the tower crane returned to service. The two-week outage has pushed the podium programme back by roughly nine days.",
        weather: "WIND",
        workforceOnSite: 47,
        progressPercent: 53,
        sharedWithClient: true,
        authorEmail: "manager@example.com",
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Financial checkpoints (Phase 4) and client relations (Phase 5)      */
/* ------------------------------------------------------------------ */

interface DemoBudgetLine {
  category: CostCategory;
  name: string;
  amount: number;
}

interface DemoBudget {
  name: string;
  lines: DemoBudgetLine[];
}

interface DemoCostEntry {
  type: CostEntryType;
  category: CostCategory;
  name: string;
  reference?: string;
  amount: number;
  incurredOn?: string;
}

interface DemoPaymentMilestone {
  name: string;
  sequence: number;
  dueDate?: string;
  amount: number;
}

interface DemoPayment {
  /** The instalment this receipt settles, by name; omitted for a lump sum. */
  milestoneName?: string;
  amount: number;
  receivedOn: string;
  method: PaymentMethod;
  reference?: string;
}

interface DemoVariation {
  reference: string;
  title: string;
  type: VariationType;
  amount: number;
  status: VariationStatus;
  reason?: string;
}

interface DemoFinancials {
  slug: string;
  budget: DemoBudget;
  costEntries: DemoCostEntry[];
  paymentMilestones: DemoPaymentMilestone[];
  payments: DemoPayment[];
  variations: DemoVariation[];
}

/**
 * The commercial record for the demonstration projects. Each budget's lines sum
 * to the project's own `budgetAmount`, so the finance screen, the portfolio
 * roll-up, and the project record all agree.
 */
const FINANCIALS: DemoFinancials[] = [
  {
    slug: "marine-drive-estate",
    budget: {
      name: "Approved development budget",
      lines: [
        { category: "LAND", name: "Land acquisition and fees", amount: 350_000_000 },
        { category: "DESIGN", name: "Design, engineering, and consultants", amount: 120_000_000 },
        { category: "CONSTRUCTION", name: "Main construction works", amount: 1_050_000_000 },
        { category: "PROFESSIONAL_FEES", name: "Project management and legal", amount: 80_000_000 },
        { category: "MARKETING", name: "Sales and marketing", amount: 70_000_000 },
        { category: "CONTINGENCY", name: "Contingency", amount: 180_000_000 },
      ],
    },
    costEntries: [
      {
        type: "ACTUAL",
        category: "LAND",
        name: "Land acquisition — Plot 12, Marine Drive",
        reference: "INV-0042",
        amount: 350_000_000,
        incurredOn: "2025-03-15",
      },
      {
        type: "ACTUAL",
        category: "CONSTRUCTION",
        name: "Enabling works and site clearance",
        reference: "PO-1140",
        amount: 74_500_000,
        incurredOn: "2025-06-30",
      },
      {
        type: "ACTUAL",
        category: "CONSTRUCTION",
        name: "Block A frame to second floor",
        reference: "PO-1204",
        amount: 265_000_000,
        incurredOn: "2026-01-10",
      },
      {
        type: "COMMITTED",
        category: "CONSTRUCTION",
        name: "Block B superstructure contract",
        reference: "PO-1230",
        amount: 420_000_000,
      },
      {
        type: "COMMITTED",
        category: "MATERIALS",
        name: "Rebar and cement supply framework",
        reference: "PO-1188",
        amount: 95_000_000,
      },
    ],
    paymentMilestones: [
      { name: "Reservation deposit", sequence: 1, dueDate: "2025-04-01", amount: 30_000_000 },
      { name: "Foundation complete", sequence: 2, dueDate: "2025-09-01", amount: 90_000_000 },
      { name: "Structure to roof level", sequence: 3, dueDate: "2026-04-01", amount: 120_000_000 },
      { name: "Handover", sequence: 4, dueDate: "2027-02-01", amount: 60_000_000 },
    ],
    payments: [
      {
        milestoneName: "Reservation deposit",
        amount: 30_000_000,
        receivedOn: "2025-04-03",
        method: "BANK_TRANSFER",
        reference: "TRX-99120",
      },
      {
        milestoneName: "Foundation complete",
        amount: 90_000_000,
        receivedOn: "2025-09-05",
        method: "BANK_TRANSFER",
        reference: "TRX-100144",
      },
      {
        amount: 15_000_000,
        receivedOn: "2026-01-15",
        method: "CHEQUE",
        reference: "CHQ-2201",
      },
    ],
    variations: [
      {
        reference: "VO-01",
        title: "Upgrade kitchen specification",
        type: "ADDITION",
        amount: 48_000_000,
        status: "APPROVED",
        reason: "Buyer selected the premium kitchen package.",
      },
      {
        reference: "VO-02",
        title: "Omit boundary wall to the north",
        type: "OMISSION",
        amount: 12_000_000,
        status: "APPROVED",
        reason: "Adjacent plot is already walled.",
      },
      {
        reference: "VO-03",
        title: "Add rooftop solar array",
        type: "ADDITION",
        amount: 75_000_000,
        status: "SUBMITTED",
        reason: "Sustainability target for the estate.",
      },
      {
        reference: "VO-04",
        title: "Add second borehole",
        type: "ADDITION",
        amount: 22_000_000,
        status: "DRAFT",
      },
    ],
  },
  {
    slug: "aberdeen-heights",
    budget: {
      name: "Approved development budget",
      lines: [
        { category: "LAND", name: "Site acquisition and fees", amount: 600_000_000 },
        { category: "DESIGN", name: "Design, engineering, and consultants", amount: 210_000_000 },
        { category: "CONSTRUCTION", name: "Main construction works", amount: 2_000_000_000 },
        { category: "MATERIALS", name: "Curtain wall and finishes", amount: 200_000_000 },
        {
          category: "PROFESSIONAL_FEES",
          name: "Project management and legal",
          amount: 140_000_000,
        },
        { category: "FINANCE", name: "Finance and insurance costs", amount: 100_000_000 },
        { category: "CONTINGENCY", name: "Contingency", amount: 150_000_000 },
      ],
    },
    costEntries: [
      {
        type: "ACTUAL",
        category: "LAND",
        name: "Site acquisition — 5 Aberdeen Road",
        reference: "INV-0031",
        amount: 600_000_000,
        incurredOn: "2024-09-05",
      },
      {
        type: "ACTUAL",
        category: "EQUIPMENT",
        name: "Tower crane mobilisation and inspection",
        reference: "PO-1055",
        amount: 85_000_000,
        incurredOn: "2024-10-01",
      },
      {
        type: "ACTUAL",
        category: "CONSTRUCTION",
        name: "Podium concrete frame to level 2",
        reference: "PO-1180",
        amount: 780_000_000,
        incurredOn: "2026-01-08",
      },
      {
        type: "COMMITTED",
        category: "CONSTRUCTION",
        name: "Podium and tower shell contract",
        reference: "PO-1210",
        amount: 1_400_000_000,
      },
      {
        type: "COMMITTED",
        category: "MATERIALS",
        name: "Curtain wall package",
        reference: "PO-1225",
        amount: 260_000_000,
      },
    ],
    paymentMilestones: [
      { name: "Reservation deposit", sequence: 1, dueDate: "2024-10-01", amount: 50_000_000 },
      { name: "Podium complete", sequence: 2, dueDate: "2026-04-01", amount: 150_000_000 },
      { name: "Tower topping out", sequence: 3, dueDate: "2026-10-01", amount: 200_000_000 },
      { name: "Handover", sequence: 4, dueDate: "2027-01-01", amount: 100_000_000 },
    ],
    payments: [
      {
        milestoneName: "Reservation deposit",
        amount: 50_000_000,
        receivedOn: "2024-10-02",
        method: "BANK_TRANSFER",
        reference: "TRX-88031",
      },
      {
        milestoneName: "Podium complete",
        amount: 75_000_000,
        receivedOn: "2026-02-01",
        method: "BANK_TRANSFER",
        reference: "TRX-101220",
      },
    ],
    variations: [
      {
        reference: "VO-11",
        title: "Retail facade redesign",
        type: "ADDITION",
        amount: 96_000_000,
        status: "APPROVED",
        reason: "Planning authority condition on shopfronts.",
      },
      {
        reference: "VO-12",
        title: "Defer basement car park ventilation",
        type: "OMISSION",
        amount: 34_000_000,
        status: "APPROVED",
        reason: "Phased to the fit-out stage.",
      },
      {
        reference: "VO-13",
        title: "Add estate signage package",
        type: "ADDITION",
        amount: 8_000_000,
        status: "DRAFT",
      },
    ],
  },
];

interface DemoReportTemplate {
  name: string;
  kind: ReportKind;
  description: string;
  sections: string[];
}

const REPORT_TEMPLATES: DemoReportTemplate[] = [
  {
    name: "Weekly progress report",
    kind: "WEEKLY",
    description: "The week's site progress, issues, and next steps for one project.",
    sections: ["Progress this week", "Site activity", "Issues and risks", "Next steps"],
  },
  {
    name: "Monthly portfolio report",
    kind: "MONTHLY",
    description: "A month's progress and commercial position for one project.",
    sections: [
      "Executive summary",
      "Financial position",
      "Milestones",
      "Risks and issues",
      "Client matters",
    ],
  },
];

interface DemoReport {
  title: string;
  kind: ReportKind;
  periodLabel: string;
  status: ReportStatus;
  summary: string;
  highlights: string[];
  progressPercent?: number;
}

interface DemoReportSet {
  slug: string;
  reports: DemoReport[];
}

const REPORTS: DemoReportSet[] = [
  {
    slug: "marine-drive-estate",
    reports: [
      {
        title: "Marine Drive — weekly report, week 2 2026",
        kind: "WEEKLY",
        periodLabel: "Week 2, 2026",
        status: "SHARED",
        summary:
          "Block A reached the second floor and Block B excavation completed. A reinforcement delivery slipped a week but the programme absorbed the delay.",
        highlights: [
          "Block A second-floor slab poured",
          "Block B excavation at formation level",
          "Rebar delivery rescheduled without programme impact",
        ],
        progressPercent: 46,
      },
      {
        title: "Marine Drive — monthly report, January 2026",
        kind: "MONTHLY",
        periodLabel: "January 2026",
        status: "APPROVED",
        summary:
          "The project is 44% complete against a 46% plan. Cost exposure remains within the approved budget after two approved variations.",
        highlights: [
          "Two approved variations net +36m to the contract",
          "Budget held with contingency intact",
        ],
        progressPercent: 44,
      },
    ],
  },
  {
    slug: "aberdeen-heights",
    reports: [
      {
        title: "Aberdeen Heights — weekly report, week 2 2026",
        kind: "WEEKLY",
        periodLabel: "Week 2, 2026",
        status: "SHARED",
        summary:
          "The podium frame reached level 2. Basement waterproofing is held pending membrane test results.",
        highlights: [
          "Podium frame reaches level 2",
          "Waterproofing held for membrane test results",
        ],
        progressPercent: 58,
      },
      {
        title: "Aberdeen Heights — monthly report, January 2026",
        kind: "MONTHLY",
        periodLabel: "January 2026",
        status: "DRAFT",
        summary:
          "Draft for review: the podium programme has slipped nine days after the crane outage. Commercial position to be confirmed.",
        highlights: ["Podium programme slipped nine days", "Curtain wall package committed"],
        progressPercent: 56,
      },
    ],
  },
];

interface DemoDocumentVersion {
  filename: string;
  contentType: string;
  sizeBytes: number;
  notes?: string;
}

interface DemoDocument {
  title: string;
  category: DocumentCategory;
  description: string;
  status: DocumentStatus;
  approvalStatus: DocumentApprovalStatus;
  /** A unit in the same project, by name, that the document is filed against. */
  unitName?: string;
  expiresOn?: string;
  sharedWithClient?: boolean;
  versions: DemoDocumentVersion[];
  /** When set, a decision row is recorded against the newest version. */
  decision?: ApprovalDecision;
}

interface DemoDocumentSet {
  slug: string;
  documents: DemoDocument[];
}

const DOCUMENTS: DemoDocumentSet[] = [
  {
    slug: "marine-drive-estate",
    documents: [
      {
        title: "Building permit — Lagos State",
        category: "PERMIT",
        description: "Planning consent and building permit for the whole estate.",
        status: "ACTIVE",
        approvalStatus: "APPROVED",
        expiresOn: "2027-06-30",
        sharedWithClient: true,
        versions: [
          {
            filename: "building-permit-lagos.pdf",
            contentType: "application/pdf",
            sizeBytes: 486_912,
            notes: "Granted permit as issued.",
          },
        ],
        decision: "APPROVED",
      },
      {
        title: "Block A structural drawings — rev C",
        category: "DRAWING",
        description: "Reinforced-concrete framing drawings for Block A, revision C.",
        status: "ACTIVE",
        approvalStatus: "PENDING",
        versions: [
          {
            filename: "block-a-structural-rev-b.pdf",
            contentType: "application/pdf",
            sizeBytes: 1_248_576,
            notes: "First issue for review.",
          },
          {
            filename: "block-a-structural-rev-c.pdf",
            contentType: "application/pdf",
            sizeBytes: 1_310_720,
            notes: "Revised zone-2 reinforcement.",
          },
        ],
      },
      {
        title: "Sales and purchase agreement — A-01",
        category: "CONTRACT",
        description: "The executed sale agreement for unit A-01.",
        status: "ACTIVE",
        approvalStatus: "APPROVED",
        unitName: "A-01",
        sharedWithClient: true,
        versions: [
          {
            filename: "spa-a-01.docx",
            contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            sizeBytes: 92_160,
            notes: "Countersigned copy.",
          },
        ],
        decision: "APPROVED",
      },
    ],
  },
  {
    slug: "aberdeen-heights",
    documents: [
      {
        title: "Contractor insurance certificate",
        category: "CERTIFICATE",
        description: "Contractor's all-risks insurance for the podium works.",
        status: "ACTIVE",
        approvalStatus: "PENDING",
        expiresOn: "2026-03-31",
        versions: [
          {
            filename: "contractor-insurance.pdf",
            contentType: "application/pdf",
            sizeBytes: 204_800,
          },
        ],
      },
      {
        title: "Podium curtain wall specification",
        category: "DRAWING",
        description: "Performance specification for the podium curtain wall package.",
        status: "DRAFT",
        approvalStatus: "NOT_REQUIRED",
        versions: [],
      },
    ],
  },
];

interface DemoStakeholder {
  name: string;
  email: string;
  phone?: string;
  relationship: StakeholderRelationship;
  /** A unit in the same project, by name, if the relationship is unit-specific. */
  unitName?: string;
  /** Grants portal access by linking the user account with this email. */
  grantAccess?: boolean;
}

interface DemoStakeholderSet {
  slug: string;
  stakeholders: DemoStakeholder[];
}

const STAKEHOLDERS: DemoStakeholderSet[] = [
  {
    slug: "marine-drive-estate",
    stakeholders: [
      {
        name: "Grace Adeyemi",
        email: "client@example.com",
        phone: "+234 803 000 0001",
        relationship: "OFF_PLAN_BUYER",
        unitName: "A-01",
        grantAccess: true,
      },
      {
        name: "Emeka Obi",
        email: "emeka.obi@example.com",
        relationship: "HOMEOWNER",
        unitName: "B-02",
      },
      {
        name: "Fatima Bello",
        email: "fatima.bello@example.com",
        relationship: "INVESTOR",
      },
    ],
  },
  {
    slug: "aberdeen-heights",
    stakeholders: [
      {
        name: "Ngozi Kalu",
        email: "ngozi.kalu@example.com",
        relationship: "CORPORATE_BUYER",
        unitName: "OFFICE-01",
      },
      {
        name: "Aberdeen Contracts Ltd",
        email: "aberdeen.contracts@example.com",
        relationship: "CONTRACTOR",
      },
    ],
  },
];

interface DemoClientIssue {
  stakeholderEmail: string;
  title: string;
  body?: string;
  category: ClientIssueCategory;
  status: ClientIssueStatus;
  response?: string;
}

interface DemoInspection {
  unitName?: string;
  stakeholderEmail?: string;
  inspectionType: InspectionType;
  status: InspectionStatus;
  scheduledFor?: string;
  completedAt?: string;
  inspectorName?: string;
  findings?: string;
  openSnags?: number;
}

interface DemoHandoverItem {
  stakeholderEmail?: string;
  label: string;
  owner?: string;
  status: HandoverStatus;
  sequence: number;
  completedAt?: string;
}

interface DemoSnag {
  unitName?: string;
  stakeholderEmail?: string;
  inspectionType?: InspectionType;
  sequence?: number;
  title: string;
  description?: string;
  location?: string;
  status: SnagStatus;
  raisedByClient?: boolean;
  assignedToEmail?: string;
  resolutionNote?: string;
  resolvedAt?: string;
  confirmedAt?: string;
  reopenedAt?: string;
  reopenNote?: string;
}

interface DemoHandoverAppointment {
  unitName?: string;
  stakeholderEmail?: string;
  status: HandoverAppointmentStatus;
  scheduledFor?: string;
  location?: string;
  notes?: string;
  confirmedAt?: string;
  acceptedAt?: string;
  exceptionNote?: string;
}

interface DemoAccessDevice {
  unitName?: string;
  stakeholderEmail?: string;
  label: string;
  kind: AccessDeviceKind;
  reference?: string;
  issuedAt?: string;
  returnedAt?: string;
  notes?: string;
}

interface DemoWarranty {
  /** Matches a demo defect by this key so a case can point at its cover. */
  key: string;
  unitName?: string;
  stakeholderEmail?: string;
  label: string;
  kind: WarrantyKind;
  startDate?: string;
  endDate?: string;
  notes?: string;
}

interface DemoDefect {
  unitName?: string;
  stakeholderEmail?: string;
  /** The `key` of the warranty cover this case is raised against. */
  warrantyKey?: string;
  reference?: string;
  title: string;
  description?: string;
  location?: string;
  category: DefectCategory;
  severity: DefectSeverity;
  status: DefectStatus;
  raisedByClient?: boolean;
  assignedToEmail?: string;
  responseNote?: string;
  respondedAt?: string;
  resolutionNote?: string;
  resolvedAt?: string;
  confirmedAt?: string;
  reopenedAt?: string;
  reopenNote?: string;
  escalatedAt?: string;
  escalationNote?: string;
  closedAt?: string;
}

interface DemoClientRelations {
  slug: string;
  issues: DemoClientIssue[];
  inspections: DemoInspection[];
  snags: DemoSnag[];
  handover: DemoHandoverItem[];
  handoverAppointments: DemoHandoverAppointment[];
  accessDevices: DemoAccessDevice[];
  warranties: DemoWarranty[];
  defects: DemoDefect[];
}

/* ---- Phase 6: shared estate assets and estate operations ---- */

interface DemoEstateAsset {
  /** Matches a demo service request by this key so it can target this asset. */
  key: string;
  name: string;
  category: EstateAssetCategory;
  status: EstateAssetStatus;
  location?: string;
  quantity?: number;
  /** A unit is only set for a private, household asset — never a shared one. */
  unitName?: string;
  notes?: string;
}

interface DemoServiceRequest {
  estateAssetKey?: string;
  /** A request targets a unit or a shared asset — never both, never neither. */
  unitName?: string;
  stakeholderEmail?: string;
  title: string;
  description?: string;
  category: ServiceRequestCategory;
  priority: ServiceRequestPriority;
  status: ServiceRequestStatus;
  raisedByClient?: boolean;
  assignedToEmail?: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  resolutionNote?: string;
  closedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
}

interface DemoEstateAnnouncement {
  title: string;
  body: string;
  category: EstateAnnouncementCategory;
  status: EstateAnnouncementStatus;
  publishedByEmail?: string;
  publishedAt?: string;
  archivedAt?: string;
}

interface DemoServiceCharge {
  unitName?: string;
  stakeholderEmail?: string;
  periodLabel: string;
  amount?: number;
  currency: string;
  dueDate?: string;
  status: ServiceChargeStatus;
  issuedAt?: string;
  paidAt?: string;
  notes?: string;
}

interface DemoManagementTransferItem {
  label: string;
  status: ManagementTransferItemStatus;
  notes?: string;
  completedAt?: string;
}

interface DemoManagementTransfer {
  type: ManagementTransferType;
  status: ManagementTransferStatus;
  fromPartyName: string;
  toPartyName: string;
  effectiveDate?: string;
  notes?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  items: DemoManagementTransferItem[];
}

interface DemoEstateOperations {
  slug: string;
  assets: DemoEstateAsset[];
  serviceRequests: DemoServiceRequest[];
  announcements: DemoEstateAnnouncement[];
  serviceCharges: DemoServiceCharge[];
  managementTransfers: DemoManagementTransfer[];
}

const ESTATE_OPERATIONS: DemoEstateOperations[] = [
  {
    slug: "marine-drive-estate",
    assets: [
      {
        key: "inner-road",
        name: "Estate inner road",
        category: "ROAD",
        status: "ACTIVE",
        location: "Phase 1, across Blocks A and B",
        notes: "Includes the shared drainage channel along the northern kerb.",
      },
      {
        key: "gatehouse",
        name: "Security gatehouse",
        category: "SECURITY",
        status: "ACTIVE",
        location: "Main entrance, Marine Drive",
        notes: "Manned around the clock by the estate security contractor.",
      },
      {
        key: "borehole",
        name: "Communal borehole and pump",
        category: "UTILITY",
        status: "MAINTENANCE",
        location: "Services compound behind Block B",
        notes: "Pump serviced quarterly; last service is being carried out this week.",
      },
      {
        key: "communal-generator",
        name: "Standby generator",
        category: "UTILITY",
        status: "ACTIVE",
        location: "Services compound behind Block B",
        quantity: 1,
      },
      {
        key: "private-wall",
        name: "A-01 garden boundary wall",
        category: "OTHER",
        status: "ACTIVE",
        unitName: "A-01",
        notes: "Private to the household, not part of the shared register.",
      },
    ],
    serviceRequests: [
      {
        estateAssetKey: "inner-road",
        title: "Pothole beside the Block A junction",
        description: "A pothole has opened up where the inner road meets Block A.",
        category: "COMMON_AREA_REPAIR",
        priority: "HIGH",
        status: "IN_PROGRESS",
        assignedToEmail: "manager@example.com",
        acknowledgedAt: "2026-02-06T09:15:00.000Z",
      },
      {
        unitName: "A-01",
        stakeholderEmail: "client@example.com",
        title: "Front door lock stiff",
        description: "The main door lock is stiff and takes several attempts to turn.",
        category: "OTHER",
        priority: "LOW",
        status: "SUBMITTED",
        raisedByClient: true,
      },
      {
        estateAssetKey: "communal-generator",
        title: "Generator not starting on the weekly test",
        category: "UTILITIES",
        priority: "URGENT",
        status: "CLOSED",
        assignedToEmail: "member@example.com",
        acknowledgedAt: "2026-01-28T08:00:00.000Z",
        resolvedAt: "2026-01-28T15:30:00.000Z",
        resolutionNote: "Battery replaced and the changeover panel re-tested; now starts cleanly.",
        closedAt: "2026-01-29T10:00:00.000Z",
      },
      {
        unitName: "B-02",
        stakeholderEmail: "emeka.obi@example.com",
        title: "Request for a second bin store key",
        category: "WASTE",
        priority: "MEDIUM",
        status: "CANCELLED",
        cancelledAt: "2026-02-01T12:00:00.000Z",
        cancellationReason: "Resolved directly with the household.",
      },
    ],
    announcements: [
      {
        title: "Borehole maintenance this Saturday",
        body: "The communal borehole will be serviced on Saturday between 08:00 and 12:00. Water will be available from the reserve tank during this window.",
        category: "MAINTENANCE",
        status: "PUBLISHED",
        publishedByEmail: "manager@example.com",
        publishedAt: "2026-02-04T17:00:00.000Z",
      },
      {
        title: "Service charge statements for Q1 2026",
        body: "First-quarter service charge statements have been issued. Please settle them by 31 March 2026; speak to the estate office if you have any questions.",
        category: "FEE",
        status: "PUBLISHED",
        publishedByEmail: "owner@example.com",
        publishedAt: "2026-02-01T09:00:00.000Z",
      },
      {
        title: "Residents' association meeting",
        body: "The next residents' association meeting will be held in the gatehouse on the last Friday of the month at 18:00.",
        category: "EVENT",
        status: "DRAFT",
      },
      {
        title: "Road resurfacing completed",
        body: "The inner road resurfacing is complete. Thank you for your patience during the works.",
        category: "GENERAL",
        status: "ARCHIVED",
        publishedByEmail: "manager@example.com",
        publishedAt: "2025-12-10T16:00:00.000Z",
        archivedAt: "2026-01-05T09:00:00.000Z",
      },
    ],
    serviceCharges: [
      {
        unitName: "A-01",
        stakeholderEmail: "client@example.com",
        periodLabel: "2026 Q1",
        amount: 12000,
        currency: "NGN",
        dueDate: "2026-03-31",
        status: "ISSUED",
        issuedAt: "2026-02-01T09:00:00.000Z",
        notes: "Covers estate security, common-area cleaning, and grounds maintenance.",
      },
      {
        unitName: "A-01",
        stakeholderEmail: "client@example.com",
        periodLabel: "2025 Q4",
        amount: 11500,
        currency: "NGN",
        dueDate: "2025-12-31",
        status: "PAID",
        issuedAt: "2025-11-05T09:00:00.000Z",
        paidAt: "2025-12-18T14:20:00.000Z",
      },
      {
        unitName: "B-02",
        stakeholderEmail: "emeka.obi@example.com",
        periodLabel: "2026 Q1",
        amount: 12000,
        currency: "NGN",
        dueDate: "2026-03-31",
        status: "DRAFT",
        notes: "Hold until the ownership transfer on B-02 is confirmed.",
      },
    ],
    managementTransfers: [
      {
        type: "DEVELOPER_TO_ASSOCIATION",
        status: "IN_PROGRESS",
        fromPartyName: "Demo Development Co.",
        toPartyName: "Marine Drive Residents Association",
        effectiveDate: "2026-06-30",
        notes: "Responsibility for the shared assets moves once every step is settled.",
        items: [
          {
            label: "Handover pack delivered to the association",
            status: "COMPLETE",
            completedAt: "2026-02-10T10:00:00.000Z",
          },
          {
            label: "Shared asset register signed over",
            status: "PENDING",
          },
          {
            label: "Service-charge records reconciled",
            status: "IN_PROGRESS",
          },
          {
            label: "Security contract novated",
            status: "NOT_APPLICABLE",
          },
        ],
      },
      {
        type: "DEVELOPER_TO_MANAGER",
        status: "COMPLETED",
        fromPartyName: "Demo Development Co.",
        toPartyName: "Coastline Facilities Management",
        effectiveDate: "2025-09-30",
        completedAt: "2025-09-30T16:00:00.000Z",
        notes: "Retained so the chain of responsibility for the shared assets is preserved.",
        items: [
          {
            label: "Facilities management agreement executed",
            status: "COMPLETE",
            completedAt: "2025-09-20T11:00:00.000Z",
          },
          {
            label: "Asset condition survey completed",
            status: "COMPLETE",
            completedAt: "2025-09-25T14:30:00.000Z",
          },
        ],
      },
    ],
  },
];

const CLIENT_RELATIONS: DemoClientRelations[] = [
  {
    slug: "marine-drive-estate",
    issues: [
      {
        stakeholderEmail: "client@example.com",
        title: "When will Block A reach roof level?",
        body: "I would like to understand the current programme for Block A.",
        category: "QUESTION",
        status: "RESOLVED",
        response:
          "Block A is scheduled to reach roof level by the end of March 2026, weather permitting. We will confirm the date in the weekly report.",
      },
      {
        stakeholderEmail: "emeka.obi@example.com",
        title: "Snag: kitchen window seal",
        body: "The seal around the kitchen window in B-02 looks incomplete.",
        category: "DEFECT",
        status: "IN_PROGRESS",
      },
    ],
    inspections: [
      {
        unitName: "A-01",
        stakeholderEmail: "client@example.com",
        inspectionType: "PRE_HANDOVER",
        status: "COMPLETED_WITH_SNAGS",
        scheduledFor: "2026-01-20",
        completedAt: "2026-01-21T10:30:00.000Z",
        inspectorName: "Chiamaka Eze",
        findings: "Twelve minor snags raised; none structural. Snag list issued to the contractor.",
        openSnags: 12,
      },
      {
        unitName: "B-02",
        inspectionType: "SNAGGING",
        status: "SCHEDULED",
        scheduledFor: "2026-02-10",
        inspectorName: "Chiamaka Eze",
      },
    ],
    snags: [
      {
        unitName: "A-01",
        stakeholderEmail: "client@example.com",
        inspectionType: "PRE_HANDOVER",
        sequence: 1,
        title: "Living room floor tile lippage",
        description: "Two tiles in the living room sit proud of the surrounding floor.",
        location: "Living room",
        status: "RESOLVED",
        assignedToEmail: "manager@example.com",
        resolutionNote: "Both tiles lifted and re-laid; floor level checked with a straight edge.",
        resolvedAt: "2026-02-02T09:00:00.000Z",
      },
      {
        unitName: "A-01",
        stakeholderEmail: "client@example.com",
        inspectionType: "PRE_HANDOVER",
        sequence: 2,
        title: "Bedroom door handle loose",
        description: "The handle on the second bedroom door is loose in its spindle.",
        location: "Second bedroom",
        status: "OPEN",
        assignedToEmail: "manager@example.com",
      },
      {
        unitName: "B-02",
        stakeholderEmail: "emeka.obi@example.com",
        sequence: 1,
        title: "Kitchen window seal",
        description: "The seal around the kitchen window looks incomplete.",
        location: "Kitchen",
        status: "REOPENED",
        raisedByClient: true,
        reopenedAt: "2026-02-05T11:00:00.000Z",
        reopenNote: "The seal still lets water in along the lower edge.",
      },
    ],
    handover: [
      {
        stakeholderEmail: "client@example.com",
        label: "Sale agreement executed",
        owner: "Legal",
        status: "COMPLETE",
        sequence: 1,
        completedAt: "2025-03-10T09:00:00.000Z",
      },
      {
        stakeholderEmail: "client@example.com",
        label: "Balance payment received",
        owner: "Finance",
        status: "IN_PROGRESS",
        sequence: 2,
      },
      {
        stakeholderEmail: "client@example.com",
        label: "Pre-handover inspection closed out",
        owner: "Projects",
        status: "PENDING",
        sequence: 3,
      },
      {
        stakeholderEmail: "client@example.com",
        label: "Keys issued",
        owner: "Projects",
        status: "PENDING",
        sequence: 4,
      },
      {
        stakeholderEmail: "client@example.com",
        label: "Estate service charge briefing",
        owner: "Facilities",
        status: "NOT_APPLICABLE",
        sequence: 5,
      },
    ],
    handoverAppointments: [
      {
        unitName: "A-01",
        stakeholderEmail: "client@example.com",
        status: "SCHEDULED",
        scheduledFor: "2026-03-15",
        location: "Block A sales office",
        notes: "Please bring photo identification and the signed acceptance form.",
      },
      {
        unitName: "B-02",
        stakeholderEmail: "emeka.obi@example.com",
        status: "COMPLETED",
        scheduledFor: "2026-01-28",
        location: "Site office",
        confirmedAt: "2026-01-20T10:00:00.000Z",
        acceptedAt: "2026-01-28T15:00:00.000Z",
      },
    ],
    accessDevices: [
      {
        unitName: "A-01",
        stakeholderEmail: "client@example.com",
        label: "Front door key",
        kind: "KEY",
        reference: "KEY-A01-1",
        notes: "Two sets cut; one retained by the sales office.",
      },
      {
        unitName: "B-02",
        stakeholderEmail: "emeka.obi@example.com",
        label: "Estate gate fob",
        kind: "FOB",
        reference: "FOB-B02-1",
        issuedAt: "2026-01-28T15:05:00.000Z",
      },
    ],
    warranties: [
      {
        key: "a01-defects",
        unitName: "A-01",
        stakeholderEmail: "client@example.com",
        label: "12-month defects liability period",
        kind: "COMPREHENSIVE",
        startDate: "2026-03-15",
        endDate: "2027-03-14",
        notes:
          "Covers all finishes and MEP installations in the unit and its allocated parking bay.",
      },
      {
        key: "b02-structural",
        unitName: "B-02",
        stakeholderEmail: "emeka.obi@example.com",
        label: "10-year structural warranty",
        kind: "STRUCTURAL",
        startDate: "2026-01-28",
        endDate: "2036-01-27",
        notes: "Structural frame and load-bearing elements only.",
      },
    ],
    defects: [
      {
        unitName: "B-02",
        stakeholderEmail: "emeka.obi@example.com",
        warrantyKey: "b02-structural",
        reference: "DC-0007",
        title: "Extractor fan in en-suite not working",
        description: "The extractor fan switches on with the light but does not turn.",
        location: "En-suite bathroom",
        category: "MEP",
        severity: "MEDIUM",
        status: "RESOLVED",
        raisedByClient: true,
        assignedToEmail: "manager@example.com",
        responseNote: "Electrician booked to attend on site; a replacement unit has been ordered.",
        respondedAt: "2026-02-08T09:00:00.000Z",
        resolutionNote: "Extractor fan motor replaced and the run-on timer re-set.",
        resolvedAt: "2026-02-12T14:00:00.000Z",
      },
      {
        unitName: "B-02",
        stakeholderEmail: "emeka.obi@example.com",
        warrantyKey: "b02-structural",
        reference: "DC-0008",
        title: "Water tracking in along the kitchen window",
        description: "Water tracks in along the lower edge of the kitchen window in heavy rain.",
        location: "Kitchen",
        category: "WATERPROOFING",
        severity: "HIGH",
        status: "IN_PROGRESS",
        raisedByClient: true,
        assignedToEmail: "manager@example.com",
        responseNote: "Silicone seal stripped back and the reveal is being re-sealed.",
        respondedAt: "2026-02-10T11:00:00.000Z",
      },
      {
        unitName: "A-01",
        stakeholderEmail: "client@example.com",
        warrantyKey: "a01-defects",
        reference: "DC-0011",
        title: "Front door closer too fast",
        description: "The front door slams; the closer needs adjusting.",
        location: "Entrance",
        category: "DOORS_WINDOWS",
        severity: "LOW",
        status: "REPORTED",
        raisedByClient: true,
      },
    ],
  },
  {
    slug: "aberdeen-heights",
    issues: [
      {
        stakeholderEmail: "ngozi.kalu@example.com",
        title: "Clarify the service charge scope",
        body: "Please confirm what the annual service charge covers for the office floor.",
        category: "QUESTION",
        status: "OPEN",
      },
    ],
    inspections: [
      {
        inspectionType: "STRUCTURAL",
        status: "COMPLETED",
        completedAt: "2025-12-15T14:00:00.000Z",
        inspectorName: "Tunde Bello",
        findings: "Structural frame verified; no remedial works required.",
        openSnags: 0,
      },
    ],
    handover: [
      {
        label: "Sale agreement executed",
        owner: "Legal",
        status: "COMPLETE",
        sequence: 1,
        completedAt: "2024-10-01T09:00:00.000Z",
      },
      { label: "Shell and core handover", owner: "Projects", status: "PENDING", sequence: 2 },
    ],
    snags: [],
    handoverAppointments: [],
    accessDevices: [],
    warranties: [],
    defects: [],
  },
];

interface DemoStageChange {
  from: ClientLifecycleStage | null;
  to: ClientLifecycleStage;
  reason?: string;
  note?: string;
  visibility?: ClientVisibility;
  changedAt?: string;
}

interface DemoClientLifecycle {
  stakeholderEmail: string;
  unitName?: string;
  currentStage: ClientLifecycleStage;
  summary?: string;
  assignedToEmail?: string;
  nextAction?: string;
  nextActionDue?: string;
  history: DemoStageChange[];
}

interface DemoClientAction {
  stakeholderEmail: string;
  type: ClientActionType;
  title: string;
  description?: string;
  dueDate?: string;
  status: ClientActionStatus;
  visibility?: ClientVisibility;
  completedAt?: string;
}

interface DemoClientCommunication {
  stakeholderEmail: string;
  category: ClientCommunicationCategory;
  channel?: ClientCommunicationChannel;
  subject: string;
  body: string;
  status: ClientCommunicationStatus;
  visibility?: ClientVisibility;
  requiresAcknowledgement?: boolean;
  acknowledgedAt?: string;
  originalCommitmentDate?: string;
  revisedCommitmentDate?: string;
  delayReason?: DelayReasonCategory;
  createdOn?: string;
}

interface DemoDocumentRequest {
  stakeholderEmail: string;
  title: string;
  description?: string;
  category?: DocumentCategory;
  status: DocumentRequestStatus;
  dueDate?: string;
  reviewNote?: string;
}

interface DemoClientDecision {
  stakeholderEmail: string;
  title: string;
  description?: string;
  type: ClientDecisionType;
  status: ClientDecisionStatus;
  visibility?: ClientVisibility;
  costImpact?: number;
  scheduleImpactDays?: number;
  expiresOn?: string;
  decisionNote?: string;
  respondedAt?: string;
  acknowledgedAt?: string;
}

interface DemoClientNotification {
  recipientEmail: string;
  type: ClientNotificationType;
  title: string;
  body?: string;
  readAt?: string;
  /** Links the notification to a seeded communication by its subject line. */
  communicationSubject?: string;
  /** Links the notification to a seeded action by its title. */
  actionTitle?: string;
  createdOn?: string;
}

interface DemoClientEngagement {
  slug: string;
  lifecycles: DemoClientLifecycle[];
  actions: DemoClientAction[];
  communications: DemoClientCommunication[];
  documentRequests: DemoDocumentRequest[];
  decisions: DemoClientDecision[];
  notifications: DemoClientNotification[];
}

/**
 * The client-engagement journey: each relationship's lifecycle, the work asked
 * of the client, the messages drafted and shared, the documents requested, and
 * the decisions put to the client. Drafts and internal rows are included on
 * purpose so the seed proves they stay out of the portal.
 */
const CLIENT_ENGAGEMENT: DemoClientEngagement[] = [
  {
    slug: "marine-drive-estate",
    lifecycles: [
      {
        stakeholderEmail: "client@example.com",
        unitName: "A-01",
        currentStage: "IN_PROGRESS",
        summary: "Off-plan buyer of A-01; contract executed and construction under way.",
        assignedToEmail: "manager@example.com",
        nextAction: "Confirm the kitchen finish selection with the client.",
        nextActionDue: "2026-02-28",
        history: [
          {
            from: null,
            to: "LEAD",
            reason: "Enquiry received through the website.",
            changedAt: "2025-01-12",
          },
          {
            from: "LEAD",
            to: "QUALIFIED",
            reason: "Budget and mortgage pre-approval confirmed.",
            changedAt: "2025-01-20",
          },
          {
            from: "QUALIFIED",
            to: "SITE_VISITED",
            note: "Client toured the Block A show unit.",
            visibility: "CLIENT",
            changedAt: "2025-02-02",
          },
          {
            from: "SITE_VISITED",
            to: "PROPOSAL_SENT",
            note: "Offer and price schedule issued for A-01.",
            visibility: "CLIENT",
            changedAt: "2025-02-10",
          },
          {
            from: "PROPOSAL_SENT",
            to: "RESERVED",
            note: "A-01 reserved; reservation deposit received.",
            visibility: "CLIENT",
            changedAt: "2025-02-18",
          },
          {
            from: "RESERVED",
            to: "CONTRACTED",
            reason: "Sale agreement executed.",
            visibility: "CLIENT",
            changedAt: "2025-03-10",
          },
          {
            from: "CONTRACTED",
            to: "IN_PROGRESS",
            reason: "Unit released to construction.",
            visibility: "CLIENT",
            changedAt: "2025-03-25",
          },
        ],
      },
      {
        stakeholderEmail: "emeka.obi@example.com",
        unitName: "B-02",
        currentStage: "DEFECTS_PERIOD",
        summary: "Homeowner in B-02; keys issued and within the defects liability period.",
        assignedToEmail: "manager@example.com",
        history: [
          { from: null, to: "CONTRACTED", changedAt: "2024-06-01" },
          { from: "CONTRACTED", to: "IN_PROGRESS", visibility: "CLIENT", changedAt: "2024-06-15" },
          {
            from: "IN_PROGRESS",
            to: "READY_FOR_HANDOVER",
            visibility: "CLIENT",
            changedAt: "2025-11-20",
          },
          {
            from: "READY_FOR_HANDOVER",
            to: "HANDED_OVER",
            note: "Keys issued and the handover pack signed.",
            visibility: "CLIENT",
            changedAt: "2025-12-05",
          },
          {
            from: "HANDED_OVER",
            to: "DEFECTS_PERIOD",
            reason: "Snagging window open.",
            visibility: "CLIENT",
            changedAt: "2025-12-05",
          },
        ],
      },
      {
        stakeholderEmail: "fatima.bello@example.com",
        currentStage: "PROPOSAL_SENT",
        summary: "Investor considering a portfolio purchase; offer under review.",
        assignedToEmail: "manager@example.com",
        nextAction: "Follow up on the investment proposal.",
        nextActionDue: "2026-01-15",
        history: [
          { from: null, to: "LEAD", changedAt: "2025-11-30" },
          { from: "LEAD", to: "QUALIFIED", changedAt: "2025-12-05" },
          {
            from: "QUALIFIED",
            to: "PROPOSAL_SENT",
            note: "Investment proposal issued.",
            visibility: "CLIENT",
            changedAt: "2025-12-12",
          },
        ],
      },
    ],
    actions: [
      {
        stakeholderEmail: "client@example.com",
        type: "DOCUMENT_UPLOAD",
        title: "Upload proof of address",
        description: "A recent utility bill or bank statement is required to complete KYC.",
        dueDate: "2026-01-10",
        status: "OPEN",
        visibility: "CLIENT",
      },
      {
        stakeholderEmail: "client@example.com",
        type: "DECISION_RESPONSE",
        title: "Choose your kitchen finish",
        description: "Pick one of the two finishes in the specification pack.",
        dueDate: "2026-01-31",
        status: "OPEN",
        visibility: "CLIENT",
      },
      {
        stakeholderEmail: "client@example.com",
        type: "DOCUMENT_ACKNOWLEDGE",
        title: "Acknowledge the revised Block A completion date",
        status: "COMPLETE",
        visibility: "CLIENT",
        completedAt: "2025-11-28T09:15:00.000Z",
      },
      {
        stakeholderEmail: "client@example.com",
        type: "OTHER",
        title: "Chase the solicitor for the countersigned deed",
        status: "IN_PROGRESS",
        visibility: "INTERNAL",
      },
      {
        stakeholderEmail: "emeka.obi@example.com",
        type: "SNAG_CONFIRM",
        title: "Confirm the kitchen window snag is resolved",
        status: "OPEN",
        visibility: "CLIENT",
      },
    ],
    communications: [
      {
        stakeholderEmail: "client@example.com",
        category: "DELAY",
        channel: "PORTAL",
        subject: "Block A completion date revised",
        body:
          "The programme for Block A has moved by six weeks because the window delivery was delayed. " +
          "We are now working to 15 May 2026. The revised date is recorded beside the date we " +
          "originally committed, so the change is clear.",
        status: "SHARED",
        visibility: "CLIENT",
        requiresAcknowledgement: true,
        originalCommitmentDate: "2026-03-31",
        revisedCommitmentDate: "2026-05-15",
        delayReason: "MATERIALS",
        createdOn: "2025-11-25",
      },
      {
        stakeholderEmail: "client@example.com",
        category: "MILESTONE",
        channel: "PORTAL",
        subject: "Block A reaches roof level",
        body:
          "Block A reached roof level this week, on programme. The next update will cover the " +
          "envelope and the first fix of services.",
        status: "SHARED",
        visibility: "CLIENT",
        acknowledgedAt: "2025-10-02T08:00:00.000Z",
        createdOn: "2025-10-01",
      },
      {
        stakeholderEmail: "client@example.com",
        category: "PAYMENT",
        channel: "PORTAL",
        subject: "Instalment three is due",
        body:
          "Your third instalment becomes due on 31 January 2026. Let us know if you would like a " +
          "reminder a week beforehand.",
        status: "APPROVED",
        visibility: "CLIENT",
        createdOn: "2025-12-18",
      },
      {
        stakeholderEmail: "client@example.com",
        category: "GENERAL",
        subject: "Internal: agree a goodwill gesture",
        body:
          "Draft only. Discuss internally whether a service charge credit is warranted for the " +
          "delay before anything is sent to the client.",
        status: "DRAFT",
        visibility: "INTERNAL",
        createdOn: "2025-12-16",
      },
      {
        stakeholderEmail: "emeka.obi@example.com",
        category: "HANDOVER",
        channel: "PORTAL",
        subject: "Your keys are ready",
        body:
          "Handover for B-02 is complete and your keys have been issued. Please report any snags " +
          "through the portal within the defects period.",
        status: "SHARED",
        visibility: "CLIENT",
        acknowledgedAt: "2025-12-06T10:00:00.000Z",
        createdOn: "2025-12-05",
      },
    ],
    documentRequests: [
      {
        stakeholderEmail: "client@example.com",
        title: "Signed sale agreement",
        description: "Countersigned copy of the executed sale agreement.",
        category: "CONTRACT",
        status: "ACCEPTED",
        dueDate: "2025-03-05",
        reviewNote: "Received and filed.",
      },
      {
        stakeholderEmail: "client@example.com",
        title: "Proof of address",
        description: "A utility bill or bank statement dated within the last three months.",
        category: "OTHER",
        status: "REQUESTED",
        dueDate: "2026-01-10",
      },
    ],
    decisions: [
      {
        stakeholderEmail: "client@example.com",
        title: "Choose your kitchen finish",
        description:
          "Select the finish for the kitchen units. Both options are included in the contract price.",
        type: "FINISH_SELECTION",
        status: "AWAITING_RESPONSE",
        visibility: "CLIENT",
        expiresOn: "2026-01-31",
      },
      {
        stakeholderEmail: "client@example.com",
        title: "Optional roof terrace upgrade",
        description: "Add a finished roof terrace with tiling and lighting.",
        type: "UPGRADE",
        status: "AWAITING_RESPONSE",
        visibility: "CLIENT",
        costImpact: 2_500_000,
        scheduleImpactDays: 14,
        expiresOn: "2026-02-15",
      },
      {
        stakeholderEmail: "client@example.com",
        title: "Confirm the main gate colour",
        description: "The estate committee has asked buyers to confirm the gate colour.",
        type: "SPECIFICATION",
        status: "APPROVED",
        visibility: "CLIENT",
        decisionNote: "Confirmed the charcoal grey option.",
        respondedAt: "2025-09-20T11:00:00.000Z",
        acknowledgedAt: "2025-09-21T09:30:00.000Z",
      },
      {
        stakeholderEmail: "client@example.com",
        title: "Internal: offer a service charge credit",
        description: "Draft only. Not yet offered to the client.",
        type: "DEVELOPER_NOTICE",
        status: "DRAFT",
        visibility: "CLIENT",
      },
    ],
    notifications: [
      {
        recipientEmail: "client@example.com",
        type: "COMMUNICATION_SHARED",
        title: "Block A completion date revised",
        body: "A delay notice has been shared with you. Please acknowledge it.",
        communicationSubject: "Block A completion date revised",
        createdOn: "2025-11-25",
      },
      {
        recipientEmail: "client@example.com",
        type: "DECISION_REQUESTED",
        title: "A decision needs your response",
        body: "Choose your kitchen finish.",
        createdOn: "2025-12-01",
      },
      {
        recipientEmail: "client@example.com",
        type: "DOCUMENT_REQUESTED",
        title: "Proof of address requested",
        body: "Please upload a proof of address.",
        createdOn: "2025-12-10",
        readAt: "2025-12-11T09:00:00.000Z",
      },
      {
        recipientEmail: "client@example.com",
        type: "STAGE_CHANGED",
        title: "Your unit is in progress",
        body: "Your relationship moved to In progress.",
        createdOn: "2025-03-25",
        readAt: "2025-03-26T09:00:00.000Z",
      },
    ],
  },
  {
    slug: "aberdeen-heights",
    lifecycles: [
      {
        stakeholderEmail: "ngozi.kalu@example.com",
        unitName: "OFFICE-01",
        currentStage: "CONTRACTED",
        summary: "Corporate buyer of OFFICE-01; agreement executed.",
        assignedToEmail: "manager@example.com",
        history: [
          { from: null, to: "LEAD", changedAt: "2025-08-01" },
          { from: "LEAD", to: "QUALIFIED", changedAt: "2025-08-08" },
          {
            from: "QUALIFIED",
            to: "PROPOSAL_SENT",
            visibility: "CLIENT",
            changedAt: "2025-08-20",
          },
          { from: "PROPOSAL_SENT", to: "RESERVED", visibility: "CLIENT", changedAt: "2025-09-02" },
          {
            from: "RESERVED",
            to: "CONTRACTED",
            note: "Sale agreement executed.",
            visibility: "CLIENT",
            changedAt: "2025-10-01",
          },
        ],
      },
    ],
    actions: [
      {
        stakeholderEmail: "ngozi.kalu@example.com",
        type: "DOCUMENT_UPLOAD",
        title: "Provide the company search report",
        description: "A recent company search is required for the title record.",
        status: "OPEN",
        visibility: "CLIENT",
      },
    ],
    communications: [
      {
        stakeholderEmail: "ngozi.kalu@example.com",
        category: "PROGRESS",
        channel: "PORTAL",
        subject: "Aberdeen Heights fit-out window open",
        body:
          "The base build is complete and the fit-out window is now open. We will confirm the " +
          "sequence with your project manager.",
        status: "SHARED",
        visibility: "CLIENT",
        acknowledgedAt: "2025-12-02T12:00:00.000Z",
        createdOn: "2025-12-01",
      },
    ],
    documentRequests: [],
    decisions: [],
    notifications: [],
  },
];

interface DemoEnquiry {
  /** A stable handle so a site visit, reservation, or allocation can link to it. */
  key: string;
  /** Links the enquiry to a recorded stakeholder, when one already exists. */
  stakeholderEmail?: string;
  source: EnquirySource;
  referralName?: string;
  clientType: EnquiryClientType;
  intendedUse: EnquiryIntendedUse;
  profile: EnquiryProfile;
  contactName: string;
  contactEmail?: string;
  contactPhone?: string;
  preferredLocation?: string;
  preferredProperty?: string;
  budgetMinAmount?: number;
  budgetMaxAmount?: number;
  paymentPreference?: string;
  approvedMaterials?: string;
  assignedToEmail?: string;
  followUpOwnerEmail?: string;
  followUpDate?: string;
  nextAction?: string;
  notes?: string;
  status: EnquiryStatus;
}

interface DemoSiteVisit {
  enquiryKey?: string;
  stakeholderEmail?: string;
  unitName?: string;
  plotReference?: string;
  type: SiteVisitType;
  status: SiteVisitStatus;
  requestedDate?: string;
  confirmedDate?: string;
  attendees?: string;
  assignedToEmail?: string;
  meetingLink?: string;
  clientQuestions?: string;
  followUpAction?: string;
  outcome?: string;
  nextStage?: ClientLifecycleStage;
  notes?: string;
}

interface DemoReservation {
  key: string;
  enquiryKey?: string;
  stakeholderEmail: string;
  unitName?: string;
  reservationDate?: string;
  expiresAt?: string;
  reservationAmount?: number;
  approvedPrice?: number;
  paymentPlan?: string;
  finishSpecification?: string;
  status: ReservationStatus;
  clientVisible?: boolean;
  cancellationReason?: string;
  refundStatus?: RefundStatus;
  overrideNote?: string;
}

interface DemoAllocation {
  enquiryKey?: string;
  stakeholderEmail: string;
  unitName?: string;
  reservationKey?: string;
  allocatedOn?: string;
  status: AllocationStatus;
  clientVisible?: boolean;
  notes?: string;
}

interface DemoTransactionDocument {
  stakeholderEmail?: string;
  reservationKey?: string;
  type: TransactionDocumentType;
  title: string;
  status: TransactionDocumentStatus;
  clientVisible?: boolean;
  group?: TransactionDocumentGroup;
  dueDate?: string;
  requestedAt?: string;
  acknowledgedAt?: string;
  rejectedReason?: string;
  waivedReason?: string;
  notes?: string;
}

interface DemoTransactions {
  slug: string;
  enquiries: DemoEnquiry[];
  siteVisits: DemoSiteVisit[];
  reservations: DemoReservation[];
  allocations: DemoAllocation[];
  documents: DemoTransactionDocument[];
}

/**
 * The Phase-2 journey: a fresh prospect worked from first contact to a
 * reservation and an allocation. It covers a walk-in buyer who completes a
 * physical visit and is reserved and allocated a unit, and a diaspora
 * prospect whose remote video walkthrough is the same record with a different
 * type. Internal rows (a draft reservation, an unshared checklist item) are
 * seeded too, so the portal's "shared only" rule is visible in the demo.
 */
const TRANSACTIONS: DemoTransactions[] = [
  {
    slug: "marine-drive-estate",
    enquiries: [
      {
        key: "grace",
        stakeholderEmail: "client@example.com",
        source: "WALK_IN",
        clientType: "INDIVIDUAL",
        intendedUse: "HOME",
        profile: "LOCAL",
        contactName: "Grace Adeyemi",
        contactEmail: "client@example.com",
        contactPhone: "+234 803 000 0001",
        preferredLocation: "Lagos",
        preferredProperty: "3-bedroom apartment",
        budgetMinAmount: 120_000_000,
        budgetMaxAmount: 160_000_000,
        paymentPreference: "Off-plan, staged payments",
        assignedToEmail: "manager@example.com",
        followUpOwnerEmail: "manager@example.com",
        followUpDate: "2025-06-02",
        nextAction: "Issue the off-plan sale agreement for signing.",
        status: "CONVERTED",
      },
      {
        key: "chinedu",
        source: "REFERRAL",
        referralName: "Pastor Adekunle",
        clientType: "INDIVIDUAL",
        intendedUse: "HOME",
        profile: "DIASPORA",
        contactName: "Chinedu Okafor",
        contactEmail: "chinedu.okafor@example.com",
        contactPhone: "+44 7700 900123",
        preferredLocation: "Lagos",
        preferredProperty: "3-bedroom duplex",
        budgetMinAmount: 200_000_000,
        budgetMaxAmount: 280_000_000,
        paymentPreference: "Off-plan, 12-month plan",
        assignedToEmail: "manager@example.com",
        followUpOwnerEmail: "manager@example.com",
        followUpDate: "2026-12-28",
        nextAction: "Share the recorded video walkthrough and the off-plan site pack.",
        notes: "Diaspora buyer relocating to Lagos in 2027.",
        status: "QUALIFYING",
      },
      {
        key: "schools",
        source: "EVENT",
        clientType: "INSTITUTIONAL",
        intendedUse: "CORPORATE",
        profile: "INSTITUTIONAL",
        contactName: "Bright Future Schools",
        contactEmail: "estates@brightfuture.example.com",
        preferredProperty: "Retail unit at the Clubhouse",
        budgetMinAmount: 25_000_000,
        budgetMaxAmount: 40_000_000,
        assignedToEmail: "admin@example.com",
        followUpOwnerEmail: "admin@example.com",
        followUpDate: "2027-01-15",
        nextAction: "Follow up after the education expo.",
        status: "NEW",
      },
    ],
    siteVisits: [
      {
        enquiryKey: "grace",
        stakeholderEmail: "client@example.com",
        unitName: "A-01",
        type: "PHYSICAL",
        status: "COMPLETED",
        requestedDate: "2025-05-10",
        confirmedDate: "2025-05-17",
        attendees: "Grace Adeyemi; Chiamaka Eze",
        assignedToEmail: "manager@example.com",
        outcome: "Client confirmed A-01 and asked for the off-plan sale agreement.",
        nextStage: "RESERVED",
        notes: "Site tour of the Block A show unit.",
      },
      {
        enquiryKey: "chinedu",
        type: "VIRTUAL",
        status: "SCHEDULED",
        requestedDate: "2026-12-18",
        confirmedDate: "2026-12-22",
        attendees: "Chinedu Okafor; agent in London",
        assignedToEmail: "manager@example.com",
        meetingLink: "https://meet.example.com/mde-video-tour-chinedu",
        clientQuestions: "Can the duplex be delivered with a fitted kitchen?",
        followUpAction: "Send the recorded walkthrough and the off-plan pack.",
        notes: "Remote walkthrough for a diaspora buyer; the same record as a physical visit.",
      },
    ],
    reservations: [
      {
        key: "grace-reservation",
        enquiryKey: "grace",
        stakeholderEmail: "client@example.com",
        unitName: "A-01",
        reservationDate: "2025-06-01",
        expiresAt: "2026-12-31",
        reservationAmount: 5_000_000,
        approvedPrice: 145_000_000,
        paymentPlan: "Off-plan: 30% on reservation, balance over 18 months",
        finishSpecification: "Porcelain floors, fitted kitchen, imported sanitaryware",
        status: "ACTIVE",
        clientVisible: true,
      },
      {
        key: "fatima-draft",
        stakeholderEmail: "fatima.bello@example.com",
        unitName: "B-01",
        reservationDate: "2026-12-10",
        expiresAt: "2027-01-10",
        reservationAmount: 2_000_000,
        approvedPrice: 98_000_000,
        status: "DRAFT",
        clientVisible: false,
      },
    ],
    allocations: [
      {
        enquiryKey: "grace",
        stakeholderEmail: "client@example.com",
        unitName: "A-01",
        reservationKey: "grace-reservation",
        allocatedOn: "2026-03-01",
        status: "ISSUED",
        clientVisible: true,
        notes: "Allocation issued after the off-plan sale agreement was executed.",
      },
      {
        stakeholderEmail: "fatima.bello@example.com",
        unitName: "B-01",
        status: "DRAFT",
        clientVisible: false,
      },
    ],
    documents: [
      {
        stakeholderEmail: "client@example.com",
        reservationKey: "grace-reservation",
        type: "OFF_PLAN_AGREEMENT",
        title: "Off-plan sale agreement",
        status: "APPROVED",
        clientVisible: true,
        group: "AGREEMENT",
        dueDate: "2026-02-15",
        requestedAt: "2026-01-20",
        acknowledgedAt: "2026-02-12",
      },
      {
        stakeholderEmail: "client@example.com",
        reservationKey: "grace-reservation",
        type: "RESERVATION_RECEIPT",
        title: "Reservation deposit receipt",
        status: "APPROVED",
        clientVisible: true,
        group: "PRE_SALE",
      },
      {
        stakeholderEmail: "client@example.com",
        reservationKey: "grace-reservation",
        type: "PAYMENT_SCHEDULE",
        title: "Off-plan payment schedule",
        status: "REQUESTED",
        clientVisible: true,
        group: "PAYMENT",
        dueDate: "2027-01-31",
      },
      {
        stakeholderEmail: "client@example.com",
        type: "IDENTITY",
        title: "Identity verification (passport)",
        status: "OUTSTANDING",
        clientVisible: true,
        group: "IDENTITY",
        dueDate: "2026-01-10",
      },
      {
        stakeholderEmail: "client@example.com",
        type: "TITLE",
        title: "Certificate of occupancy",
        status: "UNDER_REVIEW",
        clientVisible: false,
        group: "TITLE",
        notes: "Held back for internal legal review before it is shared.",
      },
    ],
  },
];

/** Replace a project's budget, cost entries, payment plan, and variations. */
async function seedFinancials(
  projectId: string,
  demo: DemoFinancials,
  actorUserId: string | null,
): Promise<{
  budgetLines: number;
  costEntries: number;
  paymentMilestones: number;
  payments: number;
  variations: number;
}> {
  await prisma.budget.deleteMany({ where: { projectId } });
  await prisma.costEntry.deleteMany({ where: { projectId } });
  await prisma.payment.deleteMany({ where: { projectId } });
  await prisma.paymentMilestone.deleteMany({ where: { projectId } });
  await prisma.variation.deleteMany({ where: { projectId } });

  await prisma.budget.create({
    data: {
      projectId,
      name: demo.budget.name,
      status: "APPROVED",
      currency: "NGN",
      approvedByUserId: actorUserId,
      approvedAt: new Date(),
      lines: {
        create: demo.budget.lines.map((line) => ({
          category: line.category,
          name: line.name,
          amount: line.amount,
        })),
      },
    },
  });

  for (const entry of demo.costEntries) {
    await prisma.costEntry.create({
      data: {
        projectId,
        type: entry.type,
        category: entry.category,
        name: entry.name,
        reference: entry.reference ?? null,
        amount: entry.amount,
        incurredOn: entry.incurredOn ? new Date(entry.incurredOn) : null,
        createdByUserId: actorUserId,
      },
    });
  }

  const milestoneIdByName = new Map<string, string>();
  for (const milestone of demo.paymentMilestones) {
    const record = await prisma.paymentMilestone.create({
      data: {
        projectId,
        name: milestone.name,
        sequence: milestone.sequence,
        dueDate: milestone.dueDate ? new Date(milestone.dueDate) : null,
        amount: milestone.amount,
      },
    });
    milestoneIdByName.set(milestone.name, record.id);
  }

  for (const payment of demo.payments) {
    await prisma.payment.create({
      data: {
        projectId,
        paymentMilestoneId: payment.milestoneName
          ? (milestoneIdByName.get(payment.milestoneName) ?? null)
          : null,
        amount: payment.amount,
        receivedOn: new Date(payment.receivedOn),
        method: payment.method,
        reference: payment.reference ?? null,
        recordedByUserId: actorUserId,
      },
    });
  }

  for (const variation of demo.variations) {
    const decided = variation.status === "APPROVED" || variation.status === "REJECTED";
    await prisma.variation.create({
      data: {
        projectId,
        reference: variation.reference,
        title: variation.title,
        type: variation.type,
        amount: variation.amount,
        status: variation.status,
        reason: variation.reason ?? null,
        createdByUserId: actorUserId,
        submittedAt: variation.status === "DRAFT" ? null : new Date(),
        decidedAt: decided ? new Date() : null,
        decidedByUserId: decided ? actorUserId : null,
      },
    });
  }

  return {
    budgetLines: demo.budget.lines.length,
    costEntries: demo.costEntries.length,
    paymentMilestones: demo.paymentMilestones.length,
    payments: demo.payments.length,
    variations: demo.variations.length,
  };
}

/** Replace the organisation's reusable report templates, keyed by kind. */
async function seedReportTemplates(
  organisationId: string,
  actorUserId: string | null,
): Promise<Map<ReportKind, string>> {
  await prisma.reportTemplate.deleteMany({ where: { organisationId } });

  const idByKind = new Map<ReportKind, string>();
  for (const template of REPORT_TEMPLATES) {
    const record = await prisma.reportTemplate.create({
      data: {
        organisationId,
        name: template.name,
        kind: template.kind,
        description: template.description,
        sections: template.sections,
        createdByUserId: actorUserId,
      },
    });
    idByKind.set(template.kind, record.id);
  }

  return idByKind;
}

/** Replace a project's generated reports; a shared report is issued to the client. */
async function seedReports(
  projectId: string,
  demo: DemoReportSet,
  templateIdByKind: Map<ReportKind, string>,
  preparedByUserId: string | null,
  approvedByUserId: string | null,
): Promise<number> {
  await prisma.report.deleteMany({ where: { projectId } });

  for (const report of demo.reports) {
    const approved = report.status === "APPROVED" || report.status === "SHARED";
    const shared = report.status === "SHARED";

    await prisma.report.create({
      data: {
        projectId,
        templateId: templateIdByKind.get(report.kind) ?? null,
        title: report.title,
        kind: report.kind,
        periodLabel: report.periodLabel,
        status: report.status,
        summary: report.summary,
        highlights: report.highlights,
        progressPercent: report.progressPercent ?? null,
        preparedByUserId,
        createdByUserId: preparedByUserId,
        approvedByUserId: approved ? approvedByUserId : null,
        approvedAt: approved ? new Date() : null,
        sharedWithClient: shared,
        sharedAt: shared ? new Date() : null,
      },
    });
  }

  return demo.reports.length;
}

/** A plausible private bucket key, mirroring the API's own key layout. */
function demoObjectKey(
  organisationId: string,
  documentId: string,
  version: number,
  filename: string,
): string {
  const safeName = filename
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
  return `org/${organisationId}/documents/${documentId}-v${version}-${safeName || "file"}`;
}

/**
 * Replace a project's document register. Each document is created with its
 * versions, and, where the demonstration records an approval, a decision is
 * written against the newest version. The rows describe files; the seed does not
 * upload bytes, so a seeded download issues a signed link to an object that does
 * not exist until one is uploaded for real.
 */
async function seedDocuments(
  organisationId: string,
  projectId: string,
  demo: DemoDocumentSet,
  unitIdByName: Map<string, string>,
  uploadedByUserId: string | null,
  decidedByUserId: string | null,
): Promise<{ documents: number; versions: number; approvals: number }> {
  await prisma.document.deleteMany({ where: { projectId } });

  let versionCount = 0;
  let approvalCount = 0;

  for (const document of demo.documents) {
    const shared = document.sharedWithClient ?? false;

    const record = await prisma.document.create({
      data: {
        organisationId,
        projectId,
        unitId: document.unitName ? (unitIdByName.get(document.unitName) ?? null) : null,
        title: document.title,
        category: document.category,
        description: document.description,
        status: document.status,
        approvalStatus: document.approvalStatus,
        expiresOn: document.expiresOn ? new Date(document.expiresOn) : null,
        sharedWithClient: shared,
        sharedAt: shared ? new Date() : null,
        uploadedByUserId,
        createdByUserId: uploadedByUserId,
      },
    });

    let latestVersionId: string | null = null;
    let versionNumber = 0;
    for (const version of document.versions) {
      versionNumber += 1;
      const versionRecord = await prisma.documentVersion.create({
        data: {
          documentId: record.id,
          version: versionNumber,
          objectKey: demoObjectKey(organisationId, record.id, versionNumber, version.filename),
          filename: version.filename,
          contentType: version.contentType,
          sizeBytes: version.sizeBytes,
          notes: version.notes ?? null,
          uploadedByUserId,
        },
      });
      latestVersionId = versionRecord.id;
      versionCount += 1;
    }

    if (document.decision && latestVersionId) {
      await prisma.approval.create({
        data: {
          documentId: record.id,
          documentVersionId: latestVersionId,
          decision: document.decision,
          note: document.decision === "APPROVED" ? "Approved for issue." : "Returned for revision.",
          decidedByUserId,
        },
      });
      approvalCount += 1;
    }
  }

  return { documents: demo.documents.length, versions: versionCount, approvals: approvalCount };
}

/** Replace a project's stakeholders, returning their ids keyed by email. */
async function seedStakeholders(
  organisationId: string,
  projectId: string,
  demo: DemoStakeholderSet,
  userIdByEmail: Map<string, string>,
  unitIdByName: Map<string, string>,
  actorUserId: string | null,
): Promise<Map<string, string>> {
  await prisma.stakeholder.deleteMany({ where: { projectId } });

  const idByEmail = new Map<string, string>();
  for (const stakeholder of demo.stakeholders) {
    const userId = stakeholder.grantAccess ? (userIdByEmail.get(stakeholder.email) ?? null) : null;

    const record = await prisma.stakeholder.create({
      data: {
        organisationId,
        projectId,
        name: stakeholder.name,
        email: stakeholder.email,
        phone: stakeholder.phone ?? null,
        relationship: stakeholder.relationship,
        unitId: stakeholder.unitName ? (unitIdByName.get(stakeholder.unitName) ?? null) : null,
        userId,
        accessGrantedAt: userId ? new Date() : null,
        createdByUserId: actorUserId,
      },
    });

    idByEmail.set(stakeholder.email, record.id);
  }

  return idByEmail;
}

/**
 * Replace a project's client issues, inspections, snags, handover checklist,
 * handover appointments, access devices, warranty cover, and defect cases. The
 * Phase 4/5 records are seeded with their full two-sided history — a resolved
 * snag awaiting confirmation, an open snag, a client-raised one that was
 * reopened, a scheduled handover appointment, a key recorded but not yet
 * issued, and after-sales defect cases spanning reported, in-progress, and
 * resolved states — so the portal and the staff screen show the construction,
 * handover, and after-sales journey rather than an empty list.
 */
async function seedClientRelations(
  projectId: string,
  demo: DemoClientRelations,
  stakeholderIdByEmail: Map<string, string>,
  unitIdByName: Map<string, string>,
  respondedByUserId: string | null,
  userIdByEmail: Map<string, string>,
): Promise<{
  issues: number;
  inspections: number;
  snags: number;
  handover: number;
  handoverAppointments: number;
  accessDevices: number;
  warranties: number;
  defects: number;
}> {
  await prisma.snag.deleteMany({ where: { projectId } });
  await prisma.handoverAppointment.deleteMany({ where: { projectId } });
  await prisma.accessDeviceRecord.deleteMany({ where: { projectId } });
  await prisma.defectCase.deleteMany({ where: { projectId } });
  await prisma.warrantyPeriod.deleteMany({ where: { projectId } });
  await prisma.clientIssue.deleteMany({ where: { projectId } });
  await prisma.inspection.deleteMany({ where: { projectId } });
  await prisma.handoverItem.deleteMany({ where: { projectId } });

  for (const issue of demo.issues) {
    const responded = issue.status === "RESOLVED" || issue.status === "CLOSED";
    await prisma.clientIssue.create({
      data: {
        projectId,
        stakeholderId: stakeholderIdByEmail.get(issue.stakeholderEmail) ?? "",
        title: issue.title,
        body: issue.body ?? null,
        category: issue.category,
        status: issue.status,
        response: issue.response ?? null,
        respondedByUserId: responded ? respondedByUserId : null,
        respondedAt: responded ? new Date() : null,
      },
    });
  }

  // A snag may point back at the inspection that raised it, so remember which
  // inspection was created for each type.
  const inspectionIdByType = new Map<string, string>();

  for (const inspection of demo.inspections) {
    const record = await prisma.inspection.create({
      data: {
        projectId,
        unitId: inspection.unitName ? (unitIdByName.get(inspection.unitName) ?? null) : null,
        stakeholderId: inspection.stakeholderEmail
          ? (stakeholderIdByEmail.get(inspection.stakeholderEmail) ?? null)
          : null,
        inspectionType: inspection.inspectionType,
        status: inspection.status,
        scheduledFor: inspection.scheduledFor ? new Date(inspection.scheduledFor) : null,
        completedAt: inspection.completedAt ? new Date(inspection.completedAt) : null,
        inspectorUserId: inspection.inspectorName ? respondedByUserId : null,
        inspectorName: inspection.inspectorName ?? null,
        findings: inspection.findings ?? null,
        openSnags: inspection.openSnags ?? 0,
      },
    });

    if (!inspectionIdByType.has(inspection.inspectionType)) {
      inspectionIdByType.set(inspection.inspectionType, record.id);
    }
  }

  for (const snag of demo.snags) {
    await prisma.snag.create({
      data: {
        projectId,
        inspectionId: snag.inspectionType
          ? (inspectionIdByType.get(snag.inspectionType) ?? null)
          : null,
        unitId: snag.unitName ? (unitIdByName.get(snag.unitName) ?? null) : null,
        stakeholderId: snag.stakeholderEmail
          ? (stakeholderIdByEmail.get(snag.stakeholderEmail) ?? null)
          : null,
        sequence: snag.sequence ?? 1,
        title: snag.title,
        description: snag.description ?? null,
        location: snag.location ?? null,
        status: snag.status,
        raisedByClient: snag.raisedByClient ?? false,
        assignedToUserId: snag.assignedToEmail
          ? (userIdByEmail.get(snag.assignedToEmail) ?? null)
          : null,
        resolvedByUserId: snag.resolvedAt ? respondedByUserId : null,
        resolutionNote: snag.resolutionNote ?? null,
        resolvedAt: snag.resolvedAt ? new Date(snag.resolvedAt) : null,
        confirmedAt: snag.confirmedAt ? new Date(snag.confirmedAt) : null,
        reopenedAt: snag.reopenedAt ? new Date(snag.reopenedAt) : null,
        reopenNote: snag.reopenNote ?? null,
        createdByUserId: respondedByUserId,
      },
    });
  }

  for (const item of demo.handover) {
    await prisma.handoverItem.create({
      data: {
        projectId,
        stakeholderId: item.stakeholderEmail
          ? (stakeholderIdByEmail.get(item.stakeholderEmail) ?? null)
          : null,
        label: item.label,
        owner: item.owner ?? null,
        status: item.status,
        sequence: item.sequence,
        completedAt: item.completedAt ? new Date(item.completedAt) : null,
      },
    });
  }

  for (const appointment of demo.handoverAppointments) {
    await prisma.handoverAppointment.create({
      data: {
        projectId,
        unitId: appointment.unitName ? (unitIdByName.get(appointment.unitName) ?? null) : null,
        stakeholderId: appointment.stakeholderEmail
          ? (stakeholderIdByEmail.get(appointment.stakeholderEmail) ?? null)
          : null,
        status: appointment.status,
        scheduledFor: appointment.scheduledFor ? new Date(appointment.scheduledFor) : null,
        location: appointment.location ?? null,
        notes: appointment.notes ?? null,
        confirmedAt: appointment.confirmedAt ? new Date(appointment.confirmedAt) : null,
        acceptedAt: appointment.acceptedAt ? new Date(appointment.acceptedAt) : null,
        exceptionNote: appointment.exceptionNote ?? null,
        createdByUserId: respondedByUserId,
      },
    });
  }

  for (const device of demo.accessDevices) {
    await prisma.accessDeviceRecord.create({
      data: {
        projectId,
        unitId: device.unitName ? (unitIdByName.get(device.unitName) ?? null) : null,
        stakeholderId: device.stakeholderEmail
          ? (stakeholderIdByEmail.get(device.stakeholderEmail) ?? null)
          : null,
        label: device.label,
        kind: device.kind,
        reference: device.reference ?? null,
        issuedAt: device.issuedAt ? new Date(device.issuedAt) : null,
        issuedByUserId: device.issuedAt ? respondedByUserId : null,
        returnedAt: device.returnedAt ? new Date(device.returnedAt) : null,
        notes: device.notes ?? null,
        createdByUserId: respondedByUserId,
      },
    });
  }

  // A defect case can point at the warranty cover it sits under, so remember
  // which warranty was created for each demo key.
  const warrantyIdByKey = new Map<string, string>();

  for (const warranty of demo.warranties) {
    const record = await prisma.warrantyPeriod.create({
      data: {
        projectId,
        unitId: warranty.unitName ? (unitIdByName.get(warranty.unitName) ?? null) : null,
        stakeholderId: warranty.stakeholderEmail
          ? (stakeholderIdByEmail.get(warranty.stakeholderEmail) ?? null)
          : null,
        label: warranty.label,
        kind: warranty.kind,
        startDate: warranty.startDate ? new Date(warranty.startDate) : null,
        endDate: warranty.endDate ? new Date(warranty.endDate) : null,
        notes: warranty.notes ?? null,
        createdByUserId: respondedByUserId,
      },
    });

    warrantyIdByKey.set(warranty.key, record.id);
  }

  for (const defect of demo.defects) {
    await prisma.defectCase.create({
      data: {
        projectId,
        unitId: defect.unitName ? (unitIdByName.get(defect.unitName) ?? null) : null,
        stakeholderId: defect.stakeholderEmail
          ? (stakeholderIdByEmail.get(defect.stakeholderEmail) ?? null)
          : null,
        warrantyId: defect.warrantyKey ? (warrantyIdByKey.get(defect.warrantyKey) ?? null) : null,
        reference: defect.reference ?? null,
        title: defect.title,
        description: defect.description ?? null,
        location: defect.location ?? null,
        category: defect.category,
        severity: defect.severity,
        status: defect.status,
        raisedByClient: defect.raisedByClient ?? false,
        raisedByUserId: defect.raisedByClient ? null : respondedByUserId,
        assignedToUserId: defect.assignedToEmail
          ? (userIdByEmail.get(defect.assignedToEmail) ?? null)
          : null,
        respondedByUserId: defect.respondedAt ? respondedByUserId : null,
        responseNote: defect.responseNote ?? null,
        respondedAt: defect.respondedAt ? new Date(defect.respondedAt) : null,
        resolvedByUserId: defect.resolvedAt ? respondedByUserId : null,
        resolutionNote: defect.resolutionNote ?? null,
        resolvedAt: defect.resolvedAt ? new Date(defect.resolvedAt) : null,
        confirmedByUserId: defect.confirmedAt ? respondedByUserId : null,
        confirmedAt: defect.confirmedAt ? new Date(defect.confirmedAt) : null,
        reopenedAt: defect.reopenedAt ? new Date(defect.reopenedAt) : null,
        reopenNote: defect.reopenNote ?? null,
        escalatedAt: defect.escalatedAt ? new Date(defect.escalatedAt) : null,
        escalationNote: defect.escalationNote ?? null,
        closedAt: defect.closedAt ? new Date(defect.closedAt) : null,
        createdByUserId: respondedByUserId,
      },
    });
  }

  return {
    issues: demo.issues.length,
    inspections: demo.inspections.length,
    snags: demo.snags.length,
    handover: demo.handover.length,
    handoverAppointments: demo.handoverAppointments.length,
    accessDevices: demo.accessDevices.length,
    warranties: demo.warranties.length,
    defects: demo.defects.length,
  };
}

/**
 * Replace a project's estate-operations foundation: the shared estate assets,
 * the service requests raised against a unit or a shared asset, the estate
 * announcements, the service-charge statements, and the management transfers
 * with their checklists. A private asset (one that points at a unit) is seeded
 * alongside the shared ones, and a completed transfer is retained, so the demo
 * shows the shared-versus-private distinction and the retained responsibility
 * history rather than merely asserting them.
 */
async function seedEstateOperations(
  organisationId: string,
  projectId: string,
  demo: DemoEstateOperations,
  stakeholderIdByEmail: Map<string, string>,
  unitIdByName: Map<string, string>,
  userIdByEmail: Map<string, string>,
  actorUserId: string | null,
): Promise<{
  assets: number;
  serviceRequests: number;
  announcements: number;
  serviceCharges: number;
  managementTransfers: number;
}> {
  await prisma.managementTransferItem.deleteMany({ where: { transfer: { projectId } } });
  await prisma.managementTransfer.deleteMany({ where: { projectId } });
  await prisma.serviceChargeStatement.deleteMany({ where: { projectId } });
  await prisma.estateAnnouncement.deleteMany({ where: { projectId } });
  await prisma.serviceRequest.deleteMany({ where: { projectId } });
  await prisma.estateAsset.deleteMany({ where: { projectId } });

  // A service request can target an asset, so remember which asset was created
  // for each demo key.
  const assetIdByKey = new Map<string, string>();

  for (const asset of demo.assets) {
    const record = await prisma.estateAsset.create({
      data: {
        projectId,
        unitId: asset.unitName ? (unitIdByName.get(asset.unitName) ?? null) : null,
        name: asset.name,
        category: asset.category,
        status: asset.status,
        location: asset.location ?? null,
        quantity: asset.quantity ?? 1,
        notes: asset.notes ?? null,
        createdByUserId: actorUserId,
      },
    });

    assetIdByKey.set(asset.key, record.id);
  }

  for (const request of demo.serviceRequests) {
    await prisma.serviceRequest.create({
      data: {
        projectId,
        unitId: request.unitName ? (unitIdByName.get(request.unitName) ?? null) : null,
        estateAssetId: request.estateAssetKey
          ? (assetIdByKey.get(request.estateAssetKey) ?? null)
          : null,
        stakeholderId: request.stakeholderEmail
          ? (stakeholderIdByEmail.get(request.stakeholderEmail) ?? null)
          : null,
        title: request.title,
        description: request.description ?? null,
        category: request.category,
        priority: request.priority,
        status: request.status,
        raisedByUserId: request.raisedByClient ? null : actorUserId,
        assignedToUserId: request.assignedToEmail
          ? (userIdByEmail.get(request.assignedToEmail) ?? null)
          : null,
        acknowledgedAt: request.acknowledgedAt ? new Date(request.acknowledgedAt) : null,
        acknowledgedByUserId: request.acknowledgedAt ? actorUserId : null,
        resolvedAt: request.resolvedAt ? new Date(request.resolvedAt) : null,
        resolvedByUserId: request.resolvedAt ? actorUserId : null,
        resolutionNote: request.resolutionNote ?? null,
        closedAt: request.closedAt ? new Date(request.closedAt) : null,
        cancelledAt: request.cancelledAt ? new Date(request.cancelledAt) : null,
        cancellationReason: request.cancellationReason ?? null,
        createdByUserId: actorUserId,
      },
    });
  }

  for (const announcement of demo.announcements) {
    await prisma.estateAnnouncement.create({
      data: {
        organisationId,
        projectId,
        title: announcement.title,
        body: announcement.body,
        category: announcement.category,
        status: announcement.status,
        publishedAt: announcement.publishedAt ? new Date(announcement.publishedAt) : null,
        publishedByUserId: announcement.publishedByEmail
          ? (userIdByEmail.get(announcement.publishedByEmail) ?? null)
          : null,
        archivedAt: announcement.archivedAt ? new Date(announcement.archivedAt) : null,
        createdByUserId: actorUserId,
      },
    });
  }

  for (const charge of demo.serviceCharges) {
    await prisma.serviceChargeStatement.create({
      data: {
        organisationId,
        projectId,
        unitId: charge.unitName ? (unitIdByName.get(charge.unitName) ?? null) : null,
        stakeholderId: charge.stakeholderEmail
          ? (stakeholderIdByEmail.get(charge.stakeholderEmail) ?? null)
          : null,
        periodLabel: charge.periodLabel,
        amount: charge.amount ?? null,
        currency: charge.currency,
        dueDate: charge.dueDate ? new Date(charge.dueDate) : null,
        status: charge.status,
        issuedAt: charge.issuedAt ? new Date(charge.issuedAt) : null,
        paidAt: charge.paidAt ? new Date(charge.paidAt) : null,
        notes: charge.notes ?? null,
        createdByUserId: actorUserId,
      },
    });
  }

  for (const transfer of demo.managementTransfers) {
    await prisma.managementTransfer.create({
      data: {
        organisationId,
        projectId,
        type: transfer.type,
        status: transfer.status,
        fromPartyName: transfer.fromPartyName,
        toPartyName: transfer.toPartyName,
        effectiveDate: transfer.effectiveDate ? new Date(transfer.effectiveDate) : null,
        notes: transfer.notes ?? null,
        completedAt: transfer.completedAt ? new Date(transfer.completedAt) : null,
        cancelledAt: transfer.cancelledAt ? new Date(transfer.cancelledAt) : null,
        cancellationReason: transfer.cancellationReason ?? null,
        createdByUserId: actorUserId,
        items: {
          create: transfer.items.map((item, index) => ({
            label: item.label,
            status: item.status,
            notes: item.notes ?? null,
            sequence: index + 1,
            completedAt: item.completedAt ? new Date(item.completedAt) : null,
          })),
        },
      },
    });
  }

  return {
    assets: demo.assets.length,
    serviceRequests: demo.serviceRequests.length,
    announcements: demo.announcements.length,
    serviceCharges: demo.serviceCharges.length,
    managementTransfers: demo.managementTransfers.length,
  };
}

/**
 * Replace a project's client-engagement journey: the lifecycle with its stage
 * history, the client's actions, the messages drafted and shared, the document
 * requests, and the decisions put to the client. Staff-facing rows (a draft, an
 * internal note) are seeded too, so the portal's "shared only" rule is visible
 * in the demo rather than merely asserted.
 */
async function seedClientEngagement(
  organisationId: string,
  projectId: string,
  demo: DemoClientEngagement,
  stakeholderIdByEmail: Map<string, string>,
  unitIdByName: Map<string, string>,
  userIdByEmail: Map<string, string>,
  actorUserId: string | null,
): Promise<{
  lifecycles: number;
  actions: number;
  communications: number;
  documentRequests: number;
  decisions: number;
  notifications: number;
}> {
  await prisma.clientNotification.deleteMany({ where: { organisationId, projectId } });
  await prisma.clientDecision.deleteMany({ where: { projectId } });
  await prisma.documentRequest.deleteMany({ where: { projectId } });
  await prisma.clientCommunication.deleteMany({ where: { projectId } });
  await prisma.clientAction.deleteMany({ where: { projectId } });
  // Deleting a lifecycle cascades its append-only stage history.
  await prisma.clientLifecycle.deleteMany({ where: { projectId } });

  const linkedUserId = (email: string): string | null => userIdByEmail.get(email) ?? null;
  const lifecycleIdByEmail = new Map<string, string>();
  const communicationIdBySubject = new Map<string, string>();
  const actionIdByTitle = new Map<string, string>();

  for (const lifecycle of demo.lifecycles) {
    const stakeholderId = stakeholderIdByEmail.get(lifecycle.stakeholderEmail);
    if (!stakeholderId) {
      continue;
    }

    const record = await prisma.clientLifecycle.create({
      data: {
        organisationId,
        projectId,
        stakeholderId,
        unitId: lifecycle.unitName ? (unitIdByName.get(lifecycle.unitName) ?? null) : null,
        currentStage: lifecycle.currentStage,
        summary: lifecycle.summary ?? null,
        assignedToUserId: lifecycle.assignedToEmail
          ? linkedUserId(lifecycle.assignedToEmail)
          : null,
        nextAction: lifecycle.nextAction ?? null,
        nextActionDue: lifecycle.nextActionDue ? new Date(lifecycle.nextActionDue) : null,
        createdByUserId: actorUserId,
      },
    });
    lifecycleIdByEmail.set(lifecycle.stakeholderEmail, record.id);

    for (const change of lifecycle.history) {
      await prisma.clientStageHistory.create({
        data: {
          lifecycleId: record.id,
          previousStage: change.from,
          newStage: change.to,
          reason: change.reason ?? null,
          note: change.note ?? null,
          visibility: change.visibility ?? "INTERNAL",
          actorUserId,
          changedAt: change.changedAt ? new Date(change.changedAt) : new Date(),
        },
      });
    }
  }

  for (const action of demo.actions) {
    const stakeholderId = stakeholderIdByEmail.get(action.stakeholderEmail);
    if (!stakeholderId) {
      continue;
    }

    const completed = action.status === "COMPLETE";
    const record = await prisma.clientAction.create({
      data: {
        organisationId,
        projectId,
        stakeholderId,
        lifecycleId: lifecycleIdByEmail.get(action.stakeholderEmail) ?? null,
        type: action.type,
        title: action.title,
        description: action.description ?? null,
        dueDate: action.dueDate ? new Date(action.dueDate) : null,
        status: action.status,
        visibility: action.visibility ?? "CLIENT",
        completedAt: action.completedAt ? new Date(action.completedAt) : null,
        completedByUserId: completed ? linkedUserId(action.stakeholderEmail) : null,
        createdByUserId: actorUserId,
      },
    });
    actionIdByTitle.set(action.title, record.id);
  }

  for (const communication of demo.communications) {
    const stakeholderId = stakeholderIdByEmail.get(communication.stakeholderEmail);
    if (!stakeholderId) {
      continue;
    }

    const shared = communication.status === "SHARED";
    const approved = shared || communication.status === "APPROVED";
    const acknowledged = communication.acknowledgedAt
      ? new Date(communication.acknowledgedAt)
      : null;

    const record = await prisma.clientCommunication.create({
      data: {
        organisationId,
        projectId,
        stakeholderId,
        lifecycleId: lifecycleIdByEmail.get(communication.stakeholderEmail) ?? null,
        category: communication.category,
        channel: communication.channel ?? "PORTAL",
        subject: communication.subject,
        body: communication.body,
        status: communication.status,
        visibility: communication.visibility ?? "INTERNAL",
        requiresAcknowledgement: communication.requiresAcknowledgement ?? false,
        acknowledgedAt: acknowledged,
        acknowledgedByUserId: acknowledged ? linkedUserId(communication.stakeholderEmail) : null,
        originalCommitmentDate: communication.originalCommitmentDate
          ? new Date(communication.originalCommitmentDate)
          : null,
        revisedCommitmentDate: communication.revisedCommitmentDate
          ? new Date(communication.revisedCommitmentDate)
          : null,
        delayReason: communication.delayReason ?? null,
        approvedByUserId: approved ? actorUserId : null,
        approvedAt: approved ? new Date() : null,
        sharedByUserId: shared ? actorUserId : null,
        sharedAt: shared ? new Date() : null,
        createdByUserId: actorUserId,
        createdAt: communication.createdOn ? new Date(communication.createdOn) : undefined,
      },
    });
    communicationIdBySubject.set(communication.subject, record.id);
  }

  for (const request of demo.documentRequests) {
    const stakeholderId = stakeholderIdByEmail.get(request.stakeholderEmail);
    if (!stakeholderId) {
      continue;
    }

    const responded = request.status !== "REQUESTED" && request.status !== "CANCELLED";
    await prisma.documentRequest.create({
      data: {
        organisationId,
        projectId,
        stakeholderId,
        lifecycleId: lifecycleIdByEmail.get(request.stakeholderEmail) ?? null,
        title: request.title,
        description: request.description ?? null,
        category: request.category ?? null,
        status: request.status,
        dueDate: request.dueDate ? new Date(request.dueDate) : null,
        requestedByUserId: actorUserId,
        respondedByUserId: responded ? linkedUserId(request.stakeholderEmail) : null,
        respondedAt: responded ? new Date() : null,
        reviewNote: request.reviewNote ?? null,
      },
    });
  }

  for (const decision of demo.decisions) {
    const stakeholderId = stakeholderIdByEmail.get(decision.stakeholderEmail);
    if (!stakeholderId) {
      continue;
    }

    const responded = decision.respondedAt ? new Date(decision.respondedAt) : null;
    const approved = decision.status === "APPROVED" || decision.status === "REJECTED";
    const released = decision.status !== "DRAFT" && decision.status !== "WITHDRAWN";

    await prisma.clientDecision.create({
      data: {
        organisationId,
        projectId,
        stakeholderId,
        lifecycleId: lifecycleIdByEmail.get(decision.stakeholderEmail) ?? null,
        title: decision.title,
        description: decision.description ?? null,
        type: decision.type,
        status: decision.status,
        visibility: decision.visibility ?? "INTERNAL",
        costImpact: decision.costImpact ?? null,
        scheduleImpactDays: decision.scheduleImpactDays ?? null,
        expiresAt: decision.expiresOn ? new Date(decision.expiresOn) : null,
        respondedAt: responded,
        respondedByUserId: responded ? linkedUserId(decision.stakeholderEmail) : null,
        decisionNote: decision.decisionNote ?? null,
        acknowledgedAt: decision.acknowledgedAt ? new Date(decision.acknowledgedAt) : null,
        acknowledgedByUserId: decision.acknowledgedAt
          ? (linkedUserId(decision.stakeholderEmail) ?? null)
          : null,
        approvedByUserId: approved ? actorUserId : null,
        approvedAt: approved ? new Date() : null,
        sharedAt: released ? new Date() : null,
        createdByUserId: actorUserId,
      },
    });
  }

  let notificationCount = 0;

  for (const notification of demo.notifications) {
    const recipientUserId = linkedUserId(notification.recipientEmail);
    if (!recipientUserId) {
      continue;
    }

    await prisma.clientNotification.create({
      data: {
        organisationId,
        recipientUserId,
        projectId,
        lifecycleId: lifecycleIdByEmail.get(notification.recipientEmail) ?? null,
        communicationId: notification.communicationSubject
          ? (communicationIdBySubject.get(notification.communicationSubject) ?? null)
          : null,
        actionId: notification.actionTitle
          ? (actionIdByTitle.get(notification.actionTitle) ?? null)
          : null,
        type: notification.type,
        title: notification.title,
        body: notification.body ?? null,
        readAt: notification.readAt ? new Date(notification.readAt) : null,
        deliveryState: "NOT_APPLICABLE" satisfies NotificationDeliveryState,
        createdAt: notification.createdOn ? new Date(notification.createdOn) : undefined,
      },
    });
    notificationCount += 1;
  }

  return {
    lifecycles: demo.lifecycles.length,
    actions: demo.actions.length,
    communications: demo.communications.length,
    documentRequests: demo.documentRequests.length,
    decisions: demo.decisions.length,
    notifications: notificationCount,
  };
}

/**
 * Replace a project's Phase-2 journey: the enquiries, site visits, reservations,
 * allocations, and transaction documents. Staff-facing rows (a draft
 * reservation, an unshared checklist item) are seeded alongside the shared ones
 * so the portal's "shared only" rule is visible in the demo rather than merely
 * asserted.
 */
async function seedTransactions(
  organisationId: string,
  projectId: string,
  demo: DemoTransactions,
  stakeholderIdByEmail: Map<string, string>,
  unitIdByName: Map<string, string>,
  userIdByEmail: Map<string, string>,
  actorUserId: string | null,
): Promise<{
  enquiries: number;
  siteVisits: number;
  reservations: number;
  allocations: number;
  transactionDocuments: number;
}> {
  await prisma.transactionDocument.deleteMany({ where: { projectId } });
  await prisma.allocation.deleteMany({ where: { projectId } });
  await prisma.reservation.deleteMany({ where: { projectId } });
  await prisma.siteVisit.deleteMany({ where: { projectId } });
  await prisma.clientEnquiry.deleteMany({ where: { projectId } });

  const linkedUserId = (email: string | undefined): string | null =>
    email ? (userIdByEmail.get(email) ?? null) : null;

  const enquiryIdByKey = new Map<string, string>();
  const reservationIdByKey = new Map<string, string>();

  for (const enquiry of demo.enquiries) {
    const record = await prisma.clientEnquiry.create({
      data: {
        organisationId,
        projectId,
        stakeholderId: enquiry.stakeholderEmail
          ? (stakeholderIdByEmail.get(enquiry.stakeholderEmail) ?? null)
          : null,
        source: enquiry.source,
        referralName: enquiry.referralName ?? null,
        clientType: enquiry.clientType,
        intendedUse: enquiry.intendedUse,
        profile: enquiry.profile,
        contactName: enquiry.contactName,
        contactEmail: enquiry.contactEmail ?? null,
        contactPhone: enquiry.contactPhone ?? null,
        preferredLocation: enquiry.preferredLocation ?? null,
        preferredProperty: enquiry.preferredProperty ?? null,
        budgetMinAmount: enquiry.budgetMinAmount ?? null,
        budgetMaxAmount: enquiry.budgetMaxAmount ?? null,
        currency: "NGN",
        paymentPreference: enquiry.paymentPreference ?? null,
        approvedMaterials: enquiry.approvedMaterials ?? null,
        assignedToUserId: linkedUserId(enquiry.assignedToEmail),
        followUpOwnerUserId: linkedUserId(enquiry.followUpOwnerEmail),
        followUpDate: enquiry.followUpDate ? new Date(enquiry.followUpDate) : null,
        nextAction: enquiry.nextAction ?? null,
        notes: enquiry.notes ?? null,
        status: enquiry.status,
        createdByUserId: actorUserId,
      },
    });
    enquiryIdByKey.set(enquiry.key, record.id);
  }

  for (const visit of demo.siteVisits) {
    await prisma.siteVisit.create({
      data: {
        organisationId,
        projectId,
        enquiryId: visit.enquiryKey ? (enquiryIdByKey.get(visit.enquiryKey) ?? null) : null,
        stakeholderId: visit.stakeholderEmail
          ? (stakeholderIdByEmail.get(visit.stakeholderEmail) ?? null)
          : null,
        unitId: visit.unitName ? (unitIdByName.get(visit.unitName) ?? null) : null,
        plotReference: visit.plotReference ?? null,
        type: visit.type,
        status: visit.status,
        requestedDate: visit.requestedDate ? new Date(visit.requestedDate) : null,
        confirmedDate: visit.confirmedDate ? new Date(visit.confirmedDate) : null,
        attendees: visit.attendees ?? null,
        assignedToUserId: linkedUserId(visit.assignedToEmail),
        meetingLink: visit.meetingLink ?? null,
        clientQuestions: visit.clientQuestions ?? null,
        followUpAction: visit.followUpAction ?? null,
        outcome: visit.outcome ?? null,
        nextStage: visit.nextStage ?? null,
        notes: visit.notes ?? null,
        createdByUserId: actorUserId,
      },
    });
  }

  for (const reservation of demo.reservations) {
    const stakeholderId = stakeholderIdByEmail.get(reservation.stakeholderEmail);
    if (!stakeholderId) {
      continue;
    }

    const record = await prisma.reservation.create({
      data: {
        organisationId,
        projectId,
        enquiryId: reservation.enquiryKey
          ? (enquiryIdByKey.get(reservation.enquiryKey) ?? null)
          : null,
        stakeholderId,
        unitId: reservation.unitName ? (unitIdByName.get(reservation.unitName) ?? null) : null,
        reservationDate: reservation.reservationDate ? new Date(reservation.reservationDate) : null,
        expiresAt: reservation.expiresAt ? new Date(reservation.expiresAt) : null,
        reservationAmount: reservation.reservationAmount ?? null,
        approvedPrice: reservation.approvedPrice ?? null,
        currency: "NGN",
        paymentPlan: reservation.paymentPlan ?? null,
        finishSpecification: reservation.finishSpecification ?? null,
        status: reservation.status,
        clientVisible: reservation.clientVisible ?? false,
        cancellationReason: reservation.cancellationReason ?? null,
        refundStatus: reservation.refundStatus ?? "NOT_APPLICABLE",
        overrideNote: reservation.overrideNote ?? null,
        overrideByUserId: reservation.overrideNote ? actorUserId : null,
        createdByUserId: actorUserId,
      },
    });
    reservationIdByKey.set(reservation.key, record.id);
  }

  for (const allocation of demo.allocations) {
    const stakeholderId = stakeholderIdByEmail.get(allocation.stakeholderEmail);
    if (!stakeholderId) {
      continue;
    }

    const issued = allocation.status === "ISSUED" || allocation.status === "ACCEPTED";
    const accepted = allocation.status === "ACCEPTED";

    await prisma.allocation.create({
      data: {
        organisationId,
        projectId,
        enquiryId: allocation.enquiryKey
          ? (enquiryIdByKey.get(allocation.enquiryKey) ?? null)
          : null,
        stakeholderId,
        unitId: allocation.unitName ? (unitIdByName.get(allocation.unitName) ?? null) : null,
        reservationId: allocation.reservationKey
          ? (reservationIdByKey.get(allocation.reservationKey) ?? null)
          : null,
        allocatedOn: allocation.allocatedOn ? new Date(allocation.allocatedOn) : null,
        status: allocation.status,
        clientVisible: allocation.clientVisible ?? false,
        notes: allocation.notes ?? null,
        issuedAt: issued ? new Date() : null,
        issuedByUserId: issued ? actorUserId : null,
        acceptedAt: accepted ? new Date() : null,
        acceptedByUserId: accepted ? linkedUserId(allocation.stakeholderEmail) : null,
        createdByUserId: actorUserId,
      },
    });
  }

  for (const document of demo.documents) {
    const received = document.status !== "OUTSTANDING" && document.status !== "REQUESTED";
    const reviewed = document.status === "APPROVED" || document.status === "REJECTED";
    const approved = document.status === "APPROVED";

    await prisma.transactionDocument.create({
      data: {
        organisationId,
        projectId,
        stakeholderId: document.stakeholderEmail
          ? (stakeholderIdByEmail.get(document.stakeholderEmail) ?? null)
          : null,
        reservationId: document.reservationKey
          ? (reservationIdByKey.get(document.reservationKey) ?? null)
          : null,
        type: document.type,
        title: document.title,
        status: document.status,
        clientVisible: document.clientVisible ?? false,
        group: document.group ?? "OTHER",
        dueDate: document.dueDate ? new Date(document.dueDate) : null,
        requestedAt: document.requestedAt ? new Date(document.requestedAt) : null,
        requestedByUserId: document.status === "REQUESTED" ? actorUserId : null,
        receivedAt: received ? new Date() : null,
        reviewedAt: reviewed ? new Date() : null,
        reviewedByUserId: reviewed ? actorUserId : null,
        approvedAt: approved ? new Date() : null,
        approvedByUserId: approved ? actorUserId : null,
        acknowledgedAt: document.acknowledgedAt ? new Date(document.acknowledgedAt) : null,
        acknowledgedByUserId: document.acknowledgedAt
          ? document.stakeholderEmail
            ? (linkedUserId(document.stakeholderEmail) ?? null)
            : null
          : null,
        rejectedReason: document.rejectedReason ?? null,
        waivedReason: document.waivedReason ?? null,
        notes: document.notes ?? null,
        createdByUserId: actorUserId,
      },
    });
  }

  return {
    enquiries: demo.enquiries.length,
    siteVisits: demo.siteVisits.length,
    reservations: demo.reservations.length,
    allocations: demo.allocations.length,
    transactionDocuments: demo.documents.length,
  };
}

/**
 * Replace a project's site updates. Like the schedule and structure, the
 * fictional notes are rebuilt from scratch on each run.
 */
async function seedSiteUpdates(
  projectId: string,
  demo: DemoSiteUpdateSet,
  userIdByEmail: Map<string, string>,
): Promise<number> {
  await prisma.siteUpdate.deleteMany({ where: { projectId } });

  for (const update of demo.updates) {
    await prisma.siteUpdate.create({
      data: {
        projectId,
        authorUserId: update.authorEmail ? (userIdByEmail.get(update.authorEmail) ?? null) : null,
        updateDate: new Date(update.updateDate),
        title: update.title,
        summary: update.summary,
        weather: update.weather,
        workforceOnSite: update.workforceOnSite,
        progressPercent: update.progressPercent ?? null,
        sharedWithClient: update.sharedWithClient ?? false,
      },
    });
  }

  return demo.updates.length;
}

/**
 * Replace a project's delivery structure. The demonstration dataset is
 * fictional and single-owner, so it is rebuilt from scratch on each run rather
 * than merged field by field. Returns the phase and unit ids by name so the
 * schedule, stakeholders, and inspections can attach to the same records.
 */
async function seedStructure(
  projectId: string,
  demo: DemoStructure,
): Promise<{ phaseIdByName: Map<string, string>; unitIdByName: Map<string, string> }> {
  await prisma.asset.deleteMany({ where: { projectId } });
  await prisma.unit.deleteMany({ where: { building: { projectId } } });
  await prisma.building.deleteMany({ where: { projectId } });
  await prisma.projectPhase.deleteMany({ where: { projectId } });

  const phaseIdByName = new Map<string, string>();
  const buildingIdByName = new Map<string, string>();
  const unitIdByName = new Map<string, string>();

  for (const phase of demo.phases) {
    const phaseRecord = await prisma.projectPhase.create({
      data: {
        projectId,
        name: phase.name,
        code: phase.code,
        sequence: phase.sequence,
        status: phase.status,
        startDate: phase.startDate ? new Date(phase.startDate) : null,
        targetCompletionDate: phase.targetCompletionDate
          ? new Date(phase.targetCompletionDate)
          : null,
        actualCompletionDate: phase.actualCompletionDate
          ? new Date(phase.actualCompletionDate)
          : null,
      },
    });
    phaseIdByName.set(phase.name, phaseRecord.id);

    for (const building of phase.buildings) {
      const buildingRecord = await prisma.building.create({
        data: {
          projectId,
          projectPhaseId: phaseRecord.id,
          name: building.name,
          code: building.code,
          floors: building.floors ?? null,
          status: building.status,
        },
      });
      buildingIdByName.set(building.name, buildingRecord.id);

      for (const unit of building.units) {
        const unitRecord = await prisma.unit.create({
          data: {
            buildingId: buildingRecord.id,
            name: unit.name,
            unitType: unit.unitType,
            status: unit.status,
            bedrooms: unit.bedrooms ?? null,
            bathrooms: unit.bathrooms ?? null,
            floorArea: unit.floorArea ?? null,
            priceAmount: unit.priceAmount ?? null,
            currency: "NGN",
          },
        });
        unitIdByName.set(unit.name, unitRecord.id);
      }
    }
  }

  for (const asset of demo.assets) {
    await prisma.asset.create({
      data: {
        projectId,
        buildingId: asset.buildingName ? (buildingIdByName.get(asset.buildingName) ?? null) : null,
        unitId: asset.unitName ? (unitIdByName.get(asset.unitName) ?? null) : null,
        name: asset.name,
        category: asset.category,
        status: asset.status,
        serialNumber: asset.serialNumber ?? null,
        quantity: asset.quantity ?? 1,
        valueAmount: asset.valueAmount ?? null,
        currency: "NGN",
        acquiredOn: asset.acquiredOn ? new Date(asset.acquiredOn) : null,
      },
    });
  }

  return { phaseIdByName, unitIdByName };
}

/**
 * Replace a project's delivery schedule. Like the structure, it is rebuilt from
 * scratch each run: tasks are removed before their milestones so the foreign
 * keys stay satisfiable when the schedule is regenerated.
 */
async function seedSchedule(
  projectId: string,
  phaseIdByName: Map<string, string>,
  demo: DemoSchedule,
  userIdByEmail: Map<string, string>,
): Promise<{ milestones: number; tasks: number; dependencies: number }> {
  await prisma.taskDependency.deleteMany({ where: { projectId } });
  await prisma.task.deleteMany({ where: { projectId } });
  await prisma.milestone.deleteMany({ where: { projectId } });

  let milestoneCount = 0;
  let taskCount = 0;
  const taskIdByName = new Map<string, string>();
  const pendingDependencies: Array<{ taskId: string; dependsOnTaskId: string }> = [];

  for (const milestone of demo.milestones) {
    const milestoneRecord = await prisma.milestone.create({
      data: {
        projectId,
        projectPhaseId: milestone.phaseName
          ? (phaseIdByName.get(milestone.phaseName) ?? null)
          : null,
        name: milestone.name,
        status: milestone.status,
        plannedDate: new Date(milestone.plannedDate),
        actualDate: milestone.actualDate ? new Date(milestone.actualDate) : null,
        weightPercent: milestone.weightPercent ?? null,
        sequence: milestone.sequence ?? 1,
      },
    });
    milestoneCount += 1;

    for (const task of milestone.tasks) {
      const taskRecord = await prisma.task.create({
        data: {
          projectId,
          milestoneId: milestoneRecord.id,
          projectPhaseId: task.phaseName ? (phaseIdByName.get(task.phaseName) ?? null) : null,
          assigneeUserId: task.assigneeEmail
            ? (userIdByEmail.get(task.assigneeEmail) ?? null)
            : null,
          name: task.name,
          status: task.status,
          priority: task.priority ?? "MEDIUM",
          progressPercent: task.progressPercent ?? 0,
          plannedStart: task.plannedStart ? new Date(task.plannedStart) : null,
          plannedEnd: task.plannedEnd ? new Date(task.plannedEnd) : null,
          actualStart: task.actualStart ? new Date(task.actualStart) : null,
          actualEnd: task.actualEnd ? new Date(task.actualEnd) : null,
        },
      });
      taskCount += 1;
      taskIdByName.set(task.name, taskRecord.id);

      for (const prerequisite of task.dependsOn ?? []) {
        pendingDependencies.push({ taskId: taskRecord.id, dependsOnTaskId: prerequisite });
      }
    }
  }

  // Resolve prerequisites by name once every task exists, so the order the
  // schedule is written in does not matter.
  let dependencyCount = 0;
  for (const edge of pendingDependencies) {
    const dependsOnTaskId = taskIdByName.get(edge.dependsOnTaskId);
    if (!dependsOnTaskId) {
      continue;
    }

    await prisma.taskDependency.create({
      data: { projectId, taskId: edge.taskId, dependsOnTaskId },
    });
    dependencyCount += 1;
  }

  return { milestones: milestoneCount, tasks: taskCount, dependencies: dependencyCount };
}

async function main(): Promise<void> {
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const organisation = await prisma.organisation.upsert({
    where: { slug: "demo-development-co" },
    update: {
      name: "Demo Development Co.",
      description: "Fictional estate developer used for demonstration purposes.",
      website: "https://example.com",
      city: "Lagos",
      region: "Lagos State",
      country: "Nigeria",
      currency: "NGN",
      timezone: "Africa/Lagos",
    },
    create: {
      name: "Demo Development Co.",
      slug: "demo-development-co",
      description: "Fictional estate developer used for demonstration purposes.",
      website: "https://example.com",
      city: "Lagos",
      region: "Lagos State",
      country: "Nigeria",
      currency: "NGN",
      timezone: "Africa/Lagos",
    },
  });

  const userIdByEmail = new Map<string, string>();

  for (const member of MEMBERS) {
    const user = await prisma.user.upsert({
      where: { email: member.email },
      update: { name: member.name, passwordHash },
      create: { email: member.email, name: member.name, passwordHash },
    });

    userIdByEmail.set(member.email, user.id);

    await prisma.organisationMembership.upsert({
      where: { organisationId_userId: { organisationId: organisation.id, userId: user.id } },
      update: { role: member.role, jobTitle: member.jobTitle, deletedAt: null },
      create: {
        organisationId: organisation.id,
        userId: user.id,
        role: member.role,
        jobTitle: member.jobTitle,
      },
    });
  }

  const ownerId = userIdByEmail.get("owner@example.com");
  const projectIdBySlug = new Map<string, string>();

  for (const project of PROJECTS) {
    const managerUserId = userIdByEmail.get(project.managerEmail) ?? null;

    const record = await prisma.project.upsert({
      where: { organisationId_slug: { organisationId: organisation.id, slug: project.slug } },
      update: {
        name: project.name,
        code: project.code,
        type: project.type,
        status: project.status,
        health: project.health,
        description: project.description,
        addressLine: project.addressLine,
        city: project.city,
        region: project.region,
        country: project.country,
        latitude: project.latitude,
        longitude: project.longitude,
        budgetAmount: project.budgetAmount,
        currency: "NGN",
        startDate: new Date(project.startDate),
        targetCompletionDate: new Date(project.targetCompletionDate),
        managerUserId,
        deletedAt: null,
      },
      create: {
        organisationId: organisation.id,
        name: project.name,
        slug: project.slug,
        code: project.code,
        type: project.type,
        status: project.status,
        health: project.health,
        description: project.description,
        addressLine: project.addressLine,
        city: project.city,
        region: project.region,
        country: project.country,
        latitude: project.latitude,
        longitude: project.longitude,
        budgetAmount: project.budgetAmount,
        currency: "NGN",
        startDate: new Date(project.startDate),
        targetCompletionDate: new Date(project.targetCompletionDate),
        managerUserId,
        createdByUserId: ownerId ?? null,
      },
    });

    projectIdBySlug.set(project.slug, record.id);

    if (managerUserId) {
      await prisma.projectMembership.upsert({
        where: { projectId_userId: { projectId: record.id, userId: managerUserId } },
        update: { projectRole: ProjectRole.PROJECT_MANAGER, isPrimary: true, deletedAt: null },
        create: {
          projectId: record.id,
          userId: managerUserId,
          projectRole: ProjectRole.PROJECT_MANAGER,
          isPrimary: true,
        },
      });
    }

    const engineerId = userIdByEmail.get("member@example.com");
    if (engineerId) {
      await prisma.projectMembership.upsert({
        where: { projectId_userId: { projectId: record.id, userId: engineerId } },
        update: { projectRole: ProjectRole.SITE_SUPERVISOR, deletedAt: null },
        create: {
          projectId: record.id,
          userId: engineerId,
          projectRole: ProjectRole.SITE_SUPERVISOR,
        },
      });
    }
  }

  const phaseIdBySlug = new Map<string, Map<string, string>>();
  const unitIdBySlug = new Map<string, Map<string, string>>();

  for (const demo of STRUCTURES) {
    const projectId = projectIdBySlug.get(demo.slug);
    if (projectId) {
      const { phaseIdByName, unitIdByName } = await seedStructure(projectId, demo);
      phaseIdBySlug.set(demo.slug, phaseIdByName);
      unitIdBySlug.set(demo.slug, unitIdByName);
    }
  }

  let milestoneCount = 0;
  let taskCount = 0;
  let dependencyCount = 0;

  for (const demo of SCHEDULES) {
    const projectId = projectIdBySlug.get(demo.slug);
    const phaseIdByName = phaseIdBySlug.get(demo.slug);
    if (projectId && phaseIdByName) {
      const result = await seedSchedule(projectId, phaseIdByName, demo, userIdByEmail);
      milestoneCount += result.milestones;
      taskCount += result.tasks;
      dependencyCount += result.dependencies;
    }
  }

  let siteUpdateCount = 0;

  for (const demo of SITE_UPDATES) {
    const projectId = projectIdBySlug.get(demo.slug);
    if (projectId) {
      siteUpdateCount += await seedSiteUpdates(projectId, demo, userIdByEmail);
    }
  }

  const managerId = userIdByEmail.get("manager@example.com") ?? null;

  /* ---- Phase 4: budgets, cost entries, the payment plan, variations ---- */
  let budgetLineCount = 0;
  let costEntryCount = 0;
  let paymentMilestoneCount = 0;
  let paymentCount = 0;
  let variationCount = 0;

  for (const demo of FINANCIALS) {
    const projectId = projectIdBySlug.get(demo.slug);
    if (projectId) {
      const result = await seedFinancials(projectId, demo, ownerId ?? null);
      budgetLineCount += result.budgetLines;
      costEntryCount += result.costEntries;
      paymentMilestoneCount += result.paymentMilestones;
      paymentCount += result.payments;
      variationCount += result.variations;
    }
  }

  /* ---- Phase 4: report templates and generated reports ---- */
  const templateIdByKind = await seedReportTemplates(organisation.id, managerId);
  let reportCount = 0;

  for (const demo of REPORTS) {
    const projectId = projectIdBySlug.get(demo.slug);
    if (projectId) {
      reportCount += await seedReports(
        projectId,
        demo,
        templateIdByKind,
        managerId,
        ownerId ?? null,
      );
    }
  }

  /* ---- Phase 3: the project document register ---- */
  let documentCount = 0;
  let documentVersionCount = 0;
  let approvalCount = 0;

  for (const demo of DOCUMENTS) {
    const projectId = projectIdBySlug.get(demo.slug);
    if (!projectId) {
      continue;
    }

    const unitIdByName = unitIdBySlug.get(demo.slug) ?? new Map<string, string>();
    const result = await seedDocuments(
      organisation.id,
      projectId,
      demo,
      unitIdByName,
      managerId,
      ownerId ?? null,
    );
    documentCount += result.documents;
    documentVersionCount += result.versions;
    approvalCount += result.approvals;
  }

  /* ---- Phase 5: stakeholders, issues, inspections, handover ---- */
  let stakeholderCount = 0;
  let clientIssueCount = 0;
  let inspectionCount = 0;
  let snagCount = 0;
  let handoverCount = 0;
  let handoverAppointmentCount = 0;
  let accessDeviceCount = 0;
  let warrantyCount = 0;
  let defectCount = 0;

  /* ---- Phase 1: client lifecycle, actions, communication, decisions ---- */
  let lifecycleCount = 0;
  let clientActionCount = 0;
  let clientCommunicationCount = 0;
  let documentRequestCount = 0;
  let clientDecisionCount = 0;
  let clientNotificationCount = 0;

  /* ---- Phase 2: enquiries, site visits, reservations, allocations ---- */
  let enquiryCount = 0;
  let siteVisitCount = 0;
  let reservationCount = 0;
  let allocationCount = 0;
  let transactionDocumentCount = 0;

  /* ---- Phase 6: shared estate assets and estate operations ---- */
  let estateAssetCount = 0;
  let serviceRequestCount = 0;
  let estateAnnouncementCount = 0;
  let serviceChargeCount = 0;
  let managementTransferCount = 0;

  for (const demo of STAKEHOLDERS) {
    const projectId = projectIdBySlug.get(demo.slug);
    if (!projectId) {
      continue;
    }

    const unitIdByName = unitIdBySlug.get(demo.slug) ?? new Map<string, string>();
    const stakeholderIdByEmail = await seedStakeholders(
      organisation.id,
      projectId,
      demo,
      userIdByEmail,
      unitIdByName,
      managerId,
    );
    stakeholderCount += stakeholderIdByEmail.size;

    const relations = CLIENT_RELATIONS.find((entry) => entry.slug === demo.slug);
    if (relations) {
      const result = await seedClientRelations(
        projectId,
        relations,
        stakeholderIdByEmail,
        unitIdByName,
        managerId,
        userIdByEmail,
      );
      clientIssueCount += result.issues;
      inspectionCount += result.inspections;
      snagCount += result.snags;
      handoverCount += result.handover;
      handoverAppointmentCount += result.handoverAppointments;
      accessDeviceCount += result.accessDevices;
      warrantyCount += result.warranties;
      defectCount += result.defects;
    }

    const engagement = CLIENT_ENGAGEMENT.find((entry) => entry.slug === demo.slug);
    if (engagement) {
      const result = await seedClientEngagement(
        organisation.id,
        projectId,
        engagement,
        stakeholderIdByEmail,
        unitIdByName,
        userIdByEmail,
        managerId,
      );
      lifecycleCount += result.lifecycles;
      clientActionCount += result.actions;
      clientCommunicationCount += result.communications;
      documentRequestCount += result.documentRequests;
      clientDecisionCount += result.decisions;
      clientNotificationCount += result.notifications;
    }

    const transactions = TRANSACTIONS.find((entry) => entry.slug === demo.slug);
    if (transactions) {
      const result = await seedTransactions(
        organisation.id,
        projectId,
        transactions,
        stakeholderIdByEmail,
        unitIdByName,
        userIdByEmail,
        managerId,
      );
      enquiryCount += result.enquiries;
      siteVisitCount += result.siteVisits;
      reservationCount += result.reservations;
      allocationCount += result.allocations;
      transactionDocumentCount += result.transactionDocuments;
    }

    const estate = ESTATE_OPERATIONS.find((entry) => entry.slug === demo.slug);
    if (estate) {
      const result = await seedEstateOperations(
        organisation.id,
        projectId,
        estate,
        stakeholderIdByEmail,
        unitIdByName,
        userIdByEmail,
        managerId,
      );
      estateAssetCount += result.assets;
      serviceRequestCount += result.serviceRequests;
      estateAnnouncementCount += result.announcements;
      serviceChargeCount += result.serviceCharges;
      managementTransferCount += result.managementTransfers;
    }
  }

  await prisma.invitation.upsert({
    where: { tokenHash: createHash("sha256").update(DEMO_INVITATION_TOKEN).digest("hex") },
    update: {},
    create: {
      organisationId: organisation.id,
      email: "newcomer@example.com",
      role: MembershipRole.MEMBER,
      tokenHash: createHash("sha256").update(DEMO_INVITATION_TOKEN).digest("hex"),
      invitedByUserId: ownerId ?? null,
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });

  const buildingCount = STRUCTURES.reduce(
    (total, demo) => total + demo.phases.reduce((sum, phase) => sum + phase.buildings.length, 0),
    0,
  );

  console.log(
    `Seeded "${organisation.name}" with ${MEMBERS.length} members, ${PROJECTS.length} projects, ` +
      `${buildingCount} buildings across ${STRUCTURES.length} structured projects, ` +
      `and ${milestoneCount} milestones with ${taskCount} tasks and ${dependencyCount} dependencies ` +
      `across ${SCHEDULES.length} scheduled projects, plus ${siteUpdateCount} site updates.`,
  );
  console.log(
    `Financials: ${budgetLineCount} budget lines, ${costEntryCount} cost entries, ` +
      `${paymentMilestoneCount} payment milestones with ${paymentCount} receipts, ` +
      `and ${variationCount} variations. Reports: ${REPORT_TEMPLATES.length} templates, ` +
      `${reportCount} reports.`,
  );
  console.log(
    `Client relations: ${stakeholderCount} stakeholders, ${clientIssueCount} issues, ` +
      `${inspectionCount} inspections, ${snagCount} snags, and ${handoverCount} handover steps ` +
      `with ${handoverAppointmentCount} handover appointments and ${accessDeviceCount} access devices.`,
  );
  console.log(`After-sales: ${warrantyCount} warranty periods and ${defectCount} defect cases.`);
  console.log(
    `Client engagement: ${lifecycleCount} lifecycles, ${clientActionCount} actions, ` +
      `${clientCommunicationCount} communications, ${documentRequestCount} document requests, ` +
      `${clientDecisionCount} decisions, and ${clientNotificationCount} notifications.`,
  );
  console.log(
    `Transactions: ${enquiryCount} enquiries, ${siteVisitCount} site visits, ` +
      `${reservationCount} reservations, ${allocationCount} allocations, and ` +
      `${transactionDocumentCount} transaction documents.`,
  );
  console.log(
    `Estate operations: ${estateAssetCount} estate assets, ${serviceRequestCount} service requests, ` +
      `${estateAnnouncementCount} announcements, ${serviceChargeCount} service charges, and ` +
      `${managementTransferCount} management transfers.`,
  );
  console.log(
    `Documents: ${documentCount} documents with ${documentVersionCount} versions ` +
      `and ${approvalCount} recorded approvals.`,
  );
  console.log(`Demo sign-in: owner@example.com / ${DEMO_PASSWORD}`);
  console.log(`Client portal demo: client@example.com / ${DEMO_PASSWORD} (Marine Drive Estate)`);
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });

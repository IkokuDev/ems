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
  ApprovalDecision,
  AssetCategory,
  AssetStatus,
  BuildingStatus,
  ClientIssueCategory,
  ClientIssueStatus,
  CostCategory,
  CostEntryType,
  DocumentApprovalStatus,
  DocumentCategory,
  DocumentStatus,
  HandoverStatus,
  InspectionStatus,
  InspectionType,
  MilestoneStatus,
  PaymentMethod,
  PhaseStatus,
  ProjectHealth,
  ProjectStatus,
  ProjectType,
  ReportKind,
  ReportStatus,
  StakeholderRelationship,
  TaskPriority,
  TaskStatus,
  UnitStatus,
  UnitType,
  VariationStatus,
  VariationType,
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

interface DemoClientRelations {
  slug: string;
  issues: DemoClientIssue[];
  inspections: DemoInspection[];
  handover: DemoHandoverItem[];
}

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

/** Replace a project's client issues, inspections, and handover checklist. */
async function seedClientRelations(
  projectId: string,
  demo: DemoClientRelations,
  stakeholderIdByEmail: Map<string, string>,
  unitIdByName: Map<string, string>,
  respondedByUserId: string | null,
): Promise<{ issues: number; inspections: number; handover: number }> {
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

  for (const inspection of demo.inspections) {
    await prisma.inspection.create({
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

  return {
    issues: demo.issues.length,
    inspections: demo.inspections.length,
    handover: demo.handover.length,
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
  let handoverCount = 0;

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
      );
      clientIssueCount += result.issues;
      inspectionCount += result.inspections;
      handoverCount += result.handover;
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
      `${inspectionCount} inspections, and ${handoverCount} handover steps.`,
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

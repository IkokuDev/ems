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
  AssetCategory,
  AssetStatus,
  BuildingStatus,
  MilestoneStatus,
  PhaseStatus,
  ProjectHealth,
  ProjectStatus,
  ProjectType,
  TaskPriority,
  TaskStatus,
  UnitStatus,
  UnitType,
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
 * than merged field by field. Returns the phase ids by name so the schedule can
 * attach its milestones to the same phases.
 */
async function seedStructure(projectId: string, demo: DemoStructure): Promise<Map<string, string>> {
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

  return phaseIdByName;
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

  for (const demo of STRUCTURES) {
    const projectId = projectIdBySlug.get(demo.slug);
    if (projectId) {
      const phaseIdByName = await seedStructure(projectId, demo);
      phaseIdBySlug.set(demo.slug, phaseIdByName);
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
  console.log(`Demo sign-in: owner@example.com / ${DEMO_PASSWORD}`);
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });

import type {
  MilestoneStatus,
  Prisma,
  PrismaClient,
  TaskPriority,
  TaskStatus,
} from "@prisma/client";

/**
 * Delivery-schedule repository.
 *
 * Milestones and tasks hang off a project, which is the record that carries
 * `organisationId`. Every read and write is therefore filtered through the
 * owning project's organisation, so a record belonging to another tenant can
 * never be reached even if its opaque id is known.
 */

const activeCount = { where: { deletedAt: null } } as const;

const milestoneSelect = {
  id: true,
  projectId: true,
  projectPhaseId: true,
  name: true,
  description: true,
  status: true,
  plannedDate: true,
  originalPlannedDate: true,
  actualDate: true,
  weightPercent: true,
  sequence: true,
  clientVisible: true,
  createdAt: true,
  updatedAt: true,
  phase: { select: { id: true, name: true } },
  _count: { select: { tasks: activeCount } },
} satisfies Prisma.MilestoneSelect;

const taskSelect = {
  id: true,
  projectId: true,
  projectPhaseId: true,
  milestoneId: true,
  assigneeUserId: true,
  name: true,
  description: true,
  status: true,
  priority: true,
  progressPercent: true,
  plannedStart: true,
  plannedEnd: true,
  actualStart: true,
  actualEnd: true,
  createdAt: true,
  updatedAt: true,
  phase: { select: { id: true, name: true } },
  milestone: { select: { id: true, name: true } },
  assignee: { select: { id: true, name: true, email: true } },
  dependencies: {
    where: { dependsOnTask: { deletedAt: null } },
    select: {
      id: true,
      dependsOnTaskId: true,
      dependsOnTask: { select: { id: true, name: true, status: true } },
    },
    orderBy: { createdAt: "asc" },
  },
  _count: { select: { dependents: { where: { task: { deletedAt: null } } } } },
} satisfies Prisma.TaskSelect;

export type MilestoneRecord = Prisma.MilestoneGetPayload<{ select: typeof milestoneSelect }>;
export type TaskRecord = Prisma.TaskGetPayload<{ select: typeof taskSelect }>;

/* ------------------------------------------------------------------ */
/* Ownership checks                                                    */
/* ------------------------------------------------------------------ */

export function findOwnedMilestoneId(
  db: PrismaClient,
  organisationId: string,
  milestoneId: string,
) {
  return db.milestone
    .findFirst({
      where: { id: milestoneId, deletedAt: null, project: { organisationId, deletedAt: null } },
      select: { id: true },
    })
    .then((row) => row?.id ?? null);
}

export function findOwnedTaskId(db: PrismaClient, organisationId: string, taskId: string) {
  return db.task
    .findFirst({
      where: { id: taskId, deletedAt: null, project: { organisationId, deletedAt: null } },
      select: { id: true },
    })
    .then((row) => row?.id ?? null);
}

/** The milestone id and its project id if they belong to this organisation. */
export function findOwnedMilestoneProject(
  db: PrismaClient,
  organisationId: string,
  milestoneId: string,
) {
  return db.milestone
    .findFirst({
      where: { id: milestoneId, deletedAt: null, project: { organisationId, deletedAt: null } },
      select: { id: true, projectId: true },
    })
    .then((row) => row ?? null);
}

/** The task id and its project id if they belong to this organisation. */
export function findOwnedTaskProject(db: PrismaClient, organisationId: string, taskId: string) {
  return db.task
    .findFirst({
      where: { id: taskId, deletedAt: null, project: { organisationId, deletedAt: null } },
      select: { id: true, projectId: true },
    })
    .then((row) => row ?? null);
}

/** Full records, used when a patch must merge against the stored values. */
export function findOwnedMilestone(db: PrismaClient, organisationId: string, milestoneId: string) {
  return db.milestone.findFirst({
    where: { id: milestoneId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: milestoneSelect,
  });
}

export function findOwnedTask(db: PrismaClient, organisationId: string, taskId: string) {
  return db.task.findFirst({
    where: { id: taskId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: taskSelect,
  });
}

/* ------------------------------------------------------------------ */
/* Reads                                                               */
/* ------------------------------------------------------------------ */

export function listMilestones(db: PrismaClient, organisationId: string, projectId: string) {
  return db.milestone.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: milestoneSelect,
    orderBy: [{ sequence: "asc" }, { plannedDate: "asc" }, { createdAt: "asc" }],
  });
}

export function listTasks(db: PrismaClient, organisationId: string, projectId: string) {
  return db.task.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: taskSelect,
    orderBy: [{ plannedStart: "asc" }, { createdAt: "asc" }],
  });
}

/* ------------------------------------------------------------------ */
/* Milestones                                                          */
/* ------------------------------------------------------------------ */

export interface MilestoneWriteInput {
  projectPhaseId?: string | null;
  name: string;
  description?: string | null;
  status?: MilestoneStatus;
  plannedDate?: Date | null;
  originalPlannedDate?: Date | null;
  actualDate?: Date | null;
  weightPercent?: number | null;
  sequence?: number;
  clientVisible?: boolean;
}

export function createMilestone(db: PrismaClient, projectId: string, input: MilestoneWriteInput) {
  return db.milestone.create({
    data: { projectId, ...input },
    select: milestoneSelect,
  });
}

export async function updateMilestone(
  db: PrismaClient,
  organisationId: string,
  milestoneId: string,
  data: Partial<MilestoneWriteInput>,
) {
  const owned = await findOwnedMilestoneId(db, organisationId, milestoneId);
  if (!owned) {
    return null;
  }

  return db.milestone.update({ where: { id: milestoneId }, data, select: milestoneSelect });
}

export async function softDeleteMilestone(
  db: PrismaClient,
  organisationId: string,
  milestoneId: string,
  at: Date,
) {
  const owned = await findOwnedMilestoneId(db, organisationId, milestoneId);
  if (!owned) {
    return null;
  }

  return db.milestone.update({
    where: { id: milestoneId },
    data: { deletedAt: at },
    select: { id: true, name: true, projectId: true },
  });
}

/* ------------------------------------------------------------------ */
/* Tasks                                                               */
/* ------------------------------------------------------------------ */

export interface TaskWriteInput {
  projectPhaseId?: string | null;
  milestoneId?: string | null;
  assigneeUserId?: string | null;
  name: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  progressPercent?: number;
  plannedStart?: Date | null;
  plannedEnd?: Date | null;
  actualStart?: Date | null;
  actualEnd?: Date | null;
}

export function createTask(db: PrismaClient, projectId: string, input: TaskWriteInput) {
  return db.task.create({
    data: { projectId, ...input },
    select: taskSelect,
  });
}

export async function updateTask(
  db: PrismaClient,
  organisationId: string,
  taskId: string,
  data: Partial<TaskWriteInput>,
) {
  const owned = await findOwnedTaskId(db, organisationId, taskId);
  if (!owned) {
    return null;
  }

  return db.task.update({ where: { id: taskId }, data, select: taskSelect });
}

export async function softDeleteTask(
  db: PrismaClient,
  organisationId: string,
  taskId: string,
  at: Date,
) {
  const owned = await findOwnedTaskId(db, organisationId, taskId);
  if (!owned) {
    return null;
  }

  return db.task.update({
    where: { id: taskId },
    data: { deletedAt: at },
    select: { id: true, name: true, projectId: true },
  });
}

/* ------------------------------------------------------------------ */
/* Task dependencies                                                   */
/* ------------------------------------------------------------------ */

export interface TaskDependencyRecord {
  id: string;
  taskId: string;
  dependsOnTaskId: string;
  createdAt: Date;
}

const taskDependencySelect = {
  id: true,
  taskId: true,
  dependsOnTaskId: true,
  createdAt: true,
} satisfies Prisma.TaskDependencySelect;

/**
 * Every finish-to-start edge in a project, used to prove that a new link would
 * not close a cycle before it is stored.
 */
export function listDependencyEdges(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
): Promise<TaskDependencyRecord[]> {
  return db.taskDependency.findMany({
    where: { projectId, project: { organisationId, deletedAt: null } },
    select: taskDependencySelect,
  });
}

export function findOwnedTaskDependency(
  db: PrismaClient,
  organisationId: string,
  taskId: string,
  dependsOnTaskId: string,
) {
  return db.taskDependency.findFirst({
    where: { taskId, dependsOnTaskId, project: { organisationId, deletedAt: null } },
    select: { id: true, projectId: true },
  });
}

export function addTaskDependency(
  db: PrismaClient,
  projectId: string,
  taskId: string,
  dependsOnTaskId: string,
): Promise<TaskDependencyRecord> {
  return db.taskDependency.create({
    data: { projectId, taskId, dependsOnTaskId },
    select: taskDependencySelect,
  });
}

export async function removeTaskDependency(
  db: PrismaClient,
  organisationId: string,
  taskId: string,
  dependsOnTaskId: string,
) {
  const owned = await findOwnedTaskDependency(db, organisationId, taskId, dependsOnTaskId);
  if (!owned) {
    return null;
  }

  return db.taskDependency.delete({ where: { id: owned.id }, select: taskDependencySelect });
}

/* ------------------------------------------------------------------ */
/* Aggregated read                                                     */
/* ------------------------------------------------------------------ */

export interface ProjectSchedule {
  milestones: MilestoneRecord[];
  tasks: TaskRecord[];
}

/**
 * Everything the schedule screen needs, in one round trip. Callers must have
 * already confirmed the project belongs to the organisation.
 */
export async function projectSchedule(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
): Promise<ProjectSchedule> {
  const [milestones, tasks] = await Promise.all([
    listMilestones(db, organisationId, projectId),
    listTasks(db, organisationId, projectId),
  ]);

  return { milestones, tasks };
}

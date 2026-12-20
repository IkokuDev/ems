import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  addTaskDependency,
  createMilestone,
  createTask,
  findOwnedMilestone,
  findOwnedMilestoneProject,
  findOwnedProjectId,
  findOwnedTask,
  findOwnedTaskDependency,
  findOwnedTaskProject,
  listDependencyEdges,
  listMilestones,
  listTasks,
  recordAuditEvent,
  removeTaskDependency,
  softDeleteMilestone,
  softDeleteTask,
  updateMilestone,
  updateTask,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  MILESTONE_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  assertMilestoneDetails,
  assertMilestoneDateRevision,
  assertNoDependencyCycle,
  assertTaskDependency,
  assertTaskDetails,
  normaliseOptionalText,
  summariseDeadline,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface ScheduleRoutesOptions {
  env: ServerEnv;
}

/**
 * Delivery-schedule routes.
 *
 * A project's milestones are its dated goals; its tasks are the work that
 * satisfies them. Both are scoped through the owning project's organisation, so
 * the same permission that governs a project (`project:read` to view,
 * `project:update` to change) governs its schedule. References across projects —
 * a task pointing at another project's milestone — and assignments to people
 * outside the organisation are rejected rather than silently accepted.
 */

const optionalText = (max: number) =>
  z.string().max(max).transform(normaliseOptionalText).nullable().optional();

const optionalWholeNumber = () =>
  z
    .preprocess((value) => (value === "" ? null : value), z.coerce.number().int().nullable())
    .optional();

/** A percentage that may be omitted entirely; bounds are a domain rule, not a
 * schema rule, so an out-of-range value returns 422 rather than 400. */
const optionalPercent = () =>
  z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    z.coerce.number().int().optional(),
  );

const optionalDate = () =>
  z.preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable()).optional();

const optionalRef = () => z.string().min(1).nullable().optional();

/** A checkbox on a form arrives as a string; an absent value stays absent. */
const optionalBoolean = () =>
  z
    .preprocess((value) => {
      if (value === "" || value === null || value === undefined) {
        return undefined;
      }
      if (typeof value === "string") {
        return value === "true" || value === "1" || value === "on";
      }
      return value;
    }, z.boolean().optional())
    .optional();

const projectIdSchema = z.object({ projectId: z.string().min(1) });

const milestoneFields = {
  name: z.string().trim().min(2).max(160),
  description: optionalText(2000),
  projectPhaseId: optionalRef(),
  status: z.enum(MILESTONE_STATUSES),
  plannedDate: optionalDate(),
  originalPlannedDate: optionalDate(),
  actualDate: optionalDate(),
  weightPercent: optionalWholeNumber(),
  sequence: z.coerce.number().int().min(1).max(1000).optional(),
  clientVisible: optionalBoolean(),
};

const createMilestoneSchema = z.object({
  ...milestoneFields,
  status: milestoneFields.status.default("NOT_STARTED"),
});

const updateMilestoneSchema = z.object(milestoneFields).partial();

const taskFields = {
  name: z.string().trim().min(2).max(160),
  description: optionalText(2000),
  projectPhaseId: optionalRef(),
  milestoneId: optionalRef(),
  assigneeUserId: optionalRef(),
  status: z.enum(TASK_STATUSES),
  priority: z.enum(TASK_PRIORITIES),
  progressPercent: optionalPercent(),
  plannedStart: optionalDate(),
  plannedEnd: optionalDate(),
  actualStart: optionalDate(),
  actualEnd: optionalDate(),
};

const createTaskSchema = z.object({
  ...taskFields,
  status: taskFields.status.default("TODO"),
  priority: taskFields.priority.default("MEDIUM"),
});

const updateTaskSchema = z.object(taskFields).partial();

const milestoneIdSchema = z.object({ milestoneId: z.string().min(1) });
const taskIdSchema = z.object({ taskId: z.string().min(1) });
const taskDependencySchema = z.object({
  taskId: z.string().min(1),
  dependsOnTaskId: z.string().min(1),
});
const taskDependencyBodySchema = z.object({ dependsOnTaskId: z.string().min(1) });

export const registerScheduleRoutes: FastifyPluginAsync<ScheduleRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  /** Confirm the project belongs to the caller's organisation before any write. */
  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  /** A phase referenced by a milestone or task must live in the same project. */
  async function assertPhaseInProject(projectId: string, phaseId: string): Promise<void> {
    const phase = await prisma.projectPhase.findFirst({
      where: { id: phaseId, projectId, deletedAt: null },
      select: { id: true },
    });

    if (!phase) {
      throw new ApiError(
        422,
        "invalid_reference",
        "The selected phase does not belong to this project.",
      );
    }
  }

  /** A milestone referenced by a task must live in the same project. */
  async function assertMilestoneInProject(
    organisationId: string,
    projectId: string,
    milestoneId: string,
  ): Promise<void> {
    const milestone = await findOwnedMilestoneProject(prisma, organisationId, milestoneId);

    if (!milestone || milestone.projectId !== projectId) {
      throw new ApiError(
        422,
        "invalid_reference",
        "The selected milestone does not belong to this project.",
      );
    }
  }

  /** A task may only be assigned to someone who already belongs to the organisation. */
  async function assertOrganisationMember(organisationId: string, userId: string): Promise<void> {
    const membership = await prisma.organisationMembership.findFirst({
      where: { organisationId, userId, deletedAt: null },
      select: { id: true },
    });

    if (!membership) {
      throw new ApiError(
        422,
        "not_a_member",
        "The selected person is not a member of this organisation.",
      );
    }
  }

  app.get("/projects/:projectId/schedule", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const [milestones, rawTasks] = await Promise.all([
      listMilestones(prisma, context.organisationId, projectId),
      listTasks(prisma, context.organisationId, projectId),
    ]);

    // A task's deadline state depends on its dates and whether the tasks it
    // waits on are finished, so it is derived here rather than stored.
    const tasks = rawTasks.map((task) => ({
      ...task,
      deadline: summariseDeadline(
        { status: task.status, plannedEnd: task.plannedEnd, actualEnd: task.actualEnd },
        task.dependencies.map((dependency) => dependency.dependsOnTask.status),
      ),
    }));

    return reply.send({
      schedule: { milestones, tasks },
      counts: { milestones: milestones.length, tasks: tasks.length },
    });
  });

  /* ---------------------------------------------------------------- */
  /* Milestones                                                        */
  /* ---------------------------------------------------------------- */

  app.post("/projects/:projectId/milestones", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createMilestoneSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);

    if (input.projectPhaseId) {
      await assertPhaseInProject(projectId, input.projectPhaseId);
    }

    assertMilestoneDetails(input);

    // The first date committed becomes the milestone's original, so a later
    // revision always has something to be measured against.
    assertMilestoneDateRevision({
      originalPlannedDate: input.originalPlannedDate ?? input.plannedDate ?? null,
      plannedDate: input.plannedDate ?? null,
    });

    const milestone = await createMilestone(prisma, projectId, {
      ...input,
      originalPlannedDate: input.originalPlannedDate ?? input.plannedDate ?? null,
      sequence: input.sequence ?? 1,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.milestoneCreated,
      entityType: AUDIT_ENTITY_TYPES.milestone,
      entityId: milestone.id,
      metadata: { projectId, name: milestone.name },
    });

    return reply.status(201).send({ milestone });
  });

  app.patch("/milestones/:milestoneId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { milestoneId } = milestoneIdSchema.parse(request.params);
    const input = updateMilestoneSchema.parse(request.body);

    const existing = await findOwnedMilestone(prisma, context.organisationId, milestoneId);
    if (!existing) {
      throw notFound("Milestone");
    }

    if (input.projectPhaseId) {
      await assertPhaseInProject(existing.projectId, input.projectPhaseId);
    }

    assertMilestoneDetails({
      weightPercent: pickNumber(input.weightPercent, existing.weightPercent),
    });

    // If the committed date is being revised and no original was ever kept, the
    // date now being replaced becomes the original, so a delay always has a
    // preserved date to be explained against.
    const revisedPlannedDate =
      input.plannedDate === undefined ? existing.plannedDate : input.plannedDate;
    const originalPlannedDate =
      input.originalPlannedDate !== undefined
        ? input.originalPlannedDate
        : (existing.originalPlannedDate ??
          (input.plannedDate !== undefined ? existing.plannedDate : null));

    assertMilestoneDateRevision({
      originalPlannedDate,
      plannedDate: revisedPlannedDate,
    });

    const milestone = await updateMilestone(prisma, context.organisationId, milestoneId, {
      ...input,
      originalPlannedDate,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.milestoneUpdated,
      entityType: AUDIT_ENTITY_TYPES.milestone,
      entityId: milestoneId,
      metadata: { projectId: existing.projectId, changed: Object.keys(input) },
    });

    return reply.send({ milestone });
  });

  app.delete("/milestones/:milestoneId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { milestoneId } = milestoneIdSchema.parse(request.params);

    const removed = await softDeleteMilestone(
      prisma,
      context.organisationId,
      milestoneId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Milestone");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.milestoneDeleted,
      entityType: AUDIT_ENTITY_TYPES.milestone,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, name: removed.name },
    });

    return reply.status(204).send();
  });

  /* ---------------------------------------------------------------- */
  /* Tasks                                                             */
  /* ---------------------------------------------------------------- */

  app.post("/projects/:projectId/tasks", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createTaskSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);

    if (input.projectPhaseId) {
      await assertPhaseInProject(projectId, input.projectPhaseId);
    }

    if (input.milestoneId) {
      await assertMilestoneInProject(context.organisationId, projectId, input.milestoneId);
    }

    if (input.assigneeUserId) {
      await assertOrganisationMember(context.organisationId, input.assigneeUserId);
    }

    assertTaskDetails(input);

    const task = await createTask(prisma, projectId, {
      ...input,
      progressPercent: input.progressPercent ?? 0,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.taskCreated,
      entityType: AUDIT_ENTITY_TYPES.task,
      entityId: task.id,
      metadata: { projectId, name: task.name },
    });

    return reply.status(201).send({ task });
  });

  app.patch("/tasks/:taskId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { taskId } = taskIdSchema.parse(request.params);
    const input = updateTaskSchema.parse(request.body);

    const existing = await findOwnedTask(prisma, context.organisationId, taskId);
    if (!existing) {
      throw notFound("Task");
    }

    if (input.projectPhaseId) {
      await assertPhaseInProject(existing.projectId, input.projectPhaseId);
    }

    if (input.milestoneId) {
      await assertMilestoneInProject(context.organisationId, existing.projectId, input.milestoneId);
    }

    if (input.assigneeUserId) {
      await assertOrganisationMember(context.organisationId, input.assigneeUserId);
    }

    assertTaskDetails({
      progressPercent:
        input.progressPercent === undefined ? existing.progressPercent : input.progressPercent,
      plannedStart: pickDate(input.plannedStart, existing.plannedStart),
      plannedEnd: pickDate(input.plannedEnd, existing.plannedEnd),
      actualStart: pickDate(input.actualStart, existing.actualStart),
      actualEnd: pickDate(input.actualEnd, existing.actualEnd),
    });

    const task = await updateTask(prisma, context.organisationId, taskId, input);

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.taskUpdated,
      entityType: AUDIT_ENTITY_TYPES.task,
      entityId: taskId,
      metadata: { projectId: existing.projectId, changed: Object.keys(input) },
    });

    return reply.send({ task });
  });

  app.delete("/tasks/:taskId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { taskId } = taskIdSchema.parse(request.params);

    const removed = await softDeleteTask(prisma, context.organisationId, taskId, new Date());
    if (!removed) {
      throw notFound("Task");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.taskDeleted,
      entityType: AUDIT_ENTITY_TYPES.task,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, name: removed.name },
    });

    return reply.status(204).send();
  });

  /* ---------------------------------------------------------------- */
  /* Task dependencies                                                 */
  /* ---------------------------------------------------------------- */

  app.post("/tasks/:taskId/dependencies", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { taskId } = taskIdSchema.parse(request.params);
    const { dependsOnTaskId } = taskDependencyBodySchema.parse(request.body);

    const task = await findOwnedTaskProject(prisma, context.organisationId, taskId);
    if (!task) {
      throw notFound("Task");
    }

    const prerequisite = await findOwnedTaskProject(
      prisma,
      context.organisationId,
      dependsOnTaskId,
    );
    if (!prerequisite || prerequisite.projectId !== task.projectId) {
      throw new ApiError(
        422,
        "invalid_reference",
        "The prerequisite task does not belong to this project.",
      );
    }

    assertTaskDependency({
      taskId,
      dependsOnTaskId,
      taskProjectId: task.projectId,
      dependsOnProjectId: prerequisite.projectId,
    });

    if (await findOwnedTaskDependency(prisma, context.organisationId, taskId, dependsOnTaskId)) {
      throw new ApiError(409, "conflict", "These tasks are already linked.");
    }

    const edges = await listDependencyEdges(prisma, context.organisationId, task.projectId);
    assertNoDependencyCycle(taskId, dependsOnTaskId, edges);

    const dependency = await addTaskDependency(prisma, task.projectId, taskId, dependsOnTaskId);

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.taskDependencyAdded,
      entityType: AUDIT_ENTITY_TYPES.task,
      entityId: taskId,
      metadata: { projectId: task.projectId, dependsOnTaskId },
    });

    return reply.status(201).send({ dependency });
  });

  app.delete("/tasks/:taskId/dependencies/:dependsOnTaskId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { taskId, dependsOnTaskId } = taskDependencySchema.parse(request.params);

    const removed = await removeTaskDependency(
      prisma,
      context.organisationId,
      taskId,
      dependsOnTaskId,
    );
    if (!removed) {
      throw notFound("Task dependency");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.taskDependencyRemoved,
      entityType: AUDIT_ENTITY_TYPES.task,
      entityId: taskId,
      metadata: { dependsOnTaskId },
    });

    return reply.status(204).send();
  });
};

/** Prisma returns Decimal for numeric columns; normalise back to a number. */
function toNumber(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** An absent field keeps the stored value; an explicit null clears it. */
function pickNumber(input: number | null | undefined, existing: unknown): number | null {
  return input === undefined ? toNumber(existing) : input;
}

/** An absent date keeps the stored value; an explicit null clears it. */
function pickDate(input: Date | null | undefined, existing: Date | null): Date | null {
  return input === undefined ? existing : input;
}

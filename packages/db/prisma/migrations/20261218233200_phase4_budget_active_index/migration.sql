-- At most one live budget per project. A budget revision is a new row, so a
-- soft-deleted budget must not block its replacement — hence the partial index
-- over live rows only. This is the database-level guarantee behind the
-- repository check in `listActiveBudgetForProject`.
CREATE UNIQUE INDEX "budgets_project_id_active_key" ON "budgets"("projectId") WHERE "deletedAt" IS NULL;

import { Fragment } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Card,
  SectionHeading,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@ems/ui";
import { AccessNotice } from "@/components/access-notice";
import {
  AssetStatusBadge,
  BuildingStatusBadge,
  PhaseStatusBadge,
  UnitStatusBadge,
} from "@/components/live-status";
import { PageHeader } from "@/components/page-header";
import { dateOnly, decimalToNumber, fetchProjectStructure, isApiError } from "@/lib/api";
import type { AssetRecord, PhaseRecord } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatCurrencyFull, formatDate, formatNumber } from "@/lib/format";
import { ASSET_CATEGORY_LABELS, UNIT_TYPE_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  CreateAssetForm,
  CreateBuildingForm,
  CreatePhaseForm,
  CreateUnitForm,
  DeleteAssetButton,
  DeleteBuildingButton,
  DeletePhaseButton,
  DeleteUnitButton,
  EditAssetForm,
  EditBuildingForm,
  EditPhaseForm,
  EditUnitForm,
} from "../../../_live/structure-forms";

export const metadata = {
  title: "Project structure — Estate Developer–Client Platform",
};

/**
 * The delivery structure of one project: its phases, buildings, units, and
 * assets. The presentation build has no real structure records, so this route
 * sends visitors back to the demo dashboard.
 */
export default function ProjectStructurePage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LiveStructure params={params} />;
}

function scheduleLine(phase: PhaseRecord): string {
  const start = dateOnly(phase.startDate);
  const target = dateOnly(phase.targetCompletionDate);
  if (!start && !target) {
    return "No dates recorded";
  }
  return `${start ? formatDate(start) : "—"} → ${target ? formatDate(target) : "—"}`;
}

function assetLocation(asset: AssetRecord): string {
  const parts = [asset.building?.name, asset.unit?.name].filter((part): part is string =>
    Boolean(part),
  );
  return parts.length > 0 ? parts.join(" · ") : "Project-wide";
}

async function LiveStructure({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const session = await requireLiveSession();

  if (!hasPermission(session, "project:read")) {
    return <AccessNotice scope="project structure" />;
  }

  const { structure, counts } = await fetchProjectStructure(session, projectId).catch(
    (error: unknown) => {
      if (isApiError(error) && error.status === 404) {
        notFound();
      }
      throw error;
    },
  );

  const canUpdate = hasPermission(session, "project:update");
  const { phases, buildings, units, assets } = structure;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link
          href={`/projects/${projectId}`}
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          ← Back to project
        </Link>
      </div>

      <PageHeader
        eyebrow="Delivery structure"
        title="Phases, buildings, units, and assets"
        description="How this project is broken down for delivery. Each record belongs to this project and is visible only inside your organisation."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Phases" value={formatNumber(counts.phases)} hint="Delivery stages" />
        <StatCard
          label="Buildings"
          value={formatNumber(counts.buildings)}
          hint="Blocks and structures"
        />
        <StatCard label="Units" value={formatNumber(counts.units)} hint="Sellable or lettable" />
        <StatCard label="Assets" value={formatNumber(counts.assets)} hint="Tracked items" />
      </section>

      {canUpdate ? <CreatePhaseForm projectId={projectId} /> : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Phases"
          title="Delivery phases"
          description="Phases group the programme. Buildings may be linked to a phase or stand on their own."
        />

        <Card className="p-0">
          {phases.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No phases have been recorded for this project.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Phase</TableHeaderCell>
                  <TableHeaderCell>Sequence</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Buildings</TableHeaderCell>
                  <TableHeaderCell>Schedule</TableHeaderCell>
                  {canUpdate ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {phases.map((phase) => (
                  <Fragment key={phase.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{phase.name}</p>
                        {phase.code ? <p className="text-xs text-slate-500">{phase.code}</p> : null}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">{phase.sequence}</TableCell>
                      <TableCell>
                        <PhaseStatusBadge status={phase.status} />
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {formatNumber(phase._count.buildings)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {scheduleLine(phase)}
                      </TableCell>
                      {canUpdate ? (
                        <TableCell className="text-right">
                          <DeletePhaseButton
                            projectId={projectId}
                            phaseId={phase.id}
                            phaseName={phase.name}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canUpdate ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={6}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Edit {phase.name}
                            </summary>
                            <div className="mt-3">
                              <EditPhaseForm projectId={projectId} phase={phase} />
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      {canUpdate ? <CreateBuildingForm projectId={projectId} phases={phases} /> : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Buildings"
          title="Buildings and blocks"
          description="Each building belongs to this project and can be assigned to a phase as the programme firms up."
        />

        <Card className="p-0">
          {buildings.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No buildings have been recorded for this project.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Building</TableHeaderCell>
                  <TableHeaderCell>Phase</TableHeaderCell>
                  <TableHeaderCell>Floors</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Units</TableHeaderCell>
                  {canUpdate ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {buildings.map((building) => (
                  <Fragment key={building.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{building.name}</p>
                        {building.code ? (
                          <p className="text-xs text-slate-500">{building.code}</p>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {building.phase?.name ?? "—"}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {building.floors ?? "—"}
                      </TableCell>
                      <TableCell>
                        <BuildingStatusBadge status={building.status} />
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {formatNumber(building._count.units)}
                      </TableCell>
                      {canUpdate ? (
                        <TableCell className="text-right">
                          <DeleteBuildingButton
                            projectId={projectId}
                            buildingId={building.id}
                            buildingName={building.name}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canUpdate ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={6}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Edit {building.name}
                            </summary>
                            <div className="mt-3">
                              <EditBuildingForm
                                projectId={projectId}
                                building={building}
                                phases={phases}
                              />
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      {canUpdate ? <CreateUnitForm projectId={projectId} buildings={buildings} /> : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Units"
          title="Units within buildings"
          description="Apartments, houses, shops, and other sellable or lettable spaces."
        />

        <Card className="p-0">
          {units.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No units have been recorded for this project.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Unit</TableHeaderCell>
                  <TableHeaderCell>Building</TableHeaderCell>
                  <TableHeaderCell>Type</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Bedrooms</TableHeaderCell>
                  <TableHeaderCell>Price</TableHeaderCell>
                  {canUpdate ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {units.map((unit) => (
                  <Fragment key={unit.id}>
                    <TableRow>
                      <TableCell className="font-medium text-slate-800">{unit.name}</TableCell>
                      <TableCell className="text-sm text-slate-600">{unit.building.name}</TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {UNIT_TYPE_LABELS[unit.unitType]}
                      </TableCell>
                      <TableCell>
                        <UnitStatusBadge status={unit.status} />
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {unit.bedrooms ?? "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {unit.priceAmount === null
                          ? "—"
                          : formatCurrencyFull(
                              decimalToNumber(unit.priceAmount) ?? 0,
                              unit.currency,
                            )}
                      </TableCell>
                      {canUpdate ? (
                        <TableCell className="text-right">
                          <DeleteUnitButton
                            projectId={projectId}
                            unitId={unit.id}
                            unitName={unit.name}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canUpdate ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={7}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Edit unit {unit.name}
                            </summary>
                            <div className="mt-3">
                              <EditUnitForm
                                projectId={projectId}
                                unit={unit}
                                buildings={buildings}
                              />
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      {canUpdate ? (
        <CreateAssetForm projectId={projectId} buildings={buildings} units={units} />
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Assets"
          title="Tracked assets"
          description="Equipment and infrastructure tracked against this project, optionally tied to a building or unit."
        />

        <Card className="p-0">
          {assets.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No assets have been recorded for this project.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Asset</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Quantity</TableHeaderCell>
                  <TableHeaderCell>Value</TableHeaderCell>
                  <TableHeaderCell>Location</TableHeaderCell>
                  {canUpdate ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {assets.map((asset) => (
                  <Fragment key={asset.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{asset.name}</p>
                        {asset.serialNumber ? (
                          <p className="text-xs text-slate-500">{asset.serialNumber}</p>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {ASSET_CATEGORY_LABELS[asset.category]}
                      </TableCell>
                      <TableCell>
                        <AssetStatusBadge status={asset.status} />
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {formatNumber(asset.quantity)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {asset.valueAmount === null
                          ? "—"
                          : formatCurrencyFull(
                              decimalToNumber(asset.valueAmount) ?? 0,
                              asset.currency,
                            )}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {assetLocation(asset)}
                      </TableCell>
                      {canUpdate ? (
                        <TableCell className="text-right">
                          <DeleteAssetButton
                            projectId={projectId}
                            assetId={asset.id}
                            assetName={asset.name}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canUpdate ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={7}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Edit {asset.name}
                            </summary>
                            <div className="mt-3">
                              <EditAssetForm
                                projectId={projectId}
                                asset={asset}
                                buildings={buildings}
                                units={units}
                              />
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>
    </div>
  );
}

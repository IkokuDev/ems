"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { REPORT_KINDS } from "@ems/domain";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import { REPORT_KIND_LABELS } from "@/lib/labels";
import type { ReportRecord, ReportTemplateRecord } from "@/lib/api";
import { EMPTY_ACTION_STATE } from "./action-state";
import type { ActionState } from "./action-state";
import {
  approveReportAction,
  createReportAction,
  createReportTemplateAction,
  deleteReportAction,
  deleteReportTemplateAction,
  setReportSharedAction,
  updateReportAction,
  updateReportTemplateAction,
} from "./actions";

/**
 * Report forms: reusable templates that define what a report should cover, and
 * the generated reports that record what it did cover.
 *
 * A template belongs to the organisation, so it is managed once and used across
 * the portfolio. A report belongs to a project, and moves through a lifecycle:
 * prepared as a draft, approved internally, then shared with the client. Every
 * write is authorised by the API against the caller's organisation role.
 */

/* ------------------------------------------------------------------ */
/* Report templates                                                    */
/* ------------------------------------------------------------------ */

function TemplateFields({ template }: { template?: ReportTemplateRecord }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Name" htmlFor="template-name" className="sm:col-span-2">
        <input
          id="template-name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={120}
          defaultValue={template?.name ?? ""}
          className={inputClass}
          placeholder="Weekly site report"
        />
      </Field>

      <Field label="Kind" htmlFor="template-kind">
        <select
          id="template-kind"
          name="kind"
          defaultValue={template?.kind ?? "WEEKLY"}
          className={selectClass}
        >
          {REPORT_KINDS.map((value) => (
            <option key={value} value={value}>
              {REPORT_KIND_LABELS[value]}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Active"
        htmlFor="template-active"
        hint="Inactive templates are hidden from the picker."
      >
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            id="template-active"
            name="isActive"
            type="checkbox"
            defaultChecked={template?.isActive ?? true}
            className="h-4 w-4 rounded border-slate-300"
          />
          Available for new reports
        </label>
      </Field>

      <Field
        label="Description"
        htmlFor="template-description"
        className="sm:col-span-2"
        hint="Optional: what this template is for."
      >
        <textarea
          id="template-description"
          name="description"
          rows={2}
          maxLength={500}
          defaultValue={template?.description ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Sections"
        htmlFor="template-sections"
        className="sm:col-span-2"
        hint="One section per line. These describe what the report should cover."
      >
        <textarea
          id="template-sections"
          name="sections"
          rows={4}
          defaultValue={template?.sections.join("\n") ?? ""}
          className={inputClass}
          placeholder={"Progress this period\nIssues and risks\nNext period"}
        />
      </Field>
    </div>
  );
}

export function AddReportTemplateForm() {
  const [state, formAction, pending] = useActionState(
    createReportTemplateAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">
        New report template
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <TemplateFields />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create template"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditReportTemplateForm({ template }: { template: ReportTemplateRecord }) {
  const [state, formAction, pending] = useActionState(
    updateReportTemplateAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="templateId" value={template.id} />
      <TemplateFields template={template} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save template"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteReportTemplateButton({ template }: { template: ReportTemplateRecord }) {
  const [state, formAction, pending] = useActionState(
    deleteReportTemplateAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="templateId" value={template.id} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Remove ${template.name}`}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Generated reports                                                   */
/* ------------------------------------------------------------------ */

function ReportFields({ report }: { report?: ReportRecord }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Title" htmlFor="report-title" className="sm:col-span-2">
        <input
          id="report-title"
          name="title"
          type="text"
          required
          minLength={2}
          maxLength={160}
          defaultValue={report?.title ?? ""}
          className={inputClass}
          placeholder="Weekly report — Block B superstructure"
        />
      </Field>

      <Field label="Kind" htmlFor="report-kind">
        <select
          id="report-kind"
          name="kind"
          defaultValue={report?.kind ?? "WEEKLY"}
          className={selectClass}
        >
          {REPORT_KINDS.map((value) => (
            <option key={value} value={value}>
              {REPORT_KIND_LABELS[value]}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Period"
        htmlFor="report-period"
        hint="A human label for the period, e.g. Week 42 · 12–18 Dec 2026."
      >
        <input
          id="report-period"
          name="periodLabel"
          type="text"
          required
          maxLength={120}
          defaultValue={report?.periodLabel ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Progress"
        htmlFor="report-progress"
        hint="Optional: physical progress at the period end, as a percentage."
      >
        <input
          id="report-progress"
          name="progressPercent"
          type="number"
          min={0}
          max={100}
          step="1"
          defaultValue={report?.progressPercent ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Summary"
        htmlFor="report-summary"
        className="sm:col-span-2"
        hint="What happened during the period."
      >
        <textarea
          id="report-summary"
          name="summary"
          rows={3}
          required
          maxLength={4000}
          defaultValue={report?.summary ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Highlights"
        htmlFor="report-highlights"
        className="sm:col-span-2"
        hint="One highlight per line. Shown as a list on the report."
      >
        <textarea
          id="report-highlights"
          name="highlights"
          rows={4}
          defaultValue={report?.highlights.join("\n") ?? ""}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function AddReportForm({
  projectId,
  templates,
}: {
  projectId: string;
  templates: ReportTemplateRecord[];
}) {
  const [state, formAction, pending] = useActionState(createReportAction, EMPTY_ACTION_STATE);

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">
        Prepare a report
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />

        <Field
          label="Template"
          htmlFor="report-template"
          hint="Optional: start from an organisation template."
        >
          <select id="report-template" name="templateId" className={selectClass} defaultValue="">
            <option value="">No template</option>
            {templates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name} · {REPORT_KIND_LABELS[template.kind]}
              </option>
            ))}
          </select>
        </Field>

        <ReportFields />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Preparing…" : "Prepare report"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditReportForm({ projectId, report }: { projectId: string; report: ReportRecord }) {
  const [state, formAction, pending] = useActionState(updateReportAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="reportId" value={report.id} />
      <ReportFields report={report} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save report"}
        </Button>
      </div>
    </form>
  );
}

/** A single-submit control that moves a report through its lifecycle. */
function ReportActionButton({
  action,
  projectId,
  reportId,
  label,
  busy,
  name,
  className,
  hidden,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  projectId: string;
  reportId: string;
  label: string;
  busy: string;
  name: string;
  className: string;
  hidden?: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(action, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="reportId" value={reportId} />
      {hidden
        ? Object.entries(hidden).map(([key, value]) => (
            <input key={key} type="hidden" name={key} value={value} />
          ))
        : null}
      <button
        type="submit"
        disabled={pending}
        aria-label={`${label} ${name}`}
        className={`text-xs font-medium hover:underline disabled:text-slate-400 ${className}`}
      >
        {pending ? busy : label}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function ApproveReportButton(props: { projectId: string; reportId: string; name: string }) {
  return (
    <ReportActionButton
      action={approveReportAction}
      label="Approve"
      busy="Approving…"
      className="text-emerald-700"
      {...props}
    />
  );
}

export function ShareReportButton(props: {
  projectId: string;
  reportId: string;
  name: string;
  shared: boolean;
}) {
  const { shared, ...rest } = props;
  return (
    <ReportActionButton
      action={setReportSharedAction}
      label={shared ? "Unshare" : "Share"}
      busy={shared ? "Withdrawing…" : "Sharing…"}
      className={shared ? "text-amber-700" : "text-brand-700"}
      hidden={{ shared: shared ? "false" : "true" }}
      {...rest}
    />
  );
}

export function DeleteReportButton(props: { projectId: string; reportId: string; name: string }) {
  return (
    <ReportActionButton
      action={deleteReportAction}
      label="Remove"
      busy="Removing…"
      className="text-rose-700"
      {...props}
    />
  );
}

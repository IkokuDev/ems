"use client";

import { useActionState, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@ems/ui";
import { DOCUMENT_CATEGORIES, DOCUMENT_STATUSES } from "@ems/domain";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import { DOCUMENT_CATEGORY_LABELS, DOCUMENT_STATUS_LABELS } from "@/lib/labels";
import type { DocumentRecord } from "@/lib/api";
import { EMPTY_ACTION_STATE } from "./action-state";
import type { ActionState } from "./action-state";
import {
  beginDocumentVersionUploadAction,
  createDocumentAction,
  decideDocumentAction,
  deleteDocumentAction,
  documentDownloadUrlAction,
  portalDocumentDownloadUrlAction,
  setDocumentSharedAction,
  updateDocumentAction,
} from "./actions";

/**
 * Document forms: registering a document, uploading its versions, recording an
 * approval decision, and sharing it with the client.
 *
 * A file never passes through the application server. The upload form first
 * asks the API to reserve a version and hand back a short-lived, bounded PUT,
 * then sends the bytes straight to storage — so the metadata is authorised
 * server-side while the bytes stay on the private path the API chose.
 */

/** A record a document may be filed against. */
export interface LinkOption {
  id: string;
  name: string;
}

export interface LinkedOptions {
  projectPhases: LinkOption[];
  projectUnits: LinkOption[];
  projectTasks: LinkOption[];
  stakeholders: LinkOption[];
}

const EMPTY_LINKED_OPTIONS: LinkedOptions = {
  projectPhases: [],
  projectUnits: [],
  projectTasks: [],
  stakeholders: [],
};

function LinkedSelect({
  name,
  label,
  hint,
  options,
  value,
  emptyLabel,
}: {
  name: string;
  label: string;
  hint?: string;
  options: LinkOption[];
  value?: string | null;
  emptyLabel: string;
}) {
  if (options.length === 0) {
    return null;
  }

  return (
    <Field label={label} htmlFor={`document-${name}`} hint={hint}>
      <select
        id={`document-${name}`}
        name={name}
        defaultValue={value ?? ""}
        className={selectClass}
      >
        <option value="">{emptyLabel}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
    </Field>
  );
}

function DocumentFields({
  document,
  options,
}: {
  document?: DocumentRecord;
  options: LinkedOptions;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Title" htmlFor="document-title" className="sm:col-span-2">
        <input
          id="document-title"
          name="title"
          type="text"
          required
          minLength={2}
          maxLength={200}
          defaultValue={document?.title ?? ""}
          className={inputClass}
          placeholder="Block B structural drawings"
        />
      </Field>

      <Field label="Category" htmlFor="document-category">
        <select
          id="document-category"
          name="category"
          defaultValue={document?.category ?? "OTHER"}
          className={selectClass}
        >
          {DOCUMENT_CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {DOCUMENT_CATEGORY_LABELS[value]}
            </option>
          ))}
        </select>
      </Field>

      {document ? (
        <Field
          label="Status"
          htmlFor="document-status"
          hint="A superseded or archived document can no longer be edited."
        >
          <select
            id="document-status"
            name="status"
            defaultValue={document.status}
            className={selectClass}
          >
            {DOCUMENT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {DOCUMENT_STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </Field>
      ) : null}

      <Field
        label="Expires on"
        htmlFor="document-expires"
        hint="Optional: the date a permit, certificate, or approval lapses."
      >
        <input
          id="document-expires"
          name="expiresOn"
          type="date"
          defaultValue={document?.expiresOn ? document.expiresOn.slice(0, 10) : ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Description"
        htmlFor="document-description"
        className="sm:col-span-2"
        hint="Optional: what this document records."
      >
        <textarea
          id="document-description"
          name="description"
          rows={2}
          maxLength={2000}
          defaultValue={document?.description ?? ""}
          className={inputClass}
        />
      </Field>

      <LinkedSelect
        name="projectPhaseId"
        label="Phase"
        options={options.projectPhases}
        value={document?.projectPhaseId}
        emptyLabel="Not tied to a phase"
      />
      <LinkedSelect
        name="unitId"
        label="Unit"
        options={options.projectUnits}
        value={document?.unitId}
        emptyLabel="Not tied to a unit"
      />
      <LinkedSelect
        name="taskId"
        label="Task"
        options={options.projectTasks}
        value={document?.taskId}
        emptyLabel="Not tied to a task"
      />
      <LinkedSelect
        name="stakeholderId"
        label="Client"
        options={options.stakeholders}
        value={document?.stakeholderId}
        emptyLabel="Not tied to a client"
      />
    </div>
  );
}

export function AddDocumentForm({
  projectId,
  options = EMPTY_LINKED_OPTIONS,
}: {
  projectId: string;
  options?: LinkedOptions;
}) {
  const [state, formAction, pending] = useActionState(createDocumentAction, EMPTY_ACTION_STATE);

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">
        Register a document
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />
        <DocumentFields options={options} />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Registering…" : "Register document"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditDocumentForm({
  projectId,
  document,
  options = EMPTY_LINKED_OPTIONS,
}: {
  projectId: string;
  document: DocumentRecord;
  options?: LinkedOptions;
}) {
  const [state, formAction, pending] = useActionState(updateDocumentAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="documentId" value={document.id} />
      <DocumentFields document={document} options={options} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save document"}
        </Button>
      </div>
    </form>
  );
}

/**
 * Upload a file as the document's next version. The version is reserved and
 * authorised by the API, then the browser sends the bytes straight to storage.
 */
export function UploadVersionForm({
  projectId,
  document,
}: {
  projectId: string;
  document: DocumentRecord;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ error?: string; success?: string }>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setMessage({ error: "Choose a file to upload." });
      return;
    }

    setPending(true);
    setMessage({});

    const ticket = await beginDocumentVersionUploadAction(document.id, projectId, {
      filename: file.name,
      contentType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      notes: notes.trim() === "" ? null : notes.trim(),
    });

    if (ticket.error || !ticket.url) {
      setPending(false);
      setMessage({ error: ticket.error ?? "The upload could not be started." });
      return;
    }

    try {
      const response = await fetch(ticket.url, {
        method: ticket.method ?? "PUT",
        headers: ticket.contentType ? { "content-type": ticket.contentType } : undefined,
        body: file,
      });
      if (!response.ok) {
        throw new Error(String(response.status));
      }
      setMessage({ success: `${file.name} uploaded.` });
      setFile(null);
      setNotes("");
    } catch {
      setMessage({
        error: "The file could not be sent to storage. The version was reserved — try again.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <Field
        label="New version"
        htmlFor={`document-file-${document.id}`}
        hint="PDF, image, Office file, CSV, or ZIP, up to 25 MB."
      >
        <input
          id={`document-file-${document.id}`}
          type="file"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className={inputClass}
        />
      </Field>

      <Field
        label="Version note"
        htmlFor={`document-notes-${document.id}`}
        hint="Optional: what changed in this version."
      >
        <input
          id={`document-notes-${document.id}`}
          type="text"
          maxLength={1000}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className={inputClass}
        />
      </Field>

      {message.error || message.success ? (
        <p
          role={message.error ? "alert" : "status"}
          className={`rounded-lg px-3 py-2 text-sm ${
            message.error ? "bg-rose-50 text-rose-800" : "bg-emerald-50 text-emerald-800"
          }`}
        >
          {message.error ?? message.success}
        </p>
      ) : null}

      <div>
        <Button type="submit" disabled={pending || !file}>
          {pending ? "Uploading…" : "Upload version"}
        </Button>
      </div>
    </form>
  );
}

/** Fetch a short-lived signed link for a staff-visible version, then open it. */
export function DownloadVersionButton({
  documentId,
  versionId,
  version,
  filename,
}: {
  documentId: string;
  versionId: string;
  version: number;
  filename: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setPending(true);
    setError(null);
    const ticket = await documentDownloadUrlAction(documentId, versionId);
    setPending(false);
    if (ticket.error || !ticket.url) {
      setError(ticket.error ?? "A download link could not be issued.");
      return;
    }
    window.location.assign(ticket.url);
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        aria-label={`Download version ${version} of ${filename}`}
        className="text-xs font-medium text-brand-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Preparing…" : `Download v${version}`}
      </button>
      {error ? <span className="text-xs text-rose-700">{error}</span> : null}
    </span>
  );
}

/** Fetch a signed link through the client's own portal relationship, then open it. */
export function PortalDocumentDownloadButton({
  projectId,
  documentId,
  versionId,
  version,
  filename,
}: {
  projectId: string;
  documentId: string;
  versionId: string;
  version: number;
  filename: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setPending(true);
    setError(null);
    const ticket = await portalDocumentDownloadUrlAction(projectId, documentId, versionId);
    setPending(false);
    if (ticket.error || !ticket.url) {
      setError(ticket.error ?? "A download link could not be issued.");
      return;
    }
    window.location.assign(ticket.url);
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        aria-label={`Download version ${version} of ${filename}`}
        className="text-xs font-medium text-brand-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Preparing…" : `Download v${version}`}
      </button>
      {error ? <span className="text-xs text-rose-700">{error}</span> : null}
    </span>
  );
}

/** Record an approval decision, optionally annotated. */
export function DocumentDecisionForm({
  projectId,
  document,
}: {
  projectId: string;
  document: DocumentRecord;
}) {
  const [state, formAction, pending] = useActionState(decideDocumentAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="documentId" value={document.id} />
      <Field
        label="Decision note"
        htmlFor={`document-decision-note-${document.id}`}
        hint="Optional: recorded with the decision."
      >
        <input
          id={`document-decision-note-${document.id}`}
          name="note"
          type="text"
          maxLength={1000}
          className={inputClass}
        />
      </Field>
      <FormMessage error={state.error} success={state.success} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="decision" value="APPROVED" disabled={pending}>
          {pending ? "Recording…" : "Approve"}
        </Button>
        <Button
          type="submit"
          name="decision"
          value="REJECTED"
          variant="secondary"
          disabled={pending}
        >
          Reject
        </Button>
      </div>
    </form>
  );
}

/** A single-submit control that moves a document through its lifecycle. */
function DocumentActionButton({
  action,
  projectId,
  documentId,
  label,
  busy,
  name,
  className,
  hidden,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  projectId: string;
  documentId: string;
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
      <input type="hidden" name="documentId" value={documentId} />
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

export function ShareDocumentButton(props: {
  projectId: string;
  documentId: string;
  name: string;
  shared: boolean;
}) {
  const { shared, ...rest } = props;
  return (
    <DocumentActionButton
      action={setDocumentSharedAction}
      label={shared ? "Unshare" : "Share"}
      busy={shared ? "Withdrawing…" : "Sharing…"}
      className={shared ? "text-amber-700" : "text-brand-700"}
      hidden={{ shared: shared ? "false" : "true" }}
      {...rest}
    />
  );
}

export function DeleteDocumentButton(props: {
  projectId: string;
  documentId: string;
  name: string;
}) {
  return (
    <DocumentActionButton
      action={deleteDocumentAction}
      label="Remove"
      busy="Removing…"
      className="text-rose-700"
      {...props}
    />
  );
}

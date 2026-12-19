/**
 * Shape shared by every live-mode form.
 *
 * It deliberately lives outside the `"use server"` module: a `"use server"`
 * file may only export async functions, so the state type and its initial value
 * are declared here and imported by both the action and the form component.
 */
export interface ActionState {
  error: string | null;
  success: string | null;
  /**
   * A value that is only ever shown once — currently the raw invitation token,
   * which the API stores as a hash and can never return again.
   */
  secret?: string;
}

export const EMPTY_ACTION_STATE: ActionState = { error: null, success: null };

/**
 * A presigned upload target returned to a document-version form.
 *
 * The file itself never passes through the application server: the form asks
 * the API to reserve a version, then sends the bytes straight to storage with
 * this bounded PUT. Documented here rather than in the `"use server"` module,
 * which may only export async functions.
 */
export interface DocumentUploadTicket {
  error: string | null;
  url: string | null;
  method: string | null;
  contentType: string | null;
}

/** A short-lived signed GET target for one version's file. */
export interface DocumentDownloadTicket {
  error: string | null;
  url: string | null;
}

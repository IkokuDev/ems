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

/**
 * Shared result shape for the sign-in server actions.
 *
 * It lives outside `actions.ts` because a `"use server"` module may only export
 * async functions, and `EMPTY_SIGN_IN_STATE` is a plain object.
 */
export interface SignInState {
  error: string | null;
}

export const EMPTY_SIGN_IN_STATE: SignInState = { error: null };

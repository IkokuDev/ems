import type { ReactNode } from "react";
import { cn } from "@ems/ui";

/**
 * Shared form primitives for the live-mode screens.
 *
 * Presentation-only pages do not use them; they exist so every live form is
 * built from the same controls and error styling.
 */

export const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition-colors placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-slate-50";

export const selectClass = inputClass;

export const labelClass = "text-sm font-medium text-slate-700";

export const hintClass = "text-xs text-slate-500";

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label className={labelClass} htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint ? <p className={hintClass}>{hint}</p> : null}
    </div>
  );
}

/** Renders the outcome of a form submission from a server action. */
export function FormMessage({
  error,
  success,
}: {
  error?: string | null;
  success?: string | null;
}) {
  if (!error && !success) {
    return null;
  }

  return (
    <p
      role={error ? "alert" : "status"}
      className={cn(
        "rounded-lg px-3 py-2 text-sm",
        error ? "bg-rose-50 text-rose-800" : "bg-emerald-50 text-emerald-800",
      )}
    >
      {error ?? success}
    </p>
  );
}

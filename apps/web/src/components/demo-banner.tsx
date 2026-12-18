import { cn } from "@ems/ui";

export type DemoBannerProps = {
  className?: string;
  message?: string;
};

/**
 * Visible notice shown wherever fictional demo data is rendered.
 * Rendered only when the app runs in presentation mode (see ADR 0003).
 */
export function DemoBanner({ className, message }: DemoBannerProps) {
  return (
    <div
      role="note"
      className={cn(
        "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900",
        className,
      )}
    >
      <strong className="font-semibold">Presentation mode.</strong>{" "}
      {message ?? "All projects, people, and figures shown are safe fictional demo data."}
    </div>
  );
}

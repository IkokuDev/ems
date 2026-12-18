import type { HTMLAttributes } from "react";
import { cn } from "./cn";

type ProgressTone = "brand" | "success" | "warning" | "danger";

export type ProgressBarProps = HTMLAttributes<HTMLDivElement> & {
  /** Completion percentage between 0 and 100. Values outside the range are clamped. */
  value: number;
  tone?: ProgressTone;
  label?: string;
};

const toneClasses: Record<ProgressTone, string> = {
  brand: "bg-brand-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-rose-500",
};

export function ProgressBar({
  value,
  tone = "brand",
  label,
  className,
  ...props
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div className={cn("flex flex-col gap-1", className)} {...props}>
      {label ? (
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>{label}</span>
          <span className="tabular-nums">{clamped}%</span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className={cn("h-full rounded-full transition-all", toneClasses[tone])}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

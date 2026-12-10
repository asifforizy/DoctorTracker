import type { ReactNode } from "react";
import { cn } from "@/components/ui";

interface StatCardProps {
  label: string;
  value: string | number;
  /** Muted helper line under the number. */
  hint?: ReactNode;
  icon?: ReactNode;
  /** Kept for callers that still pass a tone; colour is deliberately ignored
   * so a KPI row stays neutral and the accent stays rare. */
  tone?: string;
  loading?: boolean;
  className?: string;
}

/**
 * KPI card: muted 12px label, 28px semibold number, a small neutral
 * secondary line. 1px border, no shadow, no coloured fill.
 */
export const StatCard = ({
  label,
  value,
  hint,
  icon,
  loading = false,
  className,
}: StatCardProps) => (
  <div
    className={cn(
      "rounded-xl border border-line bg-surface p-5 transition-colors duration-150 hover:border-line-strong",
      className,
    )}
  >
    <div className="flex items-start justify-between gap-3">
      <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-faint">
        {label}
      </p>
      {icon ? (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-muted ring-1 ring-inset ring-line">
          {icon}
        </span>
      ) : null}
    </div>

    {loading ? (
      <div className="mt-3 h-7 w-20 animate-pulse rounded bg-slate-100" />
    ) : (
      <p className="mt-2 text-[28px] font-semibold leading-8 tracking-[-0.02em] text-ink">
        {value}
      </p>
    )}

    {hint ? (
      <p className="mt-1.5 text-[12.5px] leading-5 text-muted">{hint}</p>
    ) : null}
  </div>
);

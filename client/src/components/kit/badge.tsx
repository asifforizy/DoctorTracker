import type { ReactNode } from "react";
import { cn } from "@/components/ui";

type BadgeVariant = "soft" | "neutral" | "ok" | "warn" | "danger";

const variants: Record<BadgeVariant, string> = {
  /* Muted indigo: the accent, at low strength. */
  soft: "bg-accent-soft text-accent ring-accent/10",
  neutral: "bg-slate-100 text-slate-600 ring-slate-900/5",
  ok: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
  warn: "bg-amber-50 text-amber-700 ring-amber-600/10",
  danger: "bg-red-50 text-red-700 ring-red-600/10",
};

/** Small pill for a specialization, condition or status. */
export const Badge = ({
  children,
  variant = "soft",
  className,
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) => (
  <span
    className={cn(
      "inline-flex max-w-full items-center gap-1 truncate rounded-full px-2 py-0.5 text-[11px] font-medium leading-5 ring-1 ring-inset",
      variants[variant],
      className,
    )}
  >
    {children}
  </span>
);

/** A status dot with an optional label — the only place success/error
 * colour is allowed to appear outside toasts. */
export const StatusDot = ({
  tone = "ok",
  label,
}: {
  tone?: "ok" | "muted" | "danger";
  label?: string;
}) => (
  <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
    <span
      aria-hidden
      className={cn(
        "h-1.5 w-1.5 rounded-full",
        tone === "ok" && "bg-ok",
        tone === "muted" && "bg-faint",
        tone === "danger" && "bg-danger",
      )}
    />
    {label}
  </span>
);

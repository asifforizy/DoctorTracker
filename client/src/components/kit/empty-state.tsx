import type { ReactNode } from "react";

/** Centred, muted empty state with an optional single action. */
export const EmptyState = ({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) => (
  <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
    {icon ? (
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-50 text-faint ring-1 ring-inset ring-line">
        {icon}
      </span>
    ) : null}

    <p className="text-sm font-semibold text-ink">{title}</p>

    {description ? (
      <p className="mt-1 max-w-sm text-[13px] leading-5 text-muted">
        {description}
      </p>
    ) : null}

    {action ? <div className="mt-4">{action}</div> : null}
  </div>
);

/**
 * Loading placeholder shaped like a real list row, so the page does not
 * jump when the data arrives.
 */
export const SkeletonList = ({ rows = 6 }: { rows?: number }) => (
  <ul aria-hidden className="divide-y divide-line">
    {Array.from({ length: rows }).map((_, index) => (
      <li key={index} className="flex items-center gap-4 px-5 py-4">
        <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-slate-100" />
        <div className="min-w-0 flex-1 space-y-2">
          <div
            className="h-3.5 animate-pulse rounded bg-slate-100"
            style={{ width: `${38 + ((index * 13) % 30)}%` }}
          />
          <div
            className="h-3 animate-pulse rounded bg-slate-100/80"
            style={{ width: `${52 + ((index * 17) % 26)}%` }}
          />
        </div>
        <div className="hidden h-3 w-16 animate-pulse rounded bg-slate-100 md:block" />
      </li>
    ))}
  </ul>
);

import type { ReactNode } from "react";
import { cn } from "@/components/ui";

/**
 * The consistent page heading block: title, one-line description and the
 * page's primary action on the right.
 */
export const PageHeader = ({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) => (
  <div
    className={cn(
      "mb-6 flex flex-col gap-3 sm:mb-7 sm:flex-row sm:items-start sm:justify-between",
      className,
    )}
  >
    <div className="min-w-0">
      <h2 className="text-[22px] font-semibold leading-7 tracking-[-0.01em] text-ink sm:text-2xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-1 text-[13.5px] leading-5 text-muted">{description}</p>
      ) : null}
    </div>

    {action ? (
      <div className="flex shrink-0 items-center gap-2">{action}</div>
    ) : null}
  </div>
);

/** A bordered white surface used for toolbars, lists and chart cards. */
export const Surface = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={cn(
      "rounded-xl border border-line bg-surface",
      className,
    )}
  >
    {children}
  </div>
);

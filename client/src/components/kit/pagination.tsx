"use client";

import { ChevronRightIcon } from "@/components/icons";
import { cn } from "@/components/ui";

/** Up to 5 page buttons, with gaps for long ranges. */
const pageWindow = (page: number, totalPages: number): Array<number | "…"> => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set<number>([1, totalPages, page, page - 1, page + 1]);
  const sorted = [...pages]
    .filter((value) => value >= 1 && value <= totalPages)
    .sort((a, b) => a - b);

  const result: Array<number | "…"> = [];

  sorted.forEach((value, index) => {
    const previous = sorted[index - 1];

    if (previous !== undefined && value - previous > 1) {
      result.push("…");
    }

    result.push(value);
  });

  return result;
};

/**
 * Quiet footer pagination: 1px top border and centred controls, with the
 * record range as a small line above them. No chunky buttons.
 */
export const Pagination = ({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  onLimitChange,
  className,
}: {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  className?: string;
}) => {
  const safeTotalPages = Math.max(totalPages, 1);
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  const buttonClass =
    "flex h-8 min-w-8 items-center justify-center rounded-lg border border-transparent px-2 text-[13px] font-medium text-muted transition-colors duration-150 hover:border-line hover:bg-white hover:text-ink disabled:pointer-events-none disabled:opacity-40";

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 border-t border-line px-4 py-3 sm:px-5",
        className,
      )}
    >
      <p className="text-[12px] text-faint">
        {total === 0 ? "No records" : `Showing ${from}–${to} of ${total}`}
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className={cn(buttonClass, "gap-1 pr-2.5")}
        >
          <ChevronRightIcon className="h-3.5 w-3.5 rotate-180" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {pageWindow(page, safeTotalPages).map((entry, index) =>
          entry === "…" ? (
            <span
              key={`gap-${index}`}
              className="px-1 text-[13px] text-faint"
              aria-hidden
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === page ? "page" : undefined}
              className={cn(
                buttonClass,
                entry === page &&
                  "border-line bg-white font-semibold text-accent shadow-sm",
              )}
            >
              {entry}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= safeTotalPages}
          className={cn(buttonClass, "gap-1 pl-2.5")}
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRightIcon className="h-3.5 w-3.5" />
        </button>

        {onLimitChange ? (
          <label className="ml-3 hidden items-center gap-1.5 text-[12px] text-faint lg:flex">
            <span>Per page</span>
            <select
              value={limit}
              onChange={(event) => onLimitChange(Number(event.target.value))}
              className="rounded-md border border-line bg-white px-1.5 py-1 text-[12px] text-ink focus:border-accent focus:outline-none"
            >
              {[5, 10, 20, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
    </div>
  );
};

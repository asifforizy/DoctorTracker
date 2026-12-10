"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRightIcon } from "@/components/icons";
import { cn } from "@/components/ui";

interface ListRowProps {
  /** Row destination, or omit and provide `onActivate` instead. */
  href?: string;
  onActivate?: () => void;
  /** Human label used for the link's accessible name. */
  label: string;
  leading?: ReactNode;
  title: ReactNode;
  badges?: ReactNode;
  /** Muted meta line under the title, e.g. "Hospital · Phone · Email". */
  meta?: ReactNode;
  /** Far-right meta such as "Joined Mar 2024". Hidden on small screens. */
  trailingText?: ReactNode;
  /** Icon actions revealed on hover / focus. Must stopPropagation. */
  actions?: ReactNode;
}

/**
 * One record in a list.
 *
 * A single `<Link>` is stretched across the row so the whole surface is
 * clickable and keyboard-focusable, while the real content and the action
 * buttons sit above it. That keeps the markup valid (no buttons inside an
 * anchor) and means an action click never navigates.
 */
export const ListRow = ({
  href,
  onActivate,
  label,
  leading,
  title,
  badges,
  meta,
  trailingText,
  actions,
}: ListRowProps) => (
  <li
    className={cn(
      "group relative flex items-center gap-3 px-4 py-3.5 transition-colors duration-150",
      "hover:bg-row-hover focus-within:bg-row-hover sm:gap-4 sm:px-5",
    )}
  >
    {href ? (
      <Link
        href={href}
        aria-label={label}
        className="absolute inset-0 z-0 rounded-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
      />
    ) : (
      <button
        type="button"
        onClick={onActivate}
        aria-label={label}
        className="absolute inset-0 z-0 cursor-pointer rounded-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
      />
    )}

    {leading ? (
      <span className="pointer-events-none relative z-[1] shrink-0">
        {leading}
      </span>
    ) : null}

    <div className="pointer-events-none relative z-[1] min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="truncate text-[15px] font-semibold leading-5 text-ink">
          {title}
        </span>
        {badges}
      </div>

      {meta ? (
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] leading-5 text-muted">
          {meta}
        </div>
      ) : null}
    </div>

    <div className="relative z-[1] flex shrink-0 items-center gap-2">
      {actions ? (
        <div className="pointer-events-auto flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 max-sm:opacity-100">
          {actions}
        </div>
      ) : null}

      {trailingText ? (
        <span className="pointer-events-none relative hidden shrink-0 text-[13px] text-faint md:block">
          {trailingText}
        </span>
      ) : null}

      <ChevronRightIcon className="pointer-events-none relative h-4 w-4 shrink-0 text-faint transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-muted" />
    </div>
  </li>
);

/** An icon-only row action; stops the row's link from firing. */
export const RowAction = ({
  onClick,
  label,
  icon,
  tone = "neutral",
}: {
  onClick: () => void;
  label: string;
  icon: ReactNode;
  tone?: "neutral" | "danger";
}) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={(event) => {
      event.preventDefault();
      event.stopPropagation();
      onClick();
    }}
    className={cn(
      "relative z-[2] flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-150",
      tone === "danger"
        ? "text-slate-400 hover:bg-red-50 hover:text-danger"
        : "text-slate-400 hover:bg-slate-100 hover:text-ink",
    )}
  >
    {icon}
  </button>
);

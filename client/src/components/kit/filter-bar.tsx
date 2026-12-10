"use client";

import { useId, useState, type ReactNode } from "react";
import { SearchIcon } from "@/components/icons";
import { cn } from "@/components/ui";

/** Compact labelled control used inside the filter toolbar. */
export const FilterField = ({
  label,
  htmlFor,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) => (
  <div className={cn("flex min-w-0 flex-col gap-1", className)}>
    <label
      htmlFor={htmlFor}
      className="text-[11px] font-medium uppercase tracking-[0.04em] text-faint"
    >
      {label}
    </label>
    {children}
  </div>
);

const controlClass =
  "h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-[13px] text-ink outline-none transition-colors duration-150 placeholder:text-slate-400 hover:border-line-strong focus:border-accent focus:ring-2 focus:ring-accent/10";

export const FilterInput = ({
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  min,
  max,
}: {
  name: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  min?: number;
  max?: number;
}) => (
  <input
    id={name}
    name={name}
    type={type}
    value={value}
    placeholder={placeholder}
    min={min}
    max={max}
    onChange={(event) => onChange(event.target.value)}
    className={controlClass}
  />
);

export const FilterSelect = ({
  name,
  value,
  onChange,
  options,
  placeholder,
}: {
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
}) => (
  <select
    id={name}
    name={name}
    value={value}
    onChange={(event) => onChange(event.target.value)}
    className={cn(controlClass, "cursor-pointer")}
  >
    {placeholder ? <option value="">{placeholder}</option> : null}
    {options.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
);

/**
 * Filter toolbar inside a bordered card.
 *
 * Desktop: the search field takes the top row on its own, so it is never
 * squeezed by five or six dropdowns, and the filters share the row beneath.
 * Mobile: everything collapses behind a "Filters" button.
 */
export const FilterBar = ({
  searchValue,
  onSearchChange,
  searchPlaceholder,
  children,
  onClear,
  hasActiveFilters,
}: {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  children: ReactNode;
  onClear: () => void;
  hasActiveFilters: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const searchId = useId();

  return (
    <div className="rounded-xl border border-line bg-surface p-3 sm:p-4">
      <div className="flex flex-col gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <label
            htmlFor={searchId}
            className="text-[11px] font-medium uppercase tracking-[0.04em] text-faint"
          >
            Search
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              id={searchId}
              type="search"
              value={searchValue}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={searchPlaceholder}
              className={cn(controlClass, "pl-8")}
            />
          </div>
        </div>

        {/* Filters: a wrapping row on md+, a 2-up grid behind a toggle below. */}
        <div
          className={cn(
            "items-end gap-2.5 md:flex md:flex-wrap",
            open ? "grid grid-cols-2" : "hidden",
          )}
        >
          {children}

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onClear}
              className="h-9 self-end rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors duration-150 hover:bg-slate-100 hover:text-ink"
            >
              Clear filters
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            className="h-9 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink transition-colors duration-150 hover:bg-slate-50"
          >
            {open ? "Hide filters" : "Filters"}
          </button>

          {/* Keep "clear" reachable when the panel is collapsed. */}
          {hasActiveFilters && !open ? (
            <button
              type="button"
              onClick={onClear}
              className="h-9 rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors duration-150 hover:bg-slate-100 hover:text-ink"
            >
              Clear
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};

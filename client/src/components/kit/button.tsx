"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { PlusIcon } from "@/components/icons";
import { Spinner, cn } from "@/components/ui";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-white hover:bg-accent-hover focus-visible:outline-accent disabled:bg-accent/50",
  secondary:
    "border border-line bg-surface text-ink hover:bg-slate-50 focus-visible:outline-accent disabled:opacity-50",
  ghost:
    "text-muted hover:bg-slate-100 hover:text-ink focus-visible:outline-accent disabled:opacity-50",
  danger:
    "text-danger hover:bg-red-50 focus-visible:outline-danger disabled:opacity-50",
};

interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  icon?: ReactNode;
}

/** 40px, 8px radius button for page headers and toolbars. */
export const ActionButton = ({
  variant = "primary",
  loading = false,
  icon,
  className,
  children,
  disabled,
  ...props
}: ActionButtonProps) => (
  <button
    {...props}
    disabled={disabled || loading}
    className={cn(
      "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-3.5 text-[13px] font-semibold transition-colors duration-150",
      variants[variant],
      className,
    )}
  >
    {loading ? <Spinner className="h-4 w-4" /> : icon}
    {children}
  </button>
);

/** The canonical "+ Add …" primary action. */
export const AddButton = ({
  label,
  onClick,
  loading,
}: {
  label: string;
  onClick: () => void;
  loading?: boolean;
}) => (
  <ActionButton
    onClick={onClick}
    loading={loading}
    icon={<PlusIcon className="h-4 w-4" />}
  >
    {label}
  </ActionButton>
);

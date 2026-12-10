import { cn } from "@/components/ui";

const sizes = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-10 w-10 text-xs",
  lg: "h-14 w-14 text-base",
} as const;

/** Honorifics that would otherwise eat the first initial ("Dr. Ayesha" → "DA"). */
const TITLES = new Set(["dr", "dr.", "mr", "mr.", "mrs", "mrs.", "ms", "ms.", "prof", "prof."]);

/** Up to two initials; falls back to "?" for an empty name. */
export const initialsOf = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const parts = words.filter(
    (word, index) => !(index === 0 && TITLES.has(word.toLowerCase())),
  );

  if (parts.length === 0) {
    return words[0]?.[0]?.toUpperCase() ?? "?";
  }

  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";

  return (first + last).toUpperCase();
};

/**
 * Initials avatar. Deliberately grey: a coloured avatar per row would
 * fight the single-accent rule, so the tint stays neutral in the shell
 * and inherits the accent only where a record is the page's subject.
 */
export const Avatar = ({
  name,
  size = "md",
  tone = "neutral",
  className,
}: {
  name: string;
  size?: keyof typeof sizes;
  tone?: "neutral" | "accent";
  className?: string;
}) => (
  <span
    aria-hidden
    className={cn(
      "inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-1 ring-inset",
      sizes[size],
      tone === "accent"
        ? "bg-accent-soft text-accent ring-accent/15"
        : "bg-slate-100 text-slate-600 ring-slate-900/5",
      className,
    )}
  >
    {initialsOf(name)}
  </span>
);

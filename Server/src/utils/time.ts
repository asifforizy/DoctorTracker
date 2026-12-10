const UNIT_TO_MS: Record<string, number> = {
  ms: 1,
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
};

/**
 * Converts a duration string such as "15m", "30d" or "900" into milliseconds.
 */
export const parseDurationMs = (value: string): number => {
  const match = /^(\d+(?:\.\d+)?)\s*(ms|s|m|h|d|w)?$/i.exec(value.trim());

  if (!match?.[1]) {
    return 0;
  }

  const amount = Number(match[1]);
  const unit = (match[2] ?? "ms").toLowerCase();

  return Math.floor(amount * (UNIT_TO_MS[unit] ?? 1));
};

export const addMinutes = (minutes: number): Date =>
  new Date(Date.now() + minutes * 60 * 1000);

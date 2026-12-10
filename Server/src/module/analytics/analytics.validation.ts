import { z } from "zod";

export const analyticsQuerySchema = z.object({
  /** Number of days to include in the daily registration chart. */
  days: z.coerce.number().int().min(7).max(90).optional(),
  /** How many doctors to return in the "busiest doctors" list. */
  top: z.coerce.number().int().min(3).max(20).optional(),
});

export type AnalyticsQuery = z.infer<typeof analyticsQuerySchema>;

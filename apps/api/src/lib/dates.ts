/**
 * Parse a period string (e.g. '7d', '30d', '3m', '6m', '12m') into a Date.
 * Returns undefined if the period is not recognized.
 */
export function parsePeriodToDate(period: string): Date | undefined {
  const since = new Date();
  switch (period) {
    case '7d': since.setDate(since.getDate() - 7); break;
    case '30d': since.setDate(since.getDate() - 30); break;
    case '3m': since.setMonth(since.getMonth() - 3); break;
    case '6m': since.setMonth(since.getMonth() - 6); break;
    case '12m': since.setFullYear(since.getFullYear() - 1); break;
    default: return undefined;
  }
  since.setHours(0, 0, 0, 0);
  return since;
}

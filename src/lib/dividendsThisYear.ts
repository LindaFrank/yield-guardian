import type { Stock } from '@/types/portfolio';

type SharesMap = Record<string, number | null | undefined>;

/**
 * Dividends these shares paid from January 1 through `now`,
 * as if the current share counts had been held all year.
 */
export function paidThisYearIfHeldAllYear(stocks: Stock[], sharesMap: SharesMap, now: Date = new Date()): number {
  const year = now.getFullYear();
  let total = 0;
  for (const s of stocks) {
    const shares = sharesMap[s.ticker] ?? 0;
    if (!shares) continue;
    for (const p of s.dividendHistory ?? []) {
      const d = new Date(p.date);
      if (d.getFullYear() === year && d.getTime() <= now.getTime()) {
        total += p.amount * shares;
      }
    }
  }
  return total;
}

/** Share of the calendar year still ahead of `now` (0 to 1). */
export function fractionOfYearRemaining(now: Date = new Date()): number {
  const start = new Date(now.getFullYear(), 0, 1).getTime();
  const end = new Date(now.getFullYear() + 1, 0, 1).getTime();
  return Math.min(1, Math.max(0, (end - now.getTime()) / (end - start)));
}

/**
 * Estimated dividends between `now` and December 31 for shares bought today:
 * a full year's expected dividends times the share of the year that is left.
 * Same rule as the "rest of year" figures shown with alternatives.
 */
export function restOfYearIfBoughtToday(stocks: Stock[], sharesMap: SharesMap, now: Date = new Date()): number {
  const annual = stocks.reduce((sum, s) => sum + s.annualDividend * (sharesMap[s.ticker] ?? 0), 0);
  return annual * fractionOfYearRemaining(now);
}

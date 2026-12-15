import type { Stock } from '@/types/portfolio';

/** A stock earns the BUY flag when its price is no more than this far above its 52-week low. */
export const BUY_FLAG_MAX_ABOVE_52_WEEK_LOW = 10;

type BuyFlagStock = Pick<Stock, 'currentPrice' | 'yearLow'>;

/** True when the current price is at, below, or within $10 above the 52-week low. */
export function isNear52WeekLow(stock: BuyFlagStock): boolean {
  const { currentPrice, yearLow } = stock;
  return (
    Number.isFinite(currentPrice) &&
    currentPrice > 0 &&
    typeof yearLow === 'number' &&
    Number.isFinite(yearLow) &&
    yearLow > 0 &&
    currentPrice <= yearLow + BUY_FLAG_MAX_ABOVE_52_WEEK_LOW
  );
}

/** Comparator: flagged stocks first; returns 0 when both have the same flag state. */
export function compareBuyFlagFirst(a: BuyFlagStock, b: BuyFlagStock): number {
  return Number(isNear52WeekLow(b)) - Number(isNear52WeekLow(a));
}

/** Stable, non-mutating sort that keeps each strategy's ordering inside the two flag groups. */
export function sortBuyFlagFirst<T extends { stock: BuyFlagStock }>(rows: T[]): T[] {
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => compareBuyFlagFirst(a.row.stock, b.row.stock) || a.index - b.index)
    .map(({ row }) => row);
}

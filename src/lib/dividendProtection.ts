import type { Stock, DividendPayment } from '@/types/portfolio';
import type { PricePoint } from './priceHistory';

export const DIVIDEND_RISK_CAVEAT = 'A high dividend does not protect the value of your shares. The price of any stock shown here, including suggested alternatives, can fall, and that fall can be larger than the dividends you receive. Past results do not predict future prices.';
export type ProtectionStatus = 'steadier' | 'risk' | 'unverified';
export interface HistoricalReturn {
  startDate: string;
  endDate: string;
  startPrice: number;
  endPrice: number;
  dividends: number;
  percent: number;
}
export interface DividendProtection {
  sixMonth: HistoricalReturn | null;
  twelveMonth: HistoricalReturn | null;
  status: ProtectionStatus;
}

/** Calendar-month boundary, clamped for month ends and leap years. */
export function monthsBefore(date: string, months: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d.toISOString().slice(0, 10);
}

/** Historical, non-reinvested return. Dividend dates are the feed's ex-dividend dates. */
export function historicalReturn(points: PricePoint[], dividends: DividendPayment[], months: number, asOf: string): HistoricalReturn | null {
  const valid = points.filter(p => /^\d{4}-\d{2}-\d{2}$/.test(p.date) && p.date <= asOf && Number.isFinite(p.close) && p.close > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const end = valid[valid.length - 1];
  if (!end || Date.parse(asOf) - Date.parse(end.date) > 7 * 86400000) return null;
  const boundary = monthsBefore(end.date, months);
  // Last close on/before the anniversary, allowing holidays/weekends but not missing months.
  const start = valid.filter(p => p.date <= boundary).pop();
  if (!start || Date.parse(boundary) - Date.parse(start.date) > 7 * 86400000) return null;
  const inWindow = dividends.filter(d => d.date > start.date && d.date <= end.date);
  if (!inWindow.length || inWindow.some(d => !Number.isFinite(d.amount) || d.amount < 0)) return null;
  const cash = inWindow.reduce((sum, d) => sum + d.amount, 0);
  return { startDate: start.date, endDate: end.date, startPrice: start.close, endPrice: end.close, dividends: cash,
    percent: ((end.close - start.close + cash) / start.close) * 100 };
}

export function checkDividendProtection(stock: Stock, points: PricePoint[] | undefined, asOf = stock.priceDate ?? new Date().toISOString().slice(0, 10)): DividendProtection {
  const sixMonth = historicalReturn(points ?? [], stock.dividendHistory, 6, asOf);
  const twelveMonth = historicalReturn(points ?? [], stock.dividendHistory, 12, asOf);
  const failed = [sixMonth, twelveMonth].some(r => r !== null && r.percent <= 0);
  return { sixMonth, twelveMonth, status: failed ? 'risk' : sixMonth && twelveMonth ? 'steadier' : 'unverified' };
}

export function protectionStatus(stock: Pick<Stock, 'protection'>): ProtectionStatus {
  return stock.protection?.status ?? 'unverified';
}
export function compareProtectionFirst(a: Pick<Stock, 'protection'>, b: Pick<Stock, 'protection'>): number {
  return Number(protectionStatus(b) === 'steadier') - Number(protectionStatus(a) === 'steadier');
}
export function sortProtectionFirst<T extends { stock: Stock }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => compareProtectionFirst(a.stock, b.stock));
}
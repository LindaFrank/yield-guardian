import { describe, expect, it, vi, afterEach } from 'vitest';
import { checkDividendProtection, historicalReturn, monthsBefore, sortProtectionFirst } from './dividendProtection';
import { suggestReplacements } from './portfolioUtils';
import { yieldTargetMatches } from './yieldTargetMatches';
import type { Stock } from '@/types/portfolio';

const points = [
  { date: '2025-12-18', close: 20 },
  { date: '2026-06-18', close: 20 },
  { date: '2026-12-18', close: 18 },
];
const stock = (amount = 1.25): Stock => ({ ticker: 'TEST', name: 'Test', sector: 'Test',
  currentPrice: 18, annualDividend: amount * 4, currentYield: amount * 4 / 18 * 100,
  priceDate: '2026-12-18', yearLow: 17,
  dividendHistory: ['2026-09-18', '2026-12-18', '2026-03-18', '2026-06-18', '2025-03-18', '2025-06-18', '2025-09-18', '2025-12-18', '2024-03-18', '2024-06-18', '2024-09-18', '2024-12-18'].map(date => ({ date, amount })) });
afterEach(() => vi.useRealTimers());

describe('historical dividend protection', () => {
  it('counts a $20 to $18 decline plus $2.50 dividends as +2.5% over six months', () => {
    expect(historicalReturn(points, stock().dividendHistory, 6, '2026-12-18')?.percent).toBe(2.5);
  });
  it('warns when a $2 decline exceeds $1.50 dividends', () => {
    const result = checkDividendProtection(stock(0.75), points);
    expect(result.sixMonth?.percent).toBe(-2.5);
    expect(result.status).toBe('risk');
  });
  it('requires positive returns on BOTH periods, even when the twelve-month result is positive', () => {
    const result = checkDividendProtection(stock(0.75), points);
    expect(result.twelveMonth?.percent).toBe(5);
    expect(result.status).toBe('risk');
  });
  it('requires positive returns on BOTH periods, even when the six-month result is positive', () => {
    const result = checkDividendProtection(stock(0.75), [{ date: '2025-12-18', close: 25 }, { date: '2026-06-18', close: 18 }, points[2]]);
    expect(result.sixMonth?.percent).toBeGreaterThan(0);
    expect(result.twelveMonth?.percent).toBeLessThan(0);
    expect(result.status).toBe('risk');
  });
  it('does not treat break-even as positive', () => {
    expect(checkDividendProtection(stock(1), points).status).toBe('risk');
  });
  it('marks missing twelve-month coverage as unverified, never steadier', () => {
    expect(checkDividendProtection(stock(), points.slice(1)).status).toBe('unverified');
    expect(checkDividendProtection(stock(), undefined).status).toBe('unverified');
  });
  it('excludes future dividends and the dividend on the starting ex-date', () => {
    const payments = [...stock().dividendHistory, { date: '2026-12-31', amount: 999 }];
    expect(historicalReturn([...points].reverse(), payments, 6, '2026-12-18')?.dividends).toBe(2.5);
  });
  it('allows a weekend anniversary but refuses a month of missing start data', () => {
    const weekend = [{ date: '2025-12-19', close: 20 }, { date: '2026-12-21', close: 18 }];
    expect(historicalReturn(weekend, stock().dividendHistory, 12, '2026-12-21')).not.toBeNull();
    expect(historicalReturn([{ date: '2025-11-01', close: 20 }, points[2]], stock().dividendHistory, 12, '2026-12-18')).toBeNull();
  });
  it('does not label old end prices verified', () => {
    expect(historicalReturn(points, stock().dividendHistory, 12, '2026-12-28')).toBeNull();
  });
  it('clamps leap-day and month-end anniversaries', () => {
    expect(monthsBefore('2024-02-29', 12)).toBe('2023-02-28');
    expect(monthsBefore('2026-08-31', 6)).toBe('2026-02-28');
  });
});

describe('protection-first alternatives', () => {
  it('puts a steadier stock before a near-low high yielder, retaining the risk stock on both suggestion paths', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-21T12:00:00Z'));
    const steady = { ...stock(), ticker: 'STEADY', yearLow: 10, protection: checkDividendProtection(stock(), points) };
    const risk = { ...stock(2), ticker: 'RISK', protection: checkDividendProtection(stock(2), [{ date: '2025-12-18', close: 35 }, points[1], points[2]]) };
    const rows = sortProtectionFirst([{ stock: risk }, { stock: steady }]);
    expect(rows.map(r => r.stock.ticker)).toEqual(['STEADY', 'RISK']);
    expect(suggestReplacements({ ...stock(), ticker: 'OLD' }, [risk, steady], 5, ['OLD']).map(c => c.stock.ticker)).toEqual(['STEADY', 'RISK']);
    expect(yieldTargetMatches([risk, steady], 5).map(c => c.stock.ticker)).toEqual(['STEADY', 'RISK']);
  });
  it('keeps a risk group visible even when five steady alternatives exist', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-21T12:00:00Z'));
    const steady = Array.from({ length: 6 }, (_, i) => ({ ...stock(), ticker: `S${i}`, protection: checkDividendProtection(stock(), points) }));
    const risk = { ...stock(0.75), ticker: 'RISK', protection: checkDividendProtection(stock(0.75), points) };
    const pool = [...steady, risk];
    expect(yieldTargetMatches(pool, 5).map(c => c.stock.ticker)).toEqual(['S0', 'S1', 'S2', 'S3', 'S4', 'RISK']);
    expect(suggestReplacements({ ...stock(), ticker: 'OLD' }, pool, 5, []).map(c => c.stock.ticker)).toEqual(['S0', 'S1', 'S2', 'S3', 'S4', 'RISK']);
  });
});
import { describe, it, expect } from 'vitest';
import { paidThisYearIfHeldAllYear, restOfYearIfBoughtToday } from './dividendsThisYear';
import type { Stock } from '@/types/portfolio';

const stock: Stock = {
  ticker: 'AAA',
  name: 'AAA',
  sector: 'x',
  currentPrice: 10,
  annualDividend: 3.65,
  currentYield: 36.5,
  dividendHistory: [
    { date: '2025-12-15', amount: 1 },
    { date: '2026-03-15', amount: 1 },
    { date: '2026-09-15', amount: 1 },
    { date: '2026-12-20', amount: 1 },
  ],
};
const now = new Date(2026, 11, 1); // Dec 1 2026

describe('dividends this year', () => {
  it('held all year: counts only this year\'s payments already made, times shares', () => {
    expect(paidThisYearIfHeldAllYear([stock], { AAA: 10 }, now)).toBe(20);
  });

  it('bought today: a full year of dividends times the part of the year left', () => {
    // 31 of 365 days remain on Dec 1; 3.65 x 10 shares x 31/365 = 3.10
    expect(restOfYearIfBoughtToday([stock], { AAA: 10 }, now)).toBeCloseTo(3.1, 6);
  });

  it('bought today is zero with no shares', () => {
    expect(restOfYearIfBoughtToday([stock], {}, now)).toBe(0);
  });
  it('counts December 31 in the shared rest-of-year estimate', () => {
    expect(restOfYearIfBoughtToday([stock], { AAA: 10 }, new Date(2026, 11, 31))).toBeCloseTo(0.1, 6);
  });
});

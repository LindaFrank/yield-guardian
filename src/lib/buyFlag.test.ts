import { describe, expect, it } from 'vitest';
import type { Stock } from '@/types/portfolio';
import { isNear52WeekLow, sortBuyFlagFirst } from './buyFlag';

const stock = (ticker: string, currentPrice: number, yearLow?: number): Stock => ({
  ticker,
  name: ticker,
  sector: 'Test',
  currentPrice,
  annualDividend: 1,
  dividendHistory: [],
  currentYield: (1 / currentPrice) * 100,
  yearLow,
});

describe('52-week-low BUY flag', () => {
  it('flags a price at the 52-week low', () => {
    expect(isNear52WeekLow(stock('ATLOW', 40, 40))).toBe(true);
  });

  it('flags a price exactly $1 above the 52-week low', () => {
    expect(isNear52WeekLow(stock('ATONE', 41, 40))).toBe(true);
  });

  it('does not flag a price more than $1 above the 52-week low', () => {
    expect(isNear52WeekLow(stock('ABOVE', 41.01, 40))).toBe(false);
  });

  it('no longer flags a price $2 above the low under the former $10 rule', () => {
    expect(isNear52WeekLow(stock('OLD-FLAG', 19, 17))).toBe(false);
  });

  it('flags a new low below the previously reported 52-week low', () => {
    expect(isNear52WeekLow(stock('NEWLOW', 39, 40))).toBe(true);
  });

  it('does not guess when the 52-week low is missing or invalid', () => {
    expect(isNear52WeekLow(stock('UNKNOWN', 40))).toBe(false);
    expect(isNear52WeekLow(stock('ZERO', 40, 0))).toBe(false);
  });

  it('puts flagged alternatives first without changing the order within either group', () => {
    const rows = [
      { stock: stock('HIGH-A', 80, 60) },
      { stock: stock('FLAG-A', 41, 40) },
      { stock: stock('HIGH-B', 71, 60) },
      { stock: stock('FLAG-B', 40.5, 40) },
    ];
    expect(sortBuyFlagFirst(rows).map((row) => row.stock.ticker)).toEqual([
      'FLAG-A',
      'FLAG-B',
      'HIGH-A',
      'HIGH-B',
    ]);
    expect(rows.map((row) => row.stock.ticker)).toEqual(['HIGH-A', 'FLAG-A', 'HIGH-B', 'FLAG-B']);
  });

  it('puts a flagged purchase first in the Conservative plan\'s Buy list', () => {
    // The plan lists what it buys in yield order; the flagged one must still come first.
    const purchases = [
      { stock: stock('HIGH', 50, 20), shares: 62 },
      { stock: stock('STWD', 16, 15), shares: 1 },
    ];
    expect(sortBuyFlagFirst(purchases).map((p) => p.stock.ticker)).toEqual(['STWD', 'HIGH']);
  });
});

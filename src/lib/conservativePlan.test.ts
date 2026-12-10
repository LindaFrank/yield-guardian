import { describe, expect, it } from 'vitest';
import { buildConservativePlan, type ConservativePlanInput } from './conservativePlan';
import { optimizeReplacement, toOptimizerCandidates } from './optimizer';
import type { Stock } from '@/types/portfolio';

const stock = (ticker: string, price: number, dividend: number): Stock => ({
  ticker,
  name: ticker,
  sector: 'Test',
  currentPrice: price,
  annualDividend: dividend,
  dividendHistory: [],
  currentYield: (dividend / price) * 100,
});

// Portfolio: 100 X @ $60 paying $1.80 (3%) + 100 Y @ $40 paying $1.80 (4.5%)
// = $10,000 paying $360 (3.6%). A 5% target needs $500, so $140 more.
const X = stock('X', 60, 1.8);
const Y = stock('Y', 40, 1.8);
const Z = stock('Z', 20, 2); // 10% alternative
const W = stock('W', 25, 2); // 8% alternative

const base = (over: Partial<ConservativePlanInput> = {}): ConservativePlanInput => ({
  underperformers: [
    { stock: Y, sharesHeld: 100 },
    { stock: X, sharesHeld: 100 },
  ],
  alternatives: [Z],
  targetYield: 0.05,
  portfolioValue: 10000,
  portfolioIncome: 360,
  diversify: false,
  ...over,
});

describe('coordinated Conservative plan', () => {
  for (const diversify of [false, true]) {
    it(`handles 100 distinct holdings with Force diversification ${diversify ? 'on' : 'off'}`, () => {
      const holdings = Array.from({ length: 100 }, (_, i) => ({
        stock: stock(`H${i}`, 100, 3),
        sharesHeld: 100,
      }));
      const alternatives = Array.from({ length: 5 }, (_, i) => stock(`ALT${i}`, 20, 2 - i * 0.1));
      const plan = buildConservativePlan({
        underperformers: holdings,
        alternatives,
        targetYield: 0.05,
        portfolioValue: 1000000,
        portfolioIncome: 30000,
        diversify,
      });
      expect(holdings).toHaveLength(100);
      expect(plan.status).toBe('ok');
      expect(plan.incomeAfter).toBeGreaterThanOrEqual(50000);
      expect(plan.totalCost).toBeLessThanOrEqual(plan.proceeds);
      expect(plan.sales.every((sale) => sale.sharesSold <= 100)).toBe(true);
      expect(plan.sales.reduce((sum, sale) => sum + sale.sharesSold, 0)).toBe(plan.totalSharesSold);
      expect(plan.incomeAfter).toBeCloseTo(30000 - plan.sales.reduce((sum, sale) => sum + sale.incomeLost, 0) + plan.purchases.reduce((sum, purchase) => sum + purchase.income, 0), 6);
      if (diversify) {
        expect(plan.purchases).toHaveLength(5);
        expect(plan.purchases.every((purchase) => purchase.shares >= 1)).toBe(true);
      } else {
        expect(plan.totalSharesSold).toBe(2858);
      }
    }, 30000);
  }

  it('sells the fewest shares that reach the portfolio target and leaves the rest alone', () => {
    // Each X share sold buys 3 Z: +$6.00 − $1.80 = +$4.20. 34 shares → +$142.80 (33 → $138.60, short).
    const plan = buildConservativePlan(base());
    expect(plan.status).toBe('ok');
    expect(plan.totalSharesSold).toBe(34);
    expect(plan.sales).toHaveLength(1);
    expect(plan.sales[0].stock.ticker).toBe('X');
    expect(plan.purchases).toEqual([expect.objectContaining({ shares: 102, cost: 2040 })]);
    expect(plan.incomeAfter).toBeCloseTo(502.8, 6);
    expect(plan.yieldAfter).toBeGreaterThanOrEqual(0.05);
  });

  it('draws on a second underperformer only when the first cannot do it alone', () => {
    // Only 20 X: all 20 sold (+$84). The other $56 needs 26 Y at +$2.20 each.
    const plan = buildConservativePlan(
      base({
        underperformers: [
          { stock: Y, sharesHeld: 100 },
          { stock: X, sharesHeld: 20 },
        ],
        portfolioValue: 10000,
        portfolioIncome: 360,
      }),
    );
    expect(plan.status).toBe('ok');
    expect(plan.sales.map((s) => [s.stock.ticker, s.sharesSold])).toEqual([
      ['X', 20],
      ['Y', 26],
    ]);
    expect(plan.totalSharesSold).toBe(46);
  });

  it('Force diversification buys at least one share of every alternative', () => {
    const off = buildConservativePlan(base({ alternatives: [Z, W] }));
    const on = buildConservativePlan(base({ alternatives: [Z, W], diversify: true }));
    expect(on.status).toBe('ok');
    expect(on.purchases.map((p) => p.stock.ticker).sort()).toEqual(['W', 'Z']);
    expect(on.purchases.every((p) => p.shares >= 1)).toBe(true);
    expect(on.totalSharesSold).toBeGreaterThanOrEqual(off.totalSharesSold);
    expect(on.yieldAfter).toBeGreaterThanOrEqual(0.05);
    expect(on.totalCost).toBeLessThanOrEqual(on.proceeds + 1e-9);
  });

  it('says so when the target cannot be reached and shows the most it can do', () => {
    const plan = buildConservativePlan(base({ targetYield: 0.09, alternatives: [W] })); // best alternative pays 8%
    expect(plan.status).toBe('short');
    expect(plan.yieldAfter).toBeLessThan(0.09);
    expect(plan.yieldAfter).toBeGreaterThan(plan.yieldBefore);
    expect(plan.message).toMatch(/cannot reach your target/);
  });

  it('makes no changes when the portfolio already meets the target', () => {
    const plan = buildConservativePlan(base({ targetYield: 0.03 }));
    expect(plan.status).toBe('already-met');
    expect(plan.sales).toHaveLength(0);
    expect(plan.purchases).toHaveLength(0);
  });

  it('never returns a one-stock purchase when diversification cannot be afforded', () => {
    const pricey = stock('BIG', 50000, 5000);
    const plan = buildConservativePlan(base({ alternatives: [Z, pricey], diversify: true }));
    expect(plan.status).toBe('none');
    expect(plan.purchases).toHaveLength(0);
    expect(plan.message).toMatch(/Force diversification/);
  });

  it('leaves out underperformers with no share count and names them', () => {
    const plan = buildConservativePlan(
      base({
        underperformers: [
          { stock: Y, sharesHeld: 0 },
          { stock: X, sharesHeld: 100 },
        ],
      }),
    );
    expect(plan.skippedTickers).toEqual(['Y']);
    expect(plan.sales.every((s) => s.stock.ticker === 'X')).toBe(true);
  });
});

describe('Conservative Smart pick for one stock with Force diversification', () => {
  const run = (diversify: boolean, alternatives: Stock[] = [Z, W]) =>
    optimizeReplacement({
      underperformer: X,
      sharesYHeld: 100,
      sharesYSold: 100,
      candidates: toOptimizerCandidates(alternatives),
      targetYield: 0.05,
      mode: 'conservative',
      diversify,
      portfolioValue: 10000,
      portfolioIncome: 360,
    });

  it('buys every alternative when the switch is on, and still reaches the target', () => {
    const on = run(true);
    expect(on.status).toBe('ok');
    expect(on.rows.every((r) => r.shares >= 1)).toBe(true);
    expect(on.newPortfolioYield).toBeGreaterThanOrEqual(0.05);
    expect(on.sharesYSold).toBeGreaterThanOrEqual(run(false).sharesYSold);
  });

  it('keeps the one-stock answer when the switch is off', () => {
    const off = run(false);
    expect(off.sharesYSold).toBe(34);
    expect(off.rows.filter((r) => r.shares > 0)).toHaveLength(1);
  });

  it('reports the problem instead of quietly buying one stock', () => {
    const result = run(true, [Z, stock('BIG', 50000, 5000)]);
    expect(result.status).toBe('infeasible');
    expect(result.message).toMatch(/Force diversification/);
  });
});

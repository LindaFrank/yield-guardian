/**
 * Coordinated Conservative plan: one plan covering every underperformer.
 *
 * Conservative keeps Linda's definition — sell the FEWEST shares needed to
 * bring the whole portfolio's dividend income up to the target yield.
 *
 * How it works:
 *   1. Income still needed = target yield × portfolio value − current income.
 *   2. Each underperformer share is ranked by the income it adds when sold and
 *      reinvested in the best alternative (price × best yield − its dividend).
 *      Shares that add the most are sold first, so the count stays smallest;
 *      underperformers that are not needed are left untouched.
 *   3. All sale money is pooled and spent on the alternatives in whole shares.
 *   4. Force diversification: every alternative in the plan must receive at
 *      least one share. If that cannot reach the target the plan says so — it
 *      never quietly falls back to a one-stock purchase.
 */

import type { Stock } from '@/types/portfolio';
import {
  fewestFeasible,
  solveAggressive,
  toOptimizerCandidates,
  type AggressiveSolve,
  type OptimizerCandidate,
} from './optimizer';

/** Alternatives considered at once (also the most a diversified plan must buy). */
export const MAX_PLAN_ALTERNATIVES = 5;

export interface PlanHolding {
  stock: Stock;
  /** shares of this underperformer the person owns (0 / unknown = cannot be sold) */
  sharesHeld: number;
}

export interface ConservativePlanInput {
  underperformers: PlanHolding[];
  /** vetted alternatives not already in the portfolio */
  alternatives: Stock[];
  /** target yield as a decimal (0.05 == 5%) */
  targetYield: number;
  portfolioValue: number;
  portfolioIncome: number;
  diversify: boolean;
}

export interface PlanSale {
  stock: Stock;
  sharesSold: number;
  sharesHeld: number;
  proceeds: number;
  incomeLost: number;
}

export interface PlanPurchase {
  stock: Stock;
  shares: number;
  cost: number;
  income: number;
}

export type ConservativePlanStatus =
  /** reaches the target */
  | 'ok'
  /** the portfolio already meets the target — nothing to do */
  | 'already-met'
  /** cannot reach the target; the plan shown is the most these holdings can do */
  | 'short'
  /** no plan can be made (see message) */
  | 'none';

export interface ConservativePlan {
  status: ConservativePlanStatus;
  message?: string;
  diversify: boolean;
  sales: PlanSale[];
  purchases: PlanPurchase[];
  totalSharesSold: number;
  proceeds: number;
  totalCost: number;
  leftoverCash: number;
  incomeBefore: number;
  incomeAfter: number;
  incomeDelta: number;
  /** decimals */
  yieldBefore: number;
  yieldAfter: number;
  targetYield: number;
  /** tickers left out because no share count is entered for them */
  skippedTickers: string[];
}

interface Sellable {
  stock: Stock;
  held: number;
}

function emptyPlan(
  input: ConservativePlanInput,
  status: ConservativePlanStatus,
  message: string,
  skippedTickers: string[] = [],
): ConservativePlan {
  const { portfolioValue, portfolioIncome, targetYield, diversify } = input;
  const y = portfolioValue > 0 ? portfolioIncome / portfolioValue : 0;
  return {
    status,
    message,
    diversify,
    sales: [],
    purchases: [],
    totalSharesSold: 0,
    proceeds: 0,
    totalCost: 0,
    leftoverCash: 0,
    incomeBefore: portfolioIncome,
    incomeAfter: portfolioIncome,
    incomeDelta: 0,
    yieldBefore: y,
    yieldAfter: y,
    targetYield,
    skippedTickers,
  };
}

/** Sell `count` shares, taking them from the ranked holdings in order. */
function salesFor(order: Sellable[], count: number): PlanSale[] {
  const sales: PlanSale[] = [];
  let left = count;
  for (const h of order) {
    if (left <= 0) break;
    const sold = Math.min(h.held, left);
    left -= sold;
    sales.push({
      stock: h.stock,
      sharesSold: sold,
      sharesHeld: h.held,
      proceeds: sold * h.stock.currentPrice,
      incomeLost: sold * h.stock.annualDividend,
    });
  }
  return sales;
}

export function buildConservativePlan(input: ConservativePlanInput): ConservativePlan {
  const { underperformers, alternatives, targetYield, portfolioValue, portfolioIncome, diversify } = input;

  if (!(portfolioValue > 0)) {
    return emptyPlan(input, 'none', 'Enter the number of shares you own so a plan can be worked out.');
  }

  const incomeNeeded = targetYield * portfolioValue - portfolioIncome;
  if (incomeNeeded <= 1e-9) {
    return emptyPlan(input, 'already-met', 'Your portfolio already meets your target — no changes are needed.');
  }

  const cands: OptimizerCandidate[] = toOptimizerCandidates(alternatives)
    .filter((c) => c.A > 0)
    .sort((a, b) => b.yield - a.yield)
    .slice(0, MAX_PLAN_ALTERNATIVES);
  if (cands.length === 0) {
    return emptyPlan(input, 'none', 'No alternatives currently pass Yield Guardian\'s tests at your target.');
  }

  const skippedTickers = underperformers
    .filter((u) => !(Math.floor(u.sharesHeld) >= 1))
    .map((u) => u.stock.ticker);

  // Income gained per share sold, when the money goes to the best alternative.
  const bestYield = cands[0].yield;
  const gain = (s: Stock) => s.currentPrice * bestYield - s.annualDividend;
  const order: Sellable[] = underperformers
    .map((u) => ({ stock: u.stock, held: Math.floor(u.sharesHeld) }))
    .filter((h) => h.held >= 1 && h.stock.currentPrice > 0 && gain(h.stock) > 0)
    .sort((a, b) => gain(b.stock) - gain(a.stock));

  const totalShares = order.reduce((sum, h) => sum + h.held, 0);
  if (totalShares === 0) {
    return emptyPlan(
      input,
      'none',
      skippedTickers.length > 0
        ? 'Enter the number of shares you own in your underperforming stocks so a plan can be worked out.'
        : 'Selling your underperforming stocks would not raise your dividend income.',
      skippedTickers,
    );
  }

  const cache = new Map<number, { sales: PlanSale[]; sol: AggressiveSolve; delta: number }>();
  const evaluate = (count: number) => {
    let hit = cache.get(count);
    if (!hit) {
      const sales = salesFor(order, count);
      const proceeds = sales.reduce((s, x) => s + x.proceeds, 0);
      const lost = sales.reduce((s, x) => s + x.incomeLost, 0);
      const sol = solveAggressive(cands, proceeds, diversify);
      hit = { sales, sol, delta: sol.cost > 0 ? sol.income - lost : -lost };
      cache.set(count, hit);
    }
    return hit;
  };

  const fewest = fewestFeasible(totalShares, (count) => evaluate(count).delta >= incomeNeeded - 1e-9);
  const reaches = fewest !== null;
  const chosen = evaluate(reaches ? fewest : totalShares);

  if (!reaches && chosen.delta <= 0) {
    return emptyPlan(
      input,
      'none',
      diversify
        ? 'With Force diversification on, the money from your underperforming stocks cannot buy at least one share of every alternative and still raise your income. Turn the switch off to see a plan.'
        : 'Selling your underperforming stocks would not raise your dividend income.',
      skippedTickers,
    );
  }

  const proceeds = chosen.sales.reduce((s, x) => s + x.proceeds, 0);
  const purchases: PlanPurchase[] = cands
    .map((c, i) => ({
      stock: c.stock,
      shares: chosen.sol.n[i],
      cost: chosen.sol.n[i] * c.P,
      income: chosen.sol.n[i] * c.A,
    }))
    .filter((p) => p.shares > 0);
  const incomeAfter = portfolioIncome + chosen.delta;

  return {
    status: reaches ? 'ok' : 'short',
    message: reaches
      ? undefined
      : diversify
        ? 'Even selling every underperforming share, this plan cannot reach your target with Force diversification on. Below is the most it can do.'
        : 'Even selling every underperforming share, this plan cannot reach your target. Below is the most it can do.',
    diversify,
    sales: chosen.sales,
    purchases,
    totalSharesSold: chosen.sales.reduce((s, x) => s + x.sharesSold, 0),
    proceeds,
    totalCost: chosen.sol.cost,
    leftoverCash: Math.max(0, proceeds - chosen.sol.cost),
    incomeBefore: portfolioIncome,
    incomeAfter,
    incomeDelta: chosen.delta,
    yieldBefore: portfolioIncome / portfolioValue,
    yieldAfter: incomeAfter / portfolioValue,
    targetYield,
    skippedTickers,
  };
}

import type { ConservativePlan, PlanPurchase, PlanSale } from './conservativePlan';
import { MAX_PORTFOLIO_POSITIONS } from './portfolioLimits';

type PlanTrades = Pick<ConservativePlan, 'sales' | 'purchases'>;

interface PlanWriter {
  sell: (sale: PlanSale) => Promise<void>;
  buy: (purchase: PlanPurchase) => Promise<void>;
}

/** Free positions before purchases, waiting for every saved change. */
export async function applyConservativePlan(
  plan: PlanTrades,
  positionCount: number,
  writer: PlanWriter,
): Promise<void> {
  const removedPositions = plan.sales.filter((sale) => sale.sharesSold >= sale.sharesHeld).length;
  if (positionCount - removedPositions + plan.purchases.length > MAX_PORTFOLIO_POSITIONS) {
    throw new Error(
      `This plan would exceed the ${MAX_PORTFOLIO_POSITIONS}-stock limit. No changes were made. Remove another holding or review a plan with fewer alternatives.`,
    );
  }

  for (const sale of plan.sales) await writer.sell(sale);
  for (const purchase of plan.purchases) await writer.buy(purchase);
}
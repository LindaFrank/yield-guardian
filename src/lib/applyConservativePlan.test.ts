import { describe, expect, it, vi } from 'vitest';
import { applyConservativePlan } from './applyConservativePlan';
import type { PlanPurchase, PlanSale } from './conservativePlan';
import type { Stock } from '@/types/portfolio';

const stock = (ticker: string): Stock => ({
  ticker, name: ticker, sector: 'Test', currentPrice: 20,
  annualDividend: 2, currentYield: 10, dividendHistory: [],
});
const sale = (ticker: string, sharesSold = 100): PlanSale => ({
  stock: stock(ticker), sharesHeld: 100, sharesSold, proceeds: sharesSold * 20, incomeLost: sharesSold * 2,
});
const purchase = (ticker: string): PlanPurchase => ({ stock: stock(ticker), shares: 50, cost: 1000, income: 100 });

describe('applying the coordinated Conservative plan', () => {
  it('saves every sale before buying alternatives at the 100-stock limit', async () => {
    let holdings = 100;
    const events: string[] = [];
    await applyConservativePlan({ sales: [sale('A'), sale('B'), sale('C', 25)], purchases: [purchase('X'), purchase('Y')] }, holdings, {
      sell: async (s) => {
        await Promise.resolve();
        events.push(`sold ${s.stock.ticker}`);
        if (s.sharesSold === s.sharesHeld) holdings--;
      },
      buy: async (p) => {
        if (holdings >= 100) throw new Error('At portfolio limit');
        events.push(`bought ${p.stock.ticker}`);
        holdings++;
      },
    });
    expect(events).toEqual(['sold A', 'sold B', 'sold C', 'bought X', 'bought Y']);
    expect(holdings).toBe(100);
  });

  it('does not begin purchases while a sale is still being saved', async () => {
    let finishSale: (() => void) | undefined;
    const pending = new Promise<void>((resolve) => { finishSale = resolve; });
    const buy = vi.fn(async () => {});
    const applying = applyConservativePlan({ sales: [sale('A')], purchases: [purchase('X')] }, 100, { sell: () => pending, buy });
    await Promise.resolve();
    expect(buy).not.toHaveBeenCalled();
    finishSale?.();
    await applying;
    expect(buy).toHaveBeenCalledTimes(1);
  });

  it('refuses an over-limit plan before changing any holdings; a partial sale frees no position', async () => {
    const sell = vi.fn(async () => {});
    const buy = vi.fn(async () => {});
    await expect(applyConservativePlan({ sales: [sale('A', 25)], purchases: [purchase('X')] }, 100, { sell, buy })).rejects.toThrow('100-stock limit');
    expect(sell).not.toHaveBeenCalled();
    expect(buy).not.toHaveBeenCalled();
  });

  it('stops before purchases when saving a sale fails', async () => {
    const buy = vi.fn(async () => {});
    await expect(applyConservativePlan({ sales: [sale('A')], purchases: [purchase('X')] }, 100, {
      sell: async () => { throw new Error('Save failed'); }, buy,
    })).rejects.toThrow('Save failed');
    expect(buy).not.toHaveBeenCalled();
  });

  it('reports a purchase failure and does not continue with later purchases', async () => {
    const buy = vi.fn(async () => { throw new Error('Purchase save failed'); });
    await expect(applyConservativePlan({ sales: [sale('A'), sale('B')], purchases: [purchase('X'), purchase('Y')] }, 100, {
      sell: async () => {}, buy,
    })).rejects.toThrow('Purchase save failed');
    expect(buy).toHaveBeenCalledTimes(1);
  });
});
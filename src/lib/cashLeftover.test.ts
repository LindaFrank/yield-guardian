import { describe, it, expect, beforeEach } from 'vitest';
import {
  computeCashLeftover,
  saveCashLeftover,
  loadCashLeftover,
  clearCashLeftover,
} from './cashLeftover';

describe('computeCashLeftover', () => {
  it('reports the change left after whole shares are bought', () => {
    // Linda's $1,000 Even Split example: $990.57 invested, $9.43 left over.
    expect(computeCashLeftover(1000, 990.57)).toBe(9.43);
  });

  it('shows nothing when the budget is spent exactly', () => {
    expect(computeCashLeftover(1000, 1000)).toBe(0);
  });

  it('never shows a negative amount when the entry goes over budget', () => {
    expect(computeCashLeftover(1000, 1005.2)).toBe(0);
  });

  it('shows nothing when no budget was given', () => {
    expect(computeCashLeftover(0, 250)).toBe(0);
  });
});

describe('cash leftover storage', () => {
  beforeEach(() => window.localStorage.clear());

  it('keeps the amount for the account that bought it and not for others', () => {
    saveCashLeftover('guest', 9.43);
    expect(loadCashLeftover('guest')).toBe(9.43);
    expect(loadCashLeftover('someone-else')).toBeNull();
  });

  it('drops the amount when it is cleared', () => {
    saveCashLeftover('guest', 9.43);
    clearCashLeftover('guest');
    expect(loadCashLeftover('guest')).toBeNull();
  });
});

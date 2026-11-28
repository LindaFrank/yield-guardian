// Cash left over when a budget-driven purchase buys whole shares.

const roundCents = (value: number) => Math.round(value * 100) / 100;

/**
 * Cash left over from a budget purchase: the money the whole-share counts
 * could not absorb. Never negative — an entry that goes over budget shows
 * no cash line at all.
 */
export function computeCashLeftover(budget: number, totalAllocated: number): number {
  if (!Number.isFinite(budget) || budget <= 0) return 0;
  const spent = Number.isFinite(totalAllocated) ? totalAllocated : 0;
  const leftover = roundCents(budget - spent);
  return leftover > 0 ? leftover : 0;
}

const STORAGE_KEY = 'yield-guardian-cash-leftover';

function storage(): Storage | undefined {
  return typeof window !== 'undefined' ? window.localStorage : undefined;
}

function readStore(): Record<string, number> {
  const store = storage();
  if (!store) return {};
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

/** Remember the leftover for one account (or the guest session) across reloads. */
export function saveCashLeftover(userKey: string, amount: number): void {
  const store = storage();
  if (!store) return;
  const all = readStore();
  all[userKey] = roundCents(amount);
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // storage full or blocked — the line simply won't survive a reload
  }
}

export function loadCashLeftover(userKey: string): number | null {
  const value = readStore()[userKey];
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? roundCents(value) : null;
}

export function clearCashLeftover(userKey: string): void {
  const store = storage();
  if (!store) return;
  const all = readStore();
  if (!(userKey in all)) return;
  delete all[userKey];
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

export interface DividendPayment {
  date: string;
  amount: number;
}

export interface Stock {
  ticker: string;
  name: string;
  sector: string;
  currentPrice: number;
  annualDividend: number;
  dividendHistory: DividendPayment[];
  currentYield: number;
  /** Date (YYYY-MM-DD) of the price shown; used to skip retired/stale stocks. */
  priceDate?: string;
  /** Lowest price over the last 52 weeks, when supplied by the data feed. */
  yearLow?: number;
  /** Historical return screening; absent means not verified, not safe. */
  protection?: import('@/lib/dividendProtection').DividendProtection;
}

export interface Portfolio {
  stocks: Stock[];
  targetMinYield: number;
}

export type StabilityStatus = 'stable' | 'warning' | 'unstable';

export interface StockAnalysis {
  stock: Stock;
  currentYield: number;
  isStable: StabilityStatus;
  isUnderperforming: boolean;
  stabilityYears: number;
}

export interface ReplacementCandidate {
  stock: Stock;
  yield: number;
  stabilityScore: number;
  matchReason: string;
  /** True when this ticker is already in the user's portfolio (add-more option). */
  alreadyHeld?: boolean;
}

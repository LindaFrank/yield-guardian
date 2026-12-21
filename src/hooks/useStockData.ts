import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { LIVE_STOCK_DATA_ENABLED } from '@/lib/featureFlags';
import type { FeedSource } from '@/lib/feedLabels';
import type { PricePoint } from '@/lib/priceHistory';
import { Stock, DividendPayment } from '@/types/portfolio';
import { checkDividendProtection } from '@/lib/dividendProtection';

interface FMPQuote {
  symbol: string;
  name: string;
  price: number;
  changePercentage: number; // stable API field
  change: number;
  yearHigh?: number;
  yearLow?: number;
  marketCap: number;
  exchange: string;
  /** Commercial feed: session date of the closing price. */
  eodDate?: string;
  /** Personal feed: last trade time (seconds since epoch). */
  timestamp?: number;
}

interface FMPDividend {
  date: string;
  dividend: number;
  adjDividend: number;
}

async function callStockFunction(action: string, tickers: string[]) {
  if (!LIVE_STOCK_DATA_ENABLED) {
    throw new Error('Live stock data is temporarily disabled.');
  }
  const { data, error, response } = await supabase.functions.invoke('stock-data', {
    body: { action, tickers },
  });
  if (error) throw new Error(error.message);
  // The function reports which plan answered (x-fmp-source) so the screen can
  // describe the prices honestly: live for the personal feed, closing for the
  // commercial one.
  const header = response?.headers?.get?.('x-fmp-source');
  const feed: FeedSource =
    header === 'personal' || header === 'commercial' ? header : null;
  return { data, feed };
}

function priceDateOf(quote: FMPQuote): string | undefined {
  if (quote.eodDate) return quote.eodDate.slice(0, 10);
  if (typeof quote.timestamp === 'number' && quote.timestamp > 0) {
    return new Date(quote.timestamp * 1000).toISOString().slice(0, 10);
  }
  return undefined;
}

function mapQuoteAndDividends(
  quote: FMPQuote,
  dividends: FMPDividend[]
): Stock {
  const dividendHistory: DividendPayment[] = dividends.map((d) => ({
    date: d.date,
    amount: d.adjDividend ?? d.dividend,
  }));

  // Calculate annual dividend from recent 4 quarters
  const recentDivs = dividends.slice(0, 4);
  const annualDividend = recentDivs.reduce(
    (sum, d) => sum + (d.adjDividend ?? d.dividend),
    0
  );
  const currentYield = quote.price > 0 ? (annualDividend / quote.price) * 100 : 0;

  // Guess sector from exchange/name (FMP quote doesn't include sector in batch)
  return {
    ticker: quote.symbol,
    name: quote.name,
    sector: '', // will be enriched if needed
    currentPrice: quote.price,
    annualDividend,
    dividendHistory,
    currentYield: Math.round(currentYield * 100) / 100,
    priceDate: priceDateOf(quote),
    yearLow:
      typeof quote.yearLow === 'number' && Number.isFinite(quote.yearLow) && quote.yearLow > 0
        ? quote.yearLow
        : undefined,
  };
}

export function useStockQuotes(tickers: string[]) {
  const [feed, setFeed] = useState<FeedSource>(null);
  const query = useQuery({
    queryKey: ['stock-quotes', tickers.sort().join(',')],
    queryFn: async (): Promise<Stock[]> => {
      if (tickers.length === 0) return [];

      // Fetch quotes and dividends in parallel
      const [quotesRes, dividendsRes] = await Promise.all([
        callStockFunction('quote', tickers),
        callStockFunction('dividends', tickers),
      ]);
      const quotes = quotesRes.data as FMPQuote[];
      const dividendsMap = dividendsRes.data as Record<string, FMPDividend[]>;
      if (quotesRes.feed) setFeed(quotesRes.feed);

      return quotes.map((q) =>
        mapQuoteAndDividends(q, dividendsMap[q.symbol] || [])
      );
    },
    staleTime: 5 * 60 * 1000, // 5 min cache
    refetchInterval: 5 * 60 * 1000,
    enabled: tickers.length > 0,
  });
  return { ...query, feed };
}

export interface SearchResult {
  symbol: string;
  name: string;
  currency: string;
  stockExchange: string;
}

export function useStockSearch(query: string) {
  return useQuery({
    queryKey: ['stock-search', query],
    queryFn: async (): Promise<SearchResult[]> => {
      if (!query || query.length < 1) return [];
      const { data } = await callStockFunction('search', [query]);
      return data as SearchResult[];
    },
    enabled: query.length >= 1,
    staleTime: 30 * 1000,
  });
}

export function useStockHistory(tickers: string[], enabled = true) {
  const sortedKey = [...new Set(tickers)].sort().join(',');
  return useQuery({
    queryKey: ['stock-history-6m', sortedKey],
    queryFn: async (): Promise<Record<string, PricePoint[]>> => {
      const unique = sortedKey ? sortedKey.split(',') : [];
      if (unique.length === 0) return {};
      const { data } = await callStockFunction('history', unique);
      return (data ?? {}) as Record<string, PricePoint[]>;
    },
    enabled: enabled && sortedKey.length > 0,
    staleTime: 60 * 60 * 1000, // 1 hour client cache (daily closing prices)
  });
}

/** Independent of quote refresh: one year of daily closes, cached for one hour. */
export function useDividendProtection<T extends Stock>(stocks: T[]) {
  const sortedKey = [...new Set(stocks.map(s => s.ticker))].sort().join(',');
  const query = useQuery({
    queryKey: ['stock-protection-history-12m', sortedKey],
    queryFn: async (): Promise<Record<string, PricePoint[]>> => {
      const tickers = sortedKey.split(',');
      const results: Record<string, PricePoint[]> = {};
      // A full portfolio plus the market pool can exceed the function's 100-symbol request bound.
      for (let offset = 0; offset < tickers.length; offset += 100) {
        const { data } = await callStockFunction('protection-history', tickers.slice(offset, offset + 100));
        Object.assign(results, data ?? {});
      }
      return results;
    },
    enabled: sortedKey.length > 0,
    staleTime: 60 * 60 * 1000,
  });
  const protectedStocks = useMemo(() => stocks.map(stock => ({ ...stock, protection: checkDividendProtection(stock, query.data?.[stock.ticker]) })), [stocks, query.data]);
  return { ...query, stocks: protectedStocks };
}

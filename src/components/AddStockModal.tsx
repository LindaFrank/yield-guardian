import { useState } from 'react';
import { Stock } from '@/types/portfolio';
import { useStockSearch, useStockHistory, SearchResult } from '@/hooks/useStockData';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Card } from '@/components/ui/card';
import { Search, Loader2, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MAX_PORTFOLIO_POSITIONS, remainingCapacity } from '@/lib/portfolioLimits';
import { ownedStocksMessage } from '@/lib/ownedStockMessage';
import { StockSparklineButton, StockHistoryDialog, ChartStockInfo } from '@/components/StockPriceChart';


interface AddStockModalProps {
  existingTickers: string[];
  onAddStock: (stock: Stock, shares?: number) => void;
  marketStocks?: Stock[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  suggestedStocks?: Stock[];
  targetYield?: number;
}

export function AddStockModal({ existingTickers, onAddStock, open: controlledOpen, onOpenChange, suggestedStocks, targetYield = 5 }: AddStockModalProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = onOpenChange || setInternalOpen;
  const [search, setSearch] = useState('');
  const [phase, setPhase] = useState<'search' | 'shares'>('search');
  const [selected, setSelected] = useState<Map<string, SearchResult>>(new Map());
  const [sharesMap, setSharesMap] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [chartStock, setChartStock] = useState<ChartStockInfo | null>(null);

  const { data: results, isLoading, isError } = useStockSearch(search);

  const matches = results ?? [];
  const isOwned = (symbol: string) => existingTickers.includes(symbol.toUpperCase());
  const filtered = matches.filter((r) => !isOwned(r.symbol));
  // Search did find these — they're just hidden because they're already held.
  const alreadyOwned = matches.filter((r) => isOwned(r.symbol));
  const { data: history, isLoading: historyLoading } = useStockHistory(
    filtered.map((result) => result.symbol),
    open && phase === 'search',
  );

  const capacity = remainingCapacity(existingTickers.length);
  const atLimit = capacity <= 0;
  const selectionFull = selected.size >= capacity;

  // Yield-based suggestions removed — search-only modal
  const toggleSelect = (result: SearchResult) => {
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(result.symbol)) next.delete(result.symbol);
      else if (next.size < capacity) next.set(result.symbol, result);
      return next;
    });
  };


  const handleProceedToShares = () => {
    const initial: Record<string, string> = {};
    selected.forEach((_, symbol) => { initial[symbol] = sharesMap[symbol] || ''; });
    setSharesMap(initial);
    setPhase('shares');
  };

  const handleConfirmAll = () => {
    setSubmitted(true);
    const entries = Array.from(selected.values());
    const allValid = entries.every((r) => {
      const val = parseFloat(sharesMap[r.symbol] || '');
      return val > 0;
    });
    if (!allValid) return;

    entries.forEach((result) => {
      const shares = parseFloat(sharesMap[result.symbol]);
      const stock: Stock = {
        ticker: result.symbol.toUpperCase(),
        name: result.name,
        sector: '',
        currentPrice: 0,
        annualDividend: 0,
        dividendHistory: [],
        currentYield: 0,
      };
      onAddStock(stock, shares);
    });
    resetAndClose();
  };

  const resetAndClose = () => {
    setOpen(false);
    setSearch('');
    setPhase('search');
    setSelected(new Map());
    setSharesMap({});
    setSubmitted(false);
    setChartStock(null);
  };

  return (
    <>
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetAndClose(); else setOpen(true); }}>
      {controlledOpen === undefined && (
        <DialogTrigger asChild>
          <Button variant="secondary" className="gap-2 border-[3px] border-muted-foreground/50">
            <Search className="w-4 h-4" />
            Search Stocks Generally
          </Button>
        </DialogTrigger>
      )}
      <DialogContent
        closeLabel="Back"
        className="sm:max-w-lg border-[3px] border-muted-foreground/60"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="text-left pr-20">
          <DialogTitle>
            {phase === 'search' ? 'Search Stocks Generally' : 'Enter Shares'}
          </DialogTitle>
        </DialogHeader>

        {phase === 'search' && (
          <>
            {atLimit ? (
              <div className="rounded-lg border-[3px] border-yield-warning/60 bg-yield-warning/10 p-3">
                <p className="text-sm text-yield-warning font-medium">
                  Your portfolio is full at {MAX_PORTFOLIO_POSITIONS} stocks
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Remove a stock from your portfolio before adding another one.
                </p>
              </div>
            ) : selectionFull ? (
              <div className="rounded-lg border-[3px] border-muted-foreground/40 bg-secondary/20 p-3">
                <p className="text-xs text-muted-foreground">
                  You can add {capacity} more stock{capacity !== 1 ? 's' : ''} before reaching the{' '}
                  {MAX_PORTFOLIO_POSITIONS}-stock limit.
                </p>
              </div>
            ) : null}

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search any ticker or company…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                autoFocus
              />
            </div>

            {filtered.length > 0 && !isLoading && (
              <p className="text-xs text-muted-foreground">
                Click any small graph for 6-month price details.
              </p>
            )}
            <div className="max-h-72 overflow-y-auto space-y-2 mt-2">
              {search.length === 0 && (
                <p className="text-center text-muted-foreground py-8 text-sm">
                  Type a ticker or company name to search
                </p>
              )}

              {search.length > 0 && isLoading && (
                <div className="flex items-center justify-center py-8 gap-2 text-muted-foreground text-sm">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Searching…
                </div>
              )}

              {search.length > 0 && !isLoading && filtered.length === 0 && (
                <div className="text-center py-8 space-y-2">
                  {alreadyOwned.length > 0 ? (
                    <>
                      <p className="text-muted-foreground text-sm">
                        {ownedStocksMessage(alreadyOwned.map((r) => r.symbol))}
                      </p>
                      <p className="text-muted-foreground/70 text-xs">
                        It's hidden from the results so you don't add it twice.
                      </p>
                    </>
                  ) : isError ? (
                    <>
                      <p className="text-muted-foreground text-sm">
                        Couldn't reach the price feed
                      </p>
                      <p className="text-muted-foreground/70 text-xs">
                        Please try again in a minute.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-muted-foreground text-sm">
                        No stocks match "{search.trim()}"
                      </p>
                      <p className="text-muted-foreground/70 text-xs">
                        Check the spelling, or try a company name instead.
                      </p>
                    </>
                  )}
                </div>
              )}

              {filtered.map((result) => {
                const isChecked = selected.has(result.symbol);
                return (
                  <div
                    key={result.symbol}
                    onClick={() => toggleSelect(result)}
                    role="button"
                    className={cn(
                      'w-full min-w-0 flex items-center gap-3 p-3 rounded-lg border-[4px] transition-colors text-left cursor-pointer',
                      isChecked
                        ? 'bg-primary/5 border-primary/40 ring-1 ring-primary/20'
                        : 'bg-secondary/30 border-muted-foreground/50 hover:border-primary/30 hover:bg-secondary/50'
                    )}
                  >
                    <Checkbox
                      checked={isChecked}
                      onCheckedChange={() => toggleSelect(result)}
                      onClick={(e) => e.stopPropagation()}
                      className="shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-medium">{result.symbol}</span>
                        {isChecked && (
                          <Button
                            size="sm"
                            className="h-auto min-h-8 px-2 py-1 text-xs"
                            aria-label={`Enter Number of Shares for ${result.symbol}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleProceedToShares();
                            }}
                          >
                            # of Shares
                          </Button>
                        )}
                        <span className="text-xs text-muted-foreground px-2 py-0.5 rounded bg-secondary">
                          {result.stockExchange}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">{result.name}</p>
                    </div>
                    <StockSparklineButton
                      ticker={result.symbol}
                      points={history?.[result.symbol]}
                      isLoading={historyLoading}
                      onClick={() => setChartStock({
                        ticker: result.symbol,
                        name: result.name,
                        currentPrice: 0,
                      })}
                    />
                  </div>
                );
              })}
            </div>

          </>
        )}

        {phase === 'shares' && (
          <>

            <div className="max-h-72 overflow-y-auto space-y-3 mt-2">
              {Array.from(selected.values()).map((result, idx) => {
                const val = sharesMap[result.symbol] || '';
                const numVal = parseFloat(val);
                const isInvalid = submitted && (!numVal || numVal <= 0);
                return (
                  <Card key={result.symbol} className={cn('p-3 border-[0.5px] border-muted-foreground/70', isInvalid && 'border-destructive/50')}>
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked
                        onCheckedChange={() => {
                          setSelected((prev) => {
                            const next = new Map(prev);
                            next.delete(result.symbol);
                            return next;
                          });
                        }}
                        className="shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="font-mono font-semibold">{result.symbol}</span>

                        <p className="text-xs text-muted-foreground line-clamp-1">{result.name}</p>
                      </div>
                      <Input
                        type="number"
                        min="1"
                        step="1"
                        placeholder="Shares"
                        value={val}
                        onChange={(e) => setSharesMap((prev) => ({ ...prev, [result.symbol]: e.target.value }))}
                        className="w-28"
                        autoFocus={idx === 0}
                      />
                    </div>
                  </Card>
                );
              })}
            </div>

            {submitted && Array.from(selected.values()).some((r) => !(parseFloat(sharesMap[r.symbol] || '') > 0)) && (
              <p className="text-sm text-destructive text-center">Please enter a valid number of shares for all stocks.</p>
            )}

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => { setSubmitted(false); setPhase('search'); }}>
                Back
              </Button>
              <Button className="flex-1 gap-2" onClick={handleConfirmAll}>
                <Check className="w-4 h-4" />
                Add {selected.size} Stock{selected.size !== 1 ? 's' : ''}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
    <StockHistoryDialog
      open={chartStock !== null}
      onOpenChange={(nextOpen) => { if (!nextOpen) setChartStock(null); }}
      stock={chartStock}
      points={chartStock ? history?.[chartStock.ticker] : undefined}
      isLoading={historyLoading}
    />
    </>
  );
}

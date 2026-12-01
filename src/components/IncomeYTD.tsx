import { useMemo } from 'react';
import { DollarSign } from 'lucide-react';
import { formatCurrency } from '@/lib/portfolioUtils';
import { Stock } from '@/types/portfolio';
import { paidThisYearIfHeldAllYear, restOfYearIfBoughtToday } from '@/lib/dividendsThisYear';

interface IncomeYTDProps {
  stocks: Stock[];
  sharesMap: Record<string, number | null>;
}

/**
 * Two views of this year's dividends, because the app does not know the purchase date:
 * what the shares paid so far had they been held all year, and an estimate of
 * what they pay from today to December 31 if bought today.
 */
export function IncomeYTD({ stocks, sharesMap }: IncomeYTDProps) {
  const { heldAllYear, boughtToday } = useMemo(() => {
    const now = new Date();
    return {
      heldAllYear: paidThisYearIfHeldAllYear(stocks, sharesMap, now),
      boughtToday: restOfYearIfBoughtToday(stocks, sharesMap, now),
    };
  }, [stocks, sharesMap]);

  return (
    <div className="p-4 rounded-xl gradient-card shadow-card border-[4px] border-yield-positive/40 animate-fade-in">
      <div className="flex items-center gap-4">
        <div className="p-2.5 rounded-full bg-yield-positive/10 border-2 border-yield-positive/40 text-yield-positive shrink-0">
          <DollarSign className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-bold text-foreground">Dividends This Year</h3>
          <p className="text-[13px] text-muted-foreground">
            Two views of this year, based on the shares shown in your portfolio.
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-lg border-[3px] border-muted-foreground/40 p-3" data-testid="dividends-held-all-year">
          <p className="text-[14px] font-semibold text-foreground">If you had owned these shares all year</p>
          <p className="font-mono font-bold text-2xl text-yield-positive">{formatCurrency(heldAllYear)}</p>
          <p className="text-[13px] text-muted-foreground">Paid from January 1 through today.</p>
        </div>
        <div className="rounded-lg border-[3px] border-muted-foreground/40 p-3" data-testid="dividends-bought-today">
          <p className="text-[14px] font-semibold text-foreground">If you bought these shares today and kept them until the end of the calendar year</p>
          <p className="font-mono font-bold text-2xl text-yield-positive">{formatCurrency(boughtToday)}</p>
          <p className="text-[13px] text-muted-foreground">Estimated from today through December 31.</p>
        </div>
      </div>
    </div>
  );
}

import { Fragment, useMemo, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Check, Info, Loader2, ShieldCheck, TrendingUp } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Stock, StockAnalysis } from '@/types/portfolio';
import { formatCurrency, formatPercentage } from '@/lib/portfolioUtils';
import { buildConservativePlan, MAX_PLAN_ALTERNATIVES, type ConservativePlan as Plan } from '@/lib/conservativePlan';
import { BUY_FLAG_MAX_ABOVE_52_WEEK_LOW, isNear52WeekLow } from '@/lib/buyFlag';
import { sortProtectionFirst, protectionStatus } from '@/lib/dividendProtection';
import { ProtectionHeading, ProtectionFigures, DividendRiskCaveat, ProtectionCheatSheet } from '@/components/DividendProtection';
import { usePaidFeatures } from '@/hooks/usePaidFeatures';
import { cn } from '@/lib/utils';

interface ConservativePlanProps {
  underperformers: StockAnalysis[];
  sharesMap: Record<string, number>;
  /** vetted alternatives that are not already in the portfolio */
  alternatives: Stock[];
  /** percent, e.g. 5 */
  targetYield: number;
  portfolioValue: number;
  portfolioIncome: number;
  onApply: (plan: Plan) => Promise<void>;
}

const pct = (decimal: number) => formatPercentage(decimal * 100);

/** One plan that brings the whole portfolio to its target, covering every underperformer. */
export function ConservativePlan({
  underperformers,
  sharesMap,
  alternatives,
  targetYield,
  portfolioValue,
  portfolioIncome,
  onApply,
}: ConservativePlanProps) {
  const { isPaid } = usePaidFeatures();
  const [open, setOpen] = useState(false);
  const [diversify, setDiversify] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const plan = useMemo(
    () =>
      open
        ? buildConservativePlan({
            underperformers: underperformers.map((u) => ({
              stock: u.stock,
              sharesHeld: sharesMap[u.stock.ticker] ?? 0,
            })),
            alternatives,
            targetYield: targetYield / 100,
            portfolioValue,
            portfolioIncome,
            diversify,
          })
        : null,
    [open, underperformers, sharesMap, alternatives, targetYield, portfolioValue, portfolioIncome, diversify],
  );

  const hasTrades = !!plan && plan.sales.length > 0 && plan.purchases.length > 0;
  const retainedStocks = plan
    ? underperformers.filter(
        ({ stock }) =>
          (sharesMap[stock.ticker] ?? 0) > 0 &&
          !plan.sales.some(({ stock: soldStock }) => soldStock.ticker === stock.ticker),
      )
    : [];
  const mask = (text: string) =>
    isPaid ? text : <span className="inline-block blur-[4px] select-none opacity-70">{text}</span>;

  return (
    <>
      <div
        data-testid="conservative-plan-card"
        className="p-5 rounded-xl gradient-card shadow-card border-[4px] border-primary/50 flex flex-col sm:flex-row sm:items-center gap-4"
      >
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <h3 className="text-base font-bold uppercase tracking-wider">Conservative plan — all at once</h3>
          </div>
          <p className="text-[13px] text-muted-foreground leading-relaxed">
            One plan for all {underperformers.length} underperforming stocks: sell the fewest shares needed to bring
            your portfolio&apos;s dividend income up to your {formatPercentage(targetYield)} target. Review it before
            anything changes.
          </p>
        </div>
        <Button className="shrink-0" onClick={() => setOpen(true)} data-testid="conservative-plan-open">
          Review the plan
        </Button>
      </div>

      <Dialog open={open} onOpenChange={(nextOpen) => { if (!savingRef.current) setOpen(nextOpen); }}>
        <DialogContent
          className="max-w-2xl max-h-[92vh] overflow-y-auto border-[4px] border-gray-500 pb-8"
          closeLabel="Back to Portfolio"
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              Conservative plan for all underperformers
            </DialogTitle>
            <DialogDescription>
              Sells the fewest shares needed to reach your {formatPercentage(targetYield)} target for the whole
              portfolio. Some underperformers may be left untouched.
            </DialogDescription>
          </DialogHeader>
          <ProtectionCheatSheet />
          <p className="text-xs text-muted-foreground">This plan minimizes shares sold to reach an income target; it may buy risk-group alternatives. The return checks describe history, not the future value of this plan.</p>

          <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-secondary/30 border-[3px] border-muted-foreground/40">
            <div>
              <Label htmlFor="plan-diversify-switch" className="text-sm font-semibold">
                Force diversification
              </Label>
              <p className="text-[12px] text-muted-foreground">
                Buy at least one share of every alternative in the plan (up to {MAX_PLAN_ALTERNATIVES}). This can mean
                selling more shares.
              </p>
            </div>
            <Switch
              id="plan-diversify-switch"
              checked={diversify}
              onCheckedChange={setDiversify}
              disabled={saving}
              className="border-[4px] data-[state=unchecked]:border-muted-foreground/60 [&>span]:bg-white"
            />
          </div>

          {plan && plan.message && (
            <p
              data-testid="conservative-plan-message"
              className={cn(
                'flex gap-2 text-[13px] leading-snug p-3 rounded-lg border-[3px]',
                plan.status === 'already-met'
                  ? 'border-yield-positive/50 text-yield-positive'
                  : 'border-amber-500/60 text-amber-500',
              )}
            >
              <Info className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{plan.message}</span>
            </p>
          )}

          {plan && hasTrades && (
            <div className="space-y-4" data-testid="conservative-plan-body">
              <div>
                <h4 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-yield-negative mb-2">
                  <ArrowDownRight className="w-4 h-4" /> Sell
                </h4>
                <div className="rounded-lg border-[3px] border-yield-negative/50 divide-y divide-border">
                  {plan.sales.map((s) => (
                    <div key={s.stock.ticker} className="flex items-center gap-3 p-3 text-sm" data-testid="plan-sale-row">
                      <span className="font-mono font-semibold w-16">{s.stock.ticker}</span>
                      <span className="flex-1">
                        {s.sharesSold.toLocaleString()} of {s.sharesHeld.toLocaleString()} {s.sharesHeld === 1 ? 'share' : 'shares'}
                        <span className="block text-[12px] text-muted-foreground">
                          Gives up {formatCurrency(s.incomeLost)} a year in dividends
                        </span>
                      </span>
                      <span className="font-mono">{formatCurrency(s.proceeds)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {retainedStocks.length > 0 && (
                <div data-testid="plan-retain-section">
                  <h4 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-muted-foreground mb-2">
                    <ShieldCheck className="w-4 h-4" /> Retain
                  </h4>
                  <div className="rounded-lg border-[3px] border-muted-foreground/40 divide-y divide-border">
                    {retainedStocks.map(({ stock }) => {
                      const shares = sharesMap[stock.ticker] ?? 0;
                      return (
                        <div key={stock.ticker} className="flex items-center gap-3 p-3 text-sm" data-testid="plan-retain-row">
                          <span className="font-mono font-semibold w-16">{stock.ticker}</span>
                          <span className="flex-1">
                            {shares.toLocaleString()} {shares === 1 ? 'share' : 'shares'}
                            <span className="block text-[12px] text-muted-foreground">Kept unchanged</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <h4 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-yield-positive mb-2">
                  <ArrowUpRight className="w-4 h-4" /> Buy
                </h4>
                <div className="rounded-lg border-[3px] border-yield-positive/50 divide-y divide-border">
                  {sortProtectionFirst(plan.purchases).map((p, idx, rows) => (
                    <Fragment key={p.stock.ticker}>
                    {(idx === 0 || (protectionStatus(p.stock) === 'steadier') !== (protectionStatus(rows[idx - 1].stock) === 'steadier')) && <ProtectionHeading status={protectionStatus(p.stock)} />}
                    <div key={p.stock.ticker} className="flex items-center gap-3 p-3 text-sm" data-testid="plan-purchase-row">
                      <span className="font-mono font-semibold w-16">{mask(p.stock.ticker)}</span>
                      <span className="flex-1">
                        {mask(`${p.shares.toLocaleString()} ${p.shares === 1 ? 'share' : 'shares'}`)}
                        <span className="block text-[12px] text-muted-foreground">
                          Adds {formatCurrency(p.income)} a year in dividends
                        </span>
                        {isNear52WeekLow(p.stock) && (
                          <Badge
                            variant="outline"
                            data-testid={`plan-buy-flag-${p.stock.ticker}`}
                            className="mt-1.5 text-[14px] px-2 py-0.5 border-yield-warning/80 bg-yield-warning/25 text-yield-warning gap-1 font-bold"
                            title={`Current price ${formatCurrency(p.stock.currentPrice)}; 52-week low ${formatCurrency(p.stock.yearLow ?? 0)}. Price flag only, not a guarantee.`}
                          >
                            <TrendingUp className="w-3 h-3" />
                            Near 52-week low · within ${BUY_FLAG_MAX_ABOVE_52_WEEK_LOW}
                          </Badge>
                        )}
                        <ProtectionFigures stock={p.stock} />
                      </span>
                      <span className="font-mono">{formatCurrency(p.cost)}</span>
                    </div>
                    </Fragment>
                  ))}
                </div>
              </div>

              <dl className="rounded-lg border-[3px] border-muted-foreground/40 p-3 text-sm grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5">
                <dt className="text-muted-foreground">Shares sold in total</dt>
                <dd className="font-mono text-right">{plan.totalSharesSold.toLocaleString()}</dd>
                <dt className="text-muted-foreground">Money from sales</dt>
                <dd className="font-mono text-right">{formatCurrency(plan.proceeds)}</dd>
                <dt className="text-muted-foreground">Cost of purchases</dt>
                <dd className="font-mono text-right">{formatCurrency(plan.totalCost)}</dd>
                <dt className="text-muted-foreground">Cash left over</dt>
                <dd className="font-mono text-right">{formatCurrency(plan.leftoverCash)}</dd>
                <dt className="text-muted-foreground pt-1.5 border-t border-border">Expected annual dividends</dt>
                <dd className="font-mono text-right pt-1.5 border-t border-border">
                  {formatCurrency(plan.incomeBefore)} → <span className="text-yield-positive">{formatCurrency(plan.incomeAfter)}</span>
                </dd>
                <dt className="text-muted-foreground">Portfolio income rate</dt>
                <dd className="font-mono text-right" data-testid="plan-yield-after">
                  {pct(plan.yieldBefore)} →{' '}
                  <span className={plan.status === 'ok' ? 'text-yield-positive' : 'text-amber-500'}>
                    {pct(plan.yieldAfter)}
                  </span>
                </dd>
              </dl>

              {plan.skippedTickers.length > 0 && (
                <p className="text-[12px] text-muted-foreground">
                  Left out because no share count is entered: {plan.skippedTickers.join(', ')}.
                </p>
              )}

              <p className="text-[12px] text-muted-foreground leading-snug">
                Figures use current prices and dividend rates, which can change. Updating applies this plan to your
                portfolio in Yield Guardian only — it does not place trades with your broker.
              </p>
              <DividendRiskCaveat />

              {isPaid ? (
                <Button
                  className="w-full gap-2"
                  data-testid="conservative-plan-apply"
                  disabled={saving}
                  onClick={async () => {
                    if (savingRef.current) return;
                    savingRef.current = true;
                    setSaving(true);
                    try {
                      await onApply(plan);
                      setOpen(false);
                    } catch {
                      // The caller shows the save error; keep the review open.
                    } finally {
                      savingRef.current = false;
                      setSaving(false);
                    }
                  }}
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  {saving ? 'Updating portfolio…' : 'Update my portfolio with this plan'}
                </Button>
              ) : (
                <Button
                  className="w-full"
                  onClick={() => window.dispatchEvent(new CustomEvent('yg:open-subscription'))}
                >
                  Subscribe to see the alternatives and use this plan
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

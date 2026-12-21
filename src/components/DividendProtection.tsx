import type { Stock } from '@/types/portfolio';
import { DIVIDEND_RISK_CAVEAT, protectionStatus, type ProtectionStatus } from '@/lib/dividendProtection';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export const PROTECTION_TESTS = [
  ['Usable price and yield', 'Exclude prices more than 7 days old and yields above 50%, which are treated as bad data.'],
  ['Two completed years of dividends', 'Check the two most recent completed years available: at least two payments in each, with no annual dividend drop greater than 10%. A Stable badge describes dividends, not share-price safety.'],
  ['Still paying dividends', 'Require a dividend dated within the last 120 days.'],
  ['Meets your yield target', 'Expected annual dividend per share ÷ current share price × 100 must meet your chosen target. This is income yield, not total return.'],
  ['Twelve-month total return', 'Calculate (ending closing price − starting closing price + historical dividends per share) ÷ starting closing price × 100. This reveals longer declines that dividends did not cover.'],
  ['Six-month total return', 'Use the same formula over six months to detect a more recent decline. Both returns must be greater than zero for the steadier group. Zero or a negative result stays visible under the risk heading; incomplete data is marked unverified.'],
  ['Order the stock choices', 'Steadier stocks first, then risk/unverified stocks, in suggested alternatives, the budget picker and new-portfolio setup. Within each group, Aggressive lists higher yields first; Conservative lists yields closest to the target first. When a budget has fewer portions than selected stocks, funding follows that same order. Smart pick still maximizes income (Aggressive) or sells the fewest shares to reach the portfolio target (Conservative); these are income calculations, not guarantees about share value.'],
  ['Near 52-week low', 'Show the amber label within $1 of the reported low. It is supporting price information only, not an instruction to buy, and never overrides the return tests.'],
];

export function ProtectionCheatSheet() {
  return <Dialog>
    <DialogTrigger asChild><Button variant="outline" size="sm">How the stock tests work</Button></DialogTrigger>
    <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
      <DialogHeader><DialogTitle>Yield Guardian stock tests — cheat sheet</DialogTitle></DialogHeader>
      <ol className="list-decimal pl-5 space-y-3 text-sm">
        {PROTECTION_TESTS.map(([title, detail]) => <li key={title}><strong>{title}</strong><p className="text-muted-foreground mt-1">{detail}</p></li>)}
      </ol>
      <p className="text-xs text-muted-foreground">Historical returns use closing prices and the feed’s ex-dividend dates, without reinvestment, taxes or fees. They are not your personal purchase return. Future-dated dividends are excluded. Earnings/debt coverage and price-fall stress tests are not included.</p>
      <DividendRiskCaveat />
    </DialogContent>
  </Dialog>;
}

export function ProtectionHeading({ status }: { status: ProtectionStatus }) {
  const steady = status === 'steadier';
  return <div className={`rounded-lg border-[3px] p-3 ${steady ? 'border-yield-positive/50 bg-yield-positive/5' : 'border-yield-warning/60 bg-yield-warning/10'}`}>
    <h4 className={`font-bold text-sm ${steady ? 'text-yield-positive' : 'text-yield-warning'}`}>
      {steady ? 'Steadier stocks that meet your yield target' : 'Risk warning — dividend income may not cover a fall in share value'}
    </h4>
    <p className="text-xs text-muted-foreground mt-1">{steady
      ? 'These stocks had positive total returns over both six and twelve months. Their past prices and dividends showed dividends covering any price decline; this does not predict or protect future portfolio value.'
      : 'These alternatives did not show positive total returns on both checks, or could not be verified. They remain available, but a high yield does not mean their share value is protected.'}</p>
  </div>;
}

export function ProtectionFigures({ stock }: { stock: Stock }) {
  const check = stock.protection;
  const show = (value: number | undefined) => value === undefined ? 'Unverified' : `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
  return <div className="mt-2 text-xs" data-testid={`protection-${stock.ticker}`}>
    <p className="font-mono">Total return: 6 months {show(check?.sixMonth?.percent)} · 12 months {show(check?.twelveMonth?.percent)}</p>
    <p className={`mt-1 ${protectionStatus(stock) === 'steadier' ? 'text-yield-positive' : 'text-yield-warning'}`}>
      {protectionStatus(stock) === 'steadier' ? 'Dividends covered any price decline in both periods.'
        : protectionStatus(stock) === 'risk' ? 'At least one period was not positive: dividends did not more than cover the price decline.'
        : 'Return history incomplete or unavailable — protection not verified.'}
    </p>
    {check?.twelveMonth && <p className="text-muted-foreground mt-1">12-month window: {check.twelveMonth.startDate} to {check.twelveMonth.endDate}. Historical, not a forecast.</p>}
  </div>;
}

export function DividendRiskCaveat() {
  return <p className="text-xs leading-relaxed border-t border-yield-warning/40 pt-3 mt-3" data-testid="dividend-risk-caveat">{DIVIDEND_RISK_CAVEAT}</p>;
}
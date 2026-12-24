import type { Stock } from '@/types/portfolio';
import { DIVIDEND_RISK_CAVEAT, protectionStatus, type ProtectionStatus } from '@/lib/dividendProtection';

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
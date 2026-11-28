import { Stock } from '@/types/portfolio';
import { formatCurrency, formatPercentage, calculateDividendYield } from '@/lib/portfolioUtils';
import { Wallet, TrendingUp, AlertCircle, Target } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { HelpTooltip } from '@/components/HelpTooltip';

interface PortfolioStatsProps {
  stocks: Stock[];
  sharesMap?: Record<string, number | null>;
  targetYield: number;
  underperformerCount: number;
  helpEnabled?: boolean;
  /** Cash left over from the last budget-driven purchase, if any. */
  cashLeftover?: number | null;
}

const STAT_HELP: Record<string, { text: string; side: 'top' | 'bottom' | 'left' | 'right' }> = {
  'Portfolio Value': {
    text: 'These are the total market value of all investments in the portfolio at a given time.',
    side: 'bottom',
  },
  'Expected Annual Dividends': {
    text: 'This is the total amount of dividend income the portfolio investment pays over one year.',
    side: 'bottom',
  },
  'Your Portfolio Income Rate': {
    text: 'Weighted Average (total dividends ÷ portfolio value × 100). This reflects the true portfolio yield based on position sizes.',
    side: 'bottom',
  },
  'Underperformers': {
    text: 'Shows the current number of underperforming stocks.',
    side: 'bottom',
  },
};

interface StatEntry {
  label: string;
  value: string;
  icon: LucideIcon;
  color: string;
  subtitle?: string;
  extraLabel?: string;
  extraValue?: string;
}

export function PortfolioStats({
  stocks,
  sharesMap = {},
  targetYield,
  underperformerCount,
  cashLeftover,
}: PortfolioStatsProps) {
  const totalValue = stocks.reduce((sum, s) => {
    const shares = sharesMap[s.ticker] ?? 1;
    return sum + s.currentPrice * shares;
  }, 0);
  const totalDividends = stocks.reduce((sum, s) => {
    const shares = sharesMap[s.ticker] ?? 1;
    return sum + s.annualDividend * shares;
  }, 0);
  const avgYield = totalValue > 0
    ? (totalDividends / totalValue) * 100
    : 0;

  const cashLeftoverText =
    typeof cashLeftover === 'number' && cashLeftover > 0.005 ? formatCurrency(cashLeftover) : null;

  const stats: StatEntry[] = [
    {
      label: 'Portfolio Value',
      value: formatCurrency(totalValue),
      icon: Wallet,
      color: 'text-foreground',
      extraLabel: cashLeftoverText ? 'Cash left over from purchase' : undefined,
      extraValue: cashLeftoverText ?? undefined,
    },
    {
      label: 'Expected Annual Dividends',
      value: formatCurrency(totalDividends),
      icon: TrendingUp,
      color: 'text-yield-positive',
    },
    {
      label: 'Your Portfolio Income Rate',
      subtitle: stocks.length === 0
        ? 'Add stocks to see your rate'
        : avgYield >= targetYield
          ? 'You are meeting your goal'
          : 'You are below your goal',
      value: formatPercentage(avgYield),
      icon: Target,
      color: stocks.length === 0
        ? 'text-muted-foreground'
        : avgYield >= targetYield
          ? 'text-yield-positive'
          : 'text-yield-warning',
    },
    {
      label: 'Underperformers',
      value: underperformerCount.toString(),
      icon: AlertCircle,
      color: underperformerCount > 0 ? 'text-yield-negative' : 'text-yield-positive',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 auto-rows-fr">
      {stats.map((stat) => {
        const help = STAT_HELP[stat.label];
        const card = (
          <div
            className="p-4 rounded-xl gradient-card shadow-card border-[4px] border-muted-foreground/50 transition-all duration-200 hover:border-muted-foreground/70 hover:scale-[1.03] hover:-translate-y-1 hover:shadow-elevated active:scale-[0.97] h-[180px] flex flex-col"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className={cn('p-2 rounded-lg bg-secondary/50', stat.color)}>
                <stat.icon className="w-4 h-4" />
              </div>
              <span className="text-[20px] font-medium text-muted-foreground">{stat.label}</span>
            </div>
            <p className={cn('font-mono font-semibold text-xl', stat.color)}>
              {stat.value}
            </p>
            {stat.subtitle && (
              <p className={cn('text-[16px] mt-1', stat.color)}>{stat.subtitle}</p>
            )}
            {stat.extraLabel && (
              <div className="mt-2">
                <p className="text-[13px] leading-tight text-muted-foreground">{stat.extraLabel}</p>
                <p className="font-mono text-[15px] font-semibold leading-tight text-foreground">
                  {stat.extraValue}
                </p>
              </div>
            )}
          </div>
        );

        return help ? (
          <HelpTooltip key={stat.label} text={help.text} side={help.side}>
            {card}
          </HelpTooltip>
        ) : (
          <div key={stat.label} className="h-full">{card}</div>
        );
      })}
    </div>
  );
}

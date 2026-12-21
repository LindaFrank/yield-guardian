import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Target, FileDown, TrendingDown, Sparkles, Search, Loader2, X } from 'lucide-react';
import { Stock } from '@/types/portfolio';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { marketStocks as mockMarketStocks } from '@/data/mockData';
import { 
  analyzeStock, 
  scanPortfolioForUnderperformers, 
  suggestReplacements,
} from '@/lib/portfolioUtils';
import { generatePortfolioReport } from '@/lib/generatePortfolioReport';
import { Header } from '@/components/Header';
import { PortfolioStats } from '@/components/PortfolioStats';
import { YieldTargetSlider } from '@/components/YieldTargetSlider';
import { StockCard } from '@/components/StockCard';
import { StockCardDirectionsNote } from '@/components/StockCardDirectionsNote';
import { UnderperformersList } from '@/components/UnderperformersList';
import { UnderperformersPanel } from '@/components/UnderperformersPanel';
import { ReplacementSuggestions } from '@/components/ReplacementSuggestions';
import { IncomeImpact } from '@/components/IncomeImpact';
import { ConservativePlan } from '@/components/ConservativePlan';
import type { ConservativePlan as ConservativePlanResult } from '@/lib/conservativePlan';
import { applyConservativePlan } from '@/lib/applyConservativePlan';
import { IncomeYTD } from '@/components/IncomeYTD';
import { AddStockModal } from '@/components/AddStockModal';
import { ImportStocksModal } from '@/components/ImportStocksModal';
import { EmptyPortfolio } from '@/components/EmptyPortfolio';
import { BudgetSetupCard } from '@/components/BudgetPlannerCard';
import { loadCashLeftover, saveCashLeftover, clearCashLeftover } from '@/lib/cashLeftover';
import type { BudgetMode } from '@/lib/budgetAllocator';
import { HelpTooltip } from '@/components/HelpTooltip';
import { HelpIconToggle } from '@/components/HelpIconToggle';
import { PdfReportPreview } from '@/components/PdfReportPreview';
import { QuickStartSlideshow } from '@/components/QuickStartSlideshow';
import quickStartPdf from '@/assets/quick-start-create-v3.pdf.asset.json';
import qsg1 from '@/assets/quick-start-create-v3-1.jpg.asset.json';
import qsg2 from '@/assets/quick-start-create-v3-2.jpg.asset.json';
import qsg3 from '@/assets/quick-start-create-v3-3.jpg.asset.json';
import qsg4 from '@/assets/quick-start-create-v3-4.jpg.asset.json';
import qsg5 from '@/assets/quick-start-create-v3-5.jpg.asset.json';
import qsg6 from '@/assets/quick-start-create-v3-6.jpg.asset.json';
import qsg7 from '@/assets/quick-start-create-v3-7.jpg.asset.json';
import qsg8 from '@/assets/quick-start-create-v3-8.jpg.asset.json';

import quickStartImportPdf from '@/assets/quick-start-import-v3.pdf.asset.json';
import qsi1 from '@/assets/quick-start-import-v3-01.jpg.asset.json';
import qsi2 from '@/assets/quick-start-import-v3-02.jpg.asset.json';
import qsi3 from '@/assets/quick-start-import-v3-03.jpg.asset.json';
import qsi4 from '@/assets/quick-start-import-v3-04.jpg.asset.json';
import qsi5 from '@/assets/quick-start-import-v3-05.jpg.asset.json';
import qsi6 from '@/assets/quick-start-import-v3-06.jpg.asset.json';
import qsi7 from '@/assets/quick-start-import-v3-07.jpg.asset.json';
import qsi8 from '@/assets/quick-start-import-v3-08.jpg.asset.json';
import qsi9 from '@/assets/quick-start-import-v3-09.jpg.asset.json';
import qsi10 from '@/assets/quick-start-import-v3-10.jpg.asset.json';
import qsi11 from '@/assets/quick-start-import-v3-11.jpg.asset.json';

const quickStartPages = [qsg1, qsg2, qsg3, qsg4, qsg5, qsg6, qsg7, qsg8];
const quickStartImportPages = [qsi1, qsi2, qsi3, qsi4, qsi5, qsi6, qsi7, qsi8, qsi9, qsi10, qsi11];
import { useStockQuotes, useDividendProtection } from '@/hooks/useStockData';
import { yieldTargetMatches } from '@/lib/yieldTargetMatches';
import { readYieldTarget, withYieldTarget } from '@/lib/yieldTargetState';
import { HIGH_YIELD_CANDIDATES, HIGH_YIELD_CANDIDATE_TICKERS } from '@/data/highYieldCandidates';
import { feedLabels } from '@/lib/feedLabels';
import { useUserTickers, useUserStocksWithShares, useAddTicker, useRemoveTicker, useUpdateShares, type UserStockEntry } from '@/hooks/usePortfolio';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { logPortfolioSnapshot, logReplacementEvent, markDailySnapshotLogged, trackEvent } from '@/lib/analytics';
import { SubscriptionModal, loadPendingGuestPortfolio, clearPendingGuestPortfolio } from '@/components/SubscriptionModal';
import { FreeTrialNotice } from '@/components/FreeTrialNotice';
import { DemoFeedbackModal } from '@/components/DemoFeedbackModal';

import { supabase } from '@/integrations/supabase/client';


// Built-in market list plus well-known high-yield stocks. Each is shown only
// while its live data passes Yield Guardian's tests (see yieldTargetMatches).
const ALL_MARKET_TICKERS = Array.from(
  new Set([...mockMarketStocks.map((s) => s.ticker), ...HIGH_YIELD_CANDIDATE_TICKERS])
);
const sectorFor = (ticker: string) =>
  mockMarketStocks.find((m) => m.ticker === ticker)?.sector ||
  HIGH_YIELD_CANDIDATES.find((c) => c.ticker === ticker)?.sector;

const Index = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const { data: savedTickers, isLoading: tickersLoading } = useUserTickers();
  const addTicker = useAddTicker();
  const removeTicker = useRemoveTicker();
  const updateShares = useUpdateShares();
  const { data: stocksWithShares } = useUserStocksWithShares();


  // Guest mode: no account — portfolio lives in local state for this session only
  const isGuest = !user;
  const [guestTickers, setGuestTickers] = useState<string[]>([]);
  const [guestShares, setGuestShares] = useState<Record<string, number | null>>({});

  const setGuestShareValue = useCallback((ticker: string, shares: number | null) => {
    setGuestShares((prev) => ({ ...prev, [ticker]: shares }));
  }, []);

  // Use saved tickers if logged in and loaded, otherwise the guest session list
  const tickers = useMemo(() => {
    if (isGuest) return guestTickers;
    if (tickersLoading) return [];
    return savedTickers && savedTickers.length > 0 ? savedTickers : [];
  }, [isGuest, guestTickers, tickersLoading, savedTickers]);

  const sharesList = useMemo<UserStockEntry[]>(() => {
    if (isGuest) {
      return guestTickers.map((ticker) => ({ ticker, shares_owned: guestShares[ticker] ?? null }));
    }
    return stocksWithShares ?? [];
  }, [isGuest, guestTickers, guestShares, stocksWithShares]);

  // Candidate tickers = market stocks NOT already in the portfolio
  const candidateTickers = useMemo(
    () => ALL_MARKET_TICKERS.filter((t) => !tickers.includes(t)),
    [tickers]
  );


  const [stocks, setStocks] = useState<Stock[]>([]);
  const targetYield = readYieldTarget(searchParams);
  const setTargetYield = (value: number) => {
    setSearchParams((current) => withYieldTarget(current, value), { replace: true });
  };
  const [selectedUnderperformer, setSelectedUnderperformer] = useState<Stock | null>(null);
  const [addStockOpen, setAddStockOpen] = useState(false);
  const [findStocksStep, setFindStocksStep] = useState(3);
  const [showFindStocksFlow, setShowFindStocksFlow] = useState(false);
  const [budgetStockPickerOpen, setBudgetStockPickerOpen] = useState(false);
  const [yieldDialogOpen, setYieldDialogOpen] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');
  const [budgetMode, setBudgetMode] = useState<BudgetMode>('even');
  const parsedDashboardBudget = budgetInput.trim() === '' ? 0 : parseFloat(budgetInput);
  const hasDashboardBudget = Number.isFinite(parsedDashboardBudget) && parsedDashboardBudget > 0;
  const openBudgetStockPicker = () => {
    setBudgetStockPickerOpen(true);
  };
  const cashLeftoverKey = user?.id ?? 'guest';
  const [cashLeftover, setCashLeftover] = useState<number | null>(null);

  // The change left by the last budget-driven purchase stays visible across reloads.
  useEffect(() => {
    setCashLeftover(loadCashLeftover(cashLeftoverKey));
  }, [cashLeftoverKey]);

  const handleBudgetPurchase = useCallback((leftoverCash: number) => {
    setCashLeftover(leftoverCash);
    saveCashLeftover(cashLeftoverKey, leftoverCash);
  }, [cashLeftoverKey]);
  const [reportGenerating, setReportGenerating] = useState(false);
  const [reportBytes, setReportBytes] = useState<Uint8Array | null>(null);
  const [quickStartOpen, setQuickStartOpen] = useState(false);
  const [quickStartImportOpen, setQuickStartImportOpen] = useState(false);
  const [subscriptionOpen, setSubscriptionOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [replacementDialogOpen, setReplacementDialogOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [actionBarScrolled, setActionBarScrolled] = useState(false);



  // Σ IncomeDelta_Y across underperformers (keyed by ticker, last-known per stock)
  const [incomeDeltaByTicker, setIncomeDeltaByTicker] = useState<Record<string, number>>({});

  // Wizard is done if user has saved tickers OR has already dismissed it this session
  const [wizardDismissed, setWizardDismissed] = useState(false);
  const portfolioLoading = isGuest ? false : tickersLoading;
  const wizardDone = wizardDismissed || (!portfolioLoading && tickers.length > 0);
  const showStockFinder = !wizardDone || showFindStocksFlow;
  const { toast } = useToast();

  // Fetch live data for portfolio tickers
  const { data: liveStocks, isLoading, error, feed } = useStockQuotes(tickers);

  // Fetch live quotes for candidate alternative stocks
  const { data: liveCandidates } = useStockQuotes(candidateTickers);
  const protectionPool = useMemo(() => [...(liveCandidates ?? []), ...(liveStocks ?? [])], [liveCandidates, liveStocks]);
  const { stocks: protectedCandidates } = useDividendProtection(protectionPool);

  // What the app may say about its prices depends on which feed answered.
  const labels = feedLabels(feed);

  // Keep local portfolio state in sync when user/account tickers change
  useEffect(() => {
    // While the saved portfolio is still loading, keep whatever is on screen —
    // clearing here would make an existing portfolio flash away on reload.
    if (portfolioLoading) return;

    // Critical for new accounts: never keep stale stocks from a previous session/user
    if (tickers.length === 0) {
      setStocks([]);
      setSelectedUnderperformer(null);
      return;
    }


    setStocks((prev) => {
      // Always drop any ticker that is no longer in the portfolio list, even
      // while the fresh live quote is still loading. This prevents a removed
      // card from lingering until the next quote response arrives.
      const stillRelevant = prev.filter((s) => tickers.includes(s.ticker));

      if (liveStocks && liveStocks.length > 0) {
        const merged = liveStocks
          // Never show a holding that is no longer in the portfolio list (e.g. a
          // just-removed ticker still present in a cached quote response).
          .filter((live) => tickers.includes(live.ticker))
          .map((live) => {
            return {
              ...live,
              sector: live.sector || sectorFor(live.ticker) || 'Unknown',
            };
          });
        return merged;
      }

      return stillRelevant;
    });
  }, [tickers, liveStocks, portfolioLoading]);


  // Track whether we've already notified the user that the feed went live
  const feedNotifiedRef = useRef(false);

  useEffect(() => {
    if (
      !feedNotifiedRef.current &&
      liveStocks &&
      liveStocks.length > 0 &&
      liveStocks.some((s) => s.currentPrice > 0)
    ) {
      feedNotifiedRef.current = true;
      toast({
        title: labels.toastTitle,
        description: labels.toastDescription,
      });
    }
  }, [liveStocks, labels]);

  useEffect(() => {
    if (error) {
      toast({
        title: labels.errorTitle,
        description: 'Using cached data. Will retry automatically.',
        variant: 'destructive',
      });
    }
  }, [error, labels]);

  // Fade/blur the action bar as the user scrolls so it doesn't dominate the view.
  useEffect(() => {
    const handleScroll = () => setActionBarScrolled(window.scrollY > 80);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // After a successful checkout from the guest "Save my portfolio" flow,

  // persist the guest portfolio to the newly-subscribed user's account.
  useEffect(() => {
    // Arrives either from checkout or straight from the free-month sign-up (no card).
    const checkoutSuccess = searchParams.get('checkout') === 'success' || searchParams.get('saved') === 'guest';
    if (!checkoutSuccess || !user) return;

    const pending = loadPendingGuestPortfolio();
    if (!pending || pending.tickers.length === 0) {
      clearPendingGuestPortfolio();
      searchParams.delete('checkout');
      searchParams.delete('saved');
      searchParams.delete('session_id');
      setSearchParams(searchParams, { replace: true });
      return;
    }

    let saved = 0;
    const save = async () => {
      for (const ticker of pending.tickers) {
        const shares = pending.shares[ticker] ?? null;
        const { error } = await supabase
          .from('user_stocks')
          .insert({ user_id: user.id, ticker, shares_owned: shares });
        if (!error) saved++;
      }
      clearPendingGuestPortfolio();
      queryClient.invalidateQueries({ queryKey: ['user-stocks'] });
      queryClient.invalidateQueries({ queryKey: ['user-stocks-shares'] });
      searchParams.delete('checkout');
      searchParams.delete('saved');
      searchParams.delete('session_id');
      setSearchParams(searchParams, { replace: true });
      toast({
        title: 'Portfolio saved',
        description: `${saved} of ${pending.tickers.length} holdings saved to your account. Welcome to Yield Guardian!`,
      });
    };
    save();
  }, [searchParams, setSearchParams, user, toast, queryClient]);

  const stockAnalyses = useMemo(
    () => stocks.map((stock) => analyzeStock(stock, targetYield)),
    [stocks, targetYield]
  );

  const underperformers = useMemo(
    () => scanPortfolioForUnderperformers(stocks, targetYield),
    [stocks, targetYield]
  );

  // Σ_total_gain = sum of latest IncomeDelta_Y across underperformers user has previewed
  const totalIncomeGain = useMemo(() => {
    const underTickers = new Set(underperformers.map((u) => u.stock.ticker));
    return Object.entries(incomeDeltaByTicker).reduce(
      (sum, [t, v]) => (underTickers.has(t) ? sum + v : sum),
      0,
    );
  }, [incomeDeltaByTicker, underperformers]);

  const anyDialogOpen =
    addStockOpen ||
    replacementDialogOpen ||
    budgetStockPickerOpen ||
    yieldDialogOpen ||
    quickStartOpen ||
    quickStartImportOpen ||
    feedbackOpen ||
    subscriptionOpen ||
    Boolean(reportBytes) ||
    importModalOpen;

  // Current portfolio dividend income & projected new yield after applying gains

  const portfolioStats = useMemo(() => {
    const sharesMap = Object.fromEntries(
      sharesList.map((s) => [s.ticker, s.shares_owned ?? 0]),
    );
    let value = 0;
    let income = 0;
    stocks.forEach((s) => {
      const sh = sharesMap[s.ticker] ?? 0;
      value += sh * s.currentPrice;
      income += sh * s.annualDividend;
    });
    const newIncome = income + totalIncomeGain;
    const newYield = value > 0 ? (newIncome / value) * 100 : 0;
    return { value, income, newIncome, newYield };
  }, [stocks, stocksWithShares, totalIncomeGain]);

  // Daily portfolio snapshot for admin analytics (avg improvement over time)
  useEffect(() => {
    if (!user || stocks.length === 0 || portfolioStats.value <= 0) return;
    if (!markDailySnapshotLogged(user.id)) return;
    const currentYield = portfolioStats.value > 0 ? (portfolioStats.income / portfolioStats.value) * 100 : 0;
    logPortfolioSnapshot({
      userId: user.id,
      portfolioValue: portfolioStats.value,
      annualIncome: portfolioStats.income,
      weightedYield: currentYield,
      numPositions: stocks.length,
      numUnderperformers: underperformers.length,
      reason: 'daily',
    });
  }, [user, stocks.length, portfolioStats.value, portfolioStats.income, underperformers.length]);


  // Build a live market stocks pool for alternative suggestions
  const liveMarketStocks = useMemo(() => {
    if (protectedCandidates.length === 0) return [];
    return protectedCandidates.map((live) => {
      return {
        ...live,
        sector: live.sector || sectorFor(live.ticker) || 'Unknown',
      };
    });
  }, [protectedCandidates]);

  // Build default candidate list from either live or mock data
  const candidatePool = useMemo(() => {
    const portfolioTickers = stocks.map((s) => s.ticker);
    const pool = liveMarketStocks.length > 0 ? liveMarketStocks : mockMarketStocks;
    return pool.filter((s) => !portfolioTickers.includes(s.ticker));
  }, [liveMarketStocks, stocks]);

  const replacements = useMemo(() => {
    if (selectedUnderperformer) {
      const marketPool = liveMarketStocks.length > 0 ? liveMarketStocks : mockMarketStocks;
      // Merge currently-held stocks into the pool so they can appear as
      // "add more of what you own" options (flagged as alreadyHeld).
      const merged = [...marketPool];
      stocks.forEach((s) => {
        if (!merged.find((m) => m.ticker === s.ticker)) merged.push(s);
      });
      return suggestReplacements(
        selectedUnderperformer,
        merged,
        targetYield,
        stocks.map((s) => s.ticker)
      );
    }
    // Default suggestions: highest-yield candidates that pass every test
    // (2-year stability, actively paying, fresh price, plausible yield).
    return yieldTargetMatches(candidatePool, targetYield);
  }, [selectedUnderperformer, stocks, targetYield, liveMarketStocks, candidatePool]);

  const handleRemoveStock = (ticker: string) => {
    setStocks((prev) => prev.filter((s) => s.ticker !== ticker));
    if (selectedUnderperformer?.ticker === ticker) {
      setSelectedUnderperformer(null);
    }
    // Any previously-previewed income deltas referenced the prior portfolio
    // composition; invalidate them so "New portfolio yield" stays accurate.
    setIncomeDeltaByTicker({});
    if (isGuest) {
      setGuestTickers((prev) => prev.filter((t) => t !== ticker));
      setGuestShares((prev) => {
        const next = { ...prev };
        delete next[ticker];
        return next;
      });
      return;
    }

    // Optimistically update React Query cache so the ticker list drops the
    // removed stock before the next render. This prevents the live-feed sync
    // effect from briefly restoring the deleted card while the mutation's
    // optimistic update is still pending.
    if (user) {
      const tickersKey = ['user-stocks', user.id];
      const sharesKey = ['user-stocks-shares', user.id];
      queryClient.setQueryData<string[]>(tickersKey, (prev) => prev?.filter((t) => t !== ticker) ?? []);
      queryClient.setQueryData<{ ticker: string; shares_owned: number }[]>(sharesKey, (prev) =>
        prev?.filter((s) => s.ticker !== ticker) ?? []
      );
    }

    removeTicker.mutate(ticker, {
      onError: () => {
        toast({
          title: `Couldn't remove ${ticker}`,
          description: 'We could not save that change. Please check your connection and try again.',
          variant: 'destructive',
        });
      },
    });

  };

  const handleResetGuestPortfolio = () => {
    setGuestTickers([]);
    setGuestShares({});
    setStocks([]);
    setSelectedUnderperformer(null);
    setIncomeDeltaByTicker({});
    setWizardDismissed(false);
    setShowFindStocksFlow(false);
    setFindStocksStep(3);
    setReportBytes(null);
    setReplacementDialogOpen(false);
    setCashLeftover(null);
    clearCashLeftover(cashLeftoverKey);
    trackEvent('guest_portfolio_reset', {
      category: 'guest',
      label: 'start over',
      userId: null,
    });
    toast({
      title: 'Demo reset',
      description: 'Your temporary portfolio has been cleared. Start fresh whenever you like.',
    });
  };

  const handleSellShares = (ticker: string, sellShares: number) => {
    const currentShares = sharesList.find((s) => s.ticker === ticker)?.shares_owned ?? 0;
    const remainingShares = Math.max(0, currentShares - Math.floor(sellShares));

    setIncomeDeltaByTicker({});
    if (remainingShares > 0) {
      if (isGuest) setGuestShareValue(ticker, remainingShares);
      else updateShares.mutate({ ticker, shares: remainingShares });
      return;
    }

    handleRemoveStock(ticker);
  };

  const handleAddStock = (stock: Stock, shares?: number) => {
    if (!stocks.find((s) => s.ticker === stock.ticker)) {
      setStocks((prev) => [...prev, stock]);
      // Invalidate stale projected gains — they were computed against the
      // previous portfolio value/income.
      setIncomeDeltaByTicker({});
      if (isGuest) {
        setGuestTickers((prev) => (prev.includes(stock.ticker) ? prev : [...prev, stock.ticker]));
        if (shares !== undefined) setGuestShareValue(stock.ticker, shares);
      } else {
        addTicker.mutate({ ticker: stock.ticker, shares });
      }
    }
  };

  // Alternatives the coordinated Conservative plan may buy: the same vetted
  // list as a single stock's alternatives, minus anything already owned.
  const planAlternatives = useMemo(() => {
    if (underperformers.length === 0) return [];
    const marketPool = liveMarketStocks.length > 0 ? liveMarketStocks : mockMarketStocks;
    return suggestReplacements(
      underperformers[0].stock,
      marketPool,
      targetYield,
      stocks.map((s) => s.ticker),
    )
      .filter((c) => !c.alreadyHeld)
      .map((c) => c.stock);
  }, [underperformers, liveMarketStocks, targetYield, stocks]);

  const handleApplyConservativePlan = async (plan: ConservativePlanResult) => {
    let savingStarted = false;
    try {
      await applyConservativePlan(plan, tickers.length, {
        sell: async (sale) => {
          savingStarted = true;
          const remaining = Math.max(0, sale.sharesHeld - sale.sharesSold);
          if (isGuest) {
            if (remaining > 0) setGuestShareValue(sale.stock.ticker, remaining);
            else handleRemoveStock(sale.stock.ticker);
          } else if (remaining > 0) {
            await updateShares.mutateAsync({ ticker: sale.stock.ticker, shares: remaining });
          } else {
            await removeTicker.mutateAsync(sale.stock.ticker);
          }
        },
        buy: async (purchase) => {
          savingStarted = true;
          if (isGuest) handleAddStock(purchase.stock, purchase.shares);
          else await addTicker.mutateAsync({ ticker: purchase.stock.ticker, shares: purchase.shares });
        },
      });
    } catch (error) {
      toast({
        title: savingStarted ? 'The plan was not fully saved' : 'Could not update this plan',
        description: savingStarted
          ? 'Some holdings may have changed. Review your portfolio before trying again.'
          : error instanceof Error ? error.message : 'Please review the plan and try again.',
        variant: 'destructive',
      });
      throw error;
    } finally {
      if (user) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['user-stocks', user.id] }),
          queryClient.invalidateQueries({ queryKey: ['user-stocks-shares', user.id] }),
        ]);
      }
      setIncomeDeltaByTicker({});
    }
    if (plan.leftoverCash > 0.005) {
      handleBudgetPurchase(Math.round(((cashLeftover ?? 0) + plan.leftoverCash) * 100) / 100);
    }
    if (user) {
      logReplacementEvent({
        userId: user.id,
        fromTicker: plan.sales.map((s) => s.stock.ticker).join('+'),
        toTicker: plan.purchases.map((p) => p.stock.ticker).join('+'),
        sharesSold: plan.totalSharesSold,
        sharesBought: plan.purchases.reduce((sum, p) => sum + p.shares, 0),
        incomeDelta: plan.incomeDelta,
        yieldDelta: (plan.yieldAfter - plan.yieldBefore) * 100,
        mode: plan.diversify ? 'conservative-plan-diversified' : 'conservative-plan',
      });
    }
    trackEvent('conservative_plan_applied', {
      category: 'replacement',
      label: `${plan.sales.length} sold, ${plan.purchases.length} bought`,
      userId: user?.id ?? null,
    });
    toast({
      title: 'Portfolio updated',
      description: `Sold ${plan.totalSharesSold.toLocaleString()} shares and added ${plan.purchases
        .map((p) => p.stock.ticker)
        .join(', ')}. Remember to place these trades with your broker.`,
    });
  };

  const handleSelectUnderperformer = (stock: Stock) => {

    trackEvent('alternatives_reviewed', { category: 'replacement', label: stock.ticker, userId: user?.id ?? null });
    setSelectedUnderperformer(stock);
    setReplacementDialogOpen(true);
  };

  useEffect(() => {
    const openCreate = () => setQuickStartOpen(true);
    const openImport = () => setQuickStartImportOpen(true);
    const openSub = () => setSubscriptionOpen(true);
    const openFeedback = () => setFeedbackOpen(true);
    window.addEventListener('yg:open-quick-start-create', openCreate);
    window.addEventListener('yg:open-quick-start-import', openImport);
    window.addEventListener('yg:open-subscription', openSub);
    window.addEventListener('yg:open-demo-feedback', openFeedback);
    return () => {
      window.removeEventListener('yg:open-quick-start-create', openCreate);
      window.removeEventListener('yg:open-quick-start-import', openImport);
      window.removeEventListener('yg:open-subscription', openSub);
      window.removeEventListener('yg:open-demo-feedback', openFeedback);
    };
  }, []);

  const handleGenerateReport = async () => {
    setReportGenerating(true);
    try {
      const pdfBytes = await generatePortfolioReport({
        stocks,
        sharesMap: Object.fromEntries(
          sharesList.map((s) => [s.ticker, s.shares_owned])
        ),
        targetYield,
        underperformers,
        getReplacements: (stock) =>
          suggestReplacements(stock, liveMarketStocks, targetYield, stocks.map((s) => s.ticker)),
      });
      setReportBytes(pdfBytes);
      trackEvent('report_generated', { category: 'report', label: `${underperformers.length} underperformers`, userId: user?.id ?? null });
    } catch (err) {
      console.error('Report generation failed:', err);
      toast({ title: 'Report Error', description: String(err), variant: 'destructive' });
    } finally {
      setReportGenerating(false);
    }
  };

  const handleDownloadReport = () => {
    if (!reportBytes) return;
    trackEvent('report_printed', { category: 'report', userId: user?.id ?? null });
    const filename = `yield-guardian-portfolio-report-${new Date().toISOString().slice(0, 10)}.pdf`;
    let binary = '';
    const chunkSize = 0x8000;
    for (let offset = 0; offset < reportBytes.length; offset += chunkSize) {
      binary += String.fromCharCode(...reportBytes.subarray(offset, offset + chunkSize));
    }
    window.localStorage.setItem(
      'yield-guardian-report-download',
      JSON.stringify({ filename, base64: window.btoa(binary) }),
    );
    window.open(`${window.location.origin}/download-report`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-background">
      
      <Header onGuestReset={handleResetGuestPortfolio} />


      <Dialog open={quickStartOpen} onOpenChange={(o) => setQuickStartOpen(o)}>
        <DialogContent hideClose className="w-[98vw] max-w-[1800px] h-[94vh] p-0 gap-0 border-2 border-border/60 overflow-hidden flex flex-col">
          <DialogHeader className="px-4 py-2 border-b border-border/60 shrink-0 flex-row items-center justify-between gap-3">
            <DialogTitle className="text-sm leading-snug text-left">Quick Start Guide</DialogTitle>
            <div className="flex items-center gap-2">
              <div className="flex flex-col items-end">
                <a
                  href={quickStartPdf.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-primary underline underline-offset-4 shrink-0"
                >
                  Download PDF
                </a>
                <span className="text-[10px] text-foreground/90 leading-tight mt-1">
                  If blocked, right-click → Save link as…
                </span>
              </div>
              <DialogClose asChild>
                <Button variant="outline" size="icon" aria-label="Close guide" className="shrink-0 h-7 w-7">
                  <X className="h-4 w-4" />
                </Button>
              </DialogClose>
            </div>
          </DialogHeader>
          <QuickStartSlideshow pages={quickStartPages} title="Quick Start Guide" className="flex-1 min-h-0 bg-muted/20" />
        </DialogContent>
      </Dialog>

      <Dialog open={quickStartImportOpen} onOpenChange={(o) => setQuickStartImportOpen(o)}>
        <DialogContent hideClose className="w-[98vw] max-w-[1800px] h-[94vh] p-0 gap-0 border-2 border-border/60 overflow-hidden flex flex-col">
          <DialogHeader className="px-4 py-2 border-b border-border/60 shrink-0 flex-row items-center justify-between gap-3">
            <DialogTitle className="text-sm leading-snug text-left">Quick Start — Import Your Own Portfolio</DialogTitle>
            <div className="flex items-center gap-2">
              <div className="flex flex-col items-end">
                <a
                  href={quickStartImportPdf.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-primary underline underline-offset-4 shrink-0"
                >
                  Download PDF
                </a>
                <span className="text-[10px] text-foreground/90 leading-tight mt-1">
                  If blocked, right-click → Save link as…
                </span>
              </div>
              <DialogClose asChild>
                <Button variant="outline" size="icon" aria-label="Close guide" className="shrink-0 h-7 w-7">
                  <X className="h-4 w-4" />
                </Button>
              </DialogClose>
            </div>
          </DialogHeader>
          <QuickStartSlideshow pages={quickStartImportPages} title="Quick Start — Import Your Own Portfolio" className="flex-1 min-h-0 bg-muted/20" />
        </DialogContent>
      </Dialog>

      <DemoFeedbackModal open={feedbackOpen} onOpenChange={setFeedbackOpen} />


      
      <main className="container mx-auto px-6 py-8">

        {/* Action Menu — positioned directly below the lower header separator */}
        <section
          className={`mb-1 -mt-[24px] relative z-30 transition-all duration-500 ${
            anyDialogOpen ? 'opacity-0 pointer-events-none' : ''
          } ${actionBarScrolled && !anyDialogOpen ? 'blur-[1px]' : ''}`}
          style={{
            animationDelay: '100ms',
            opacity: anyDialogOpen ? 0 : actionBarScrolled ? 0.45 : 1,
          }}
        >
          <div className="rounded-lg border-4 border-primary/30 bg-background px-3 py-3 shadow-glow">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-foreground/90 whitespace-nowrap">
                What Do You Want To Do?
              </span>
            </div>
            <div
              className="flex items-center gap-2 flex-wrap overflow-hidden transition-all duration-500 [&_button]:text-xs [&_button]:h-7 [&_button]:px-2.5 max-h-[500px] opacity-100 pt-2"
            >
              <Button
                autoFocus
                className="gap-1.5 border-[3px] border-primary bg-primary text-primary-foreground hover:bg-primary/90 shadow-glow ring-1 ring-primary/40"
                onClick={() => setYieldDialogOpen(true)}
              >
                <Target className="w-3.5 h-3.5" />
                Desired Dividend Yield
              </Button>
              <Button
                variant="outline"
                className="gap-1.5 border-[3px] border-muted-foreground/50"
                onClick={() => {
                  setSelectedUnderperformer(null);
                  setReplacementDialogOpen(true);
                }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Stocks that meet Yield Target
              </Button>
              <ImportStocksModal
                existingTickers={stocks.map((s) => s.ticker)}
                existingShares={sharesList.map(s => ({ ticker: s.ticker, shares: s.shares_owned }))}
                onAddStock={handleAddStock}
                onUpdateShares={(ticker, shares) => {
                  if (isGuest) setGuestShareValue(ticker, shares);
                  else updateShares.mutate({ ticker, shares });
                }}
                onOpenChange={setImportModalOpen}
              />
              <Button
                variant="secondary"
                className="gap-1.5 border-[3px] border-muted-foreground/50"
                onClick={() => setAddStockOpen(true)}
              >
                <Search className="w-3.5 h-3.5" />
                Search Stocks Generally
              </Button>
              {stocks.length > 0 && (
                <>
                  <Button
                    variant="outline"
                    className="gap-1.5 border-[3px] border-muted-foreground/50"
                    onClick={() => {
                      const el = document.getElementById('underperformers-section');
                      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                  >
                    <TrendingDown className="w-3.5 h-3.5" />
                    Review Underperformers ({underperformers.length})
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-1.5 border-[3px] border-muted-foreground/50"
                    onClick={() => {
                      const el = document.getElementById('replacement-suggestions-section');
                      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Jump to Suggestions
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-1.5 border-[3px] border-muted-foreground/50"
                    onClick={handleGenerateReport}
                    disabled={reportGenerating}
                  >
                    {reportGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
                    {reportGenerating ? 'Creating Report…' : 'Report'}
                  </Button>
                </>
              )}
            </div>
            <section id="dashboard-budget-section" className="mt-4 space-y-3">
              <BudgetSetupCard
                embedded
                budgetInput={budgetInput}
                onBudgetChange={setBudgetInput}
                mode={budgetMode}
                onModeChange={setBudgetMode}
                targetYield={targetYield}
              />
              {hasDashboardBudget && (
                <div className="flex justify-center">
                  <Button onClick={openBudgetStockPicker} className="gap-2">
                    <Sparkles className="w-4 h-4" />
                    Find stocks for this amount
                  </Button>
                </div>
              )}
            </section>
          </div>
        </section>

        <FreeTrialNotice isGuest={isGuest} />

        {/* Price feed status */}
        <div className="mb-4 flex items-center justify-between">
          <HelpTooltip text={labels.tooltip} side="bottom">
            <div>
              {(isLoading || portfolioLoading) && (

                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
                  {labels.fetching}
                </div>
              )}
              {!isLoading && !portfolioLoading && liveStocks && liveStocks.some((s) => s.currentPrice > 0) && (
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                  {labels.ready}
                </div>
              )}
              {!isLoading && !portfolioLoading && (!liveStocks || !liveStocks.some((s) => s.currentPrice > 0)) && (
                <div className="text-base text-primary flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse" />
                  {labels.waiting}
                </div>
              )}
            </div>
          </HelpTooltip>
          <HelpIconToggle />
        </div>

        {/* New user: show onboarding wizard prominently first */}
        {showStockFinder && (
          <section className="mb-8 animate-fade-in" style={{ animationDelay: '0ms' }}>
            <EmptyPortfolio
              onSelectStocks={() => setAddStockOpen(true)}
              onSetYield={() => setYieldDialogOpen(true)}
              onAddStock={handleAddStock}
              currentYield={targetYield}
              onDone={() => {
                setWizardDismissed(true);
                setShowFindStocksFlow(false);
                setFindStocksStep(3);
              }}
              initialStep={showFindStocksFlow ? findStocksStep : 3}
              existingTickers={stocks.map((s) => s.ticker)}
              onBudgetPurchase={handleBudgetPurchase}
            />
          </section>
        )}

        {/* Stats Overview */}
        <section className="mb-8 animate-fade-in" style={{ animationDelay: '0ms' }}>
          <PortfolioStats
            stocks={stocks}
            sharesMap={Object.fromEntries(
              sharesList.map(s => [s.ticker, s.shares_owned])
            )}
            targetYield={targetYield}
            underperformerCount={underperformers.length}
            cashLeftover={stocks.length > 0 ? cashLeftover : null}
          />
        </section>

        {/* Income YTD */}

        <div className="space-y-4">
          <IncomeYTD
            stocks={stocks}
            sharesMap={Object.fromEntries(
              sharesList.map((s) => [s.ticker, s.shares_owned ?? 0]),
            )}
          />
        </div>

        {/* Coordinated Conservative plan covering every underperformer */}
        {!showStockFinder && underperformers.length > 1 && (
          <section className="mt-8 animate-fade-in" style={{ animationDelay: '250ms' }}>
            <ConservativePlan
              underperformers={underperformers}
              sharesMap={Object.fromEntries(
                sharesList.map((s) => [s.ticker, s.shares_owned ?? 0]),
              )}
              alternatives={planAlternatives}
              targetYield={targetYield}
              portfolioValue={portfolioStats.value}
              portfolioIncome={portfolioStats.income}
              onApply={handleApplyConservativePlan}
            />
          </section>
        )}

        {/* Combined Underperformers + Alternatives panel (above Income Impact) */}
        {!showStockFinder && underperformers.length > 0 && (
          <section id="replacement-suggestions-section" className="mt-8 animate-fade-in" style={{ animationDelay: '300ms' }}>
            <UnderperformersPanel
              underperformers={underperformers}
              selectedStock={selectedUnderperformer}
              onSelectStock={(stock) => setSelectedUnderperformer(stock)}
              targetYield={targetYield}
              candidates={replacements}
              sharesYHeld={
                selectedUnderperformer
                  ? sharesList.find((s) => s.ticker === selectedUnderperformer.ticker)?.shares_owned ?? 0
                  : 0
              }
              portfolioValue={portfolioStats.value}
              portfolioIncome={portfolioStats.income}
              onIncomeDeltaChange={(ticker, delta) =>
                setIncomeDeltaByTicker((prev) =>
                  prev[ticker] === delta ? prev : { ...prev, [ticker]: delta }
                )
              }
              onAddStock={(stock, shares) => handleAddStock(stock, shares)}
              onSwap={(candidate, buyShares, removeTicker, sellShares) => {
                const fromStock = stocks.find((s) => s.ticker === removeTicker);
                const sold = sellShares ?? 0;
                const incomeDelta = (buyShares * candidate.annualDividend) - (sold * (fromStock?.annualDividend ?? 0));
                const yieldDelta = (candidate.currentYield ?? 0) - (fromStock?.currentYield ?? 0);
                if (user) logReplacementEvent({
                  userId: user.id, fromTicker: removeTicker, toTicker: candidate.ticker,
                  sharesSold: sold, sharesBought: buyShares, incomeDelta, yieldDelta,
                });
                handleAddStock(candidate, buyShares);
                handleSellShares(removeTicker, sold);
              }}
            />
          </section>
        )}

        {/* Income Impact (full width, below combined panel) */}
        {!showStockFinder && underperformers.length > 0 && (
          <section className="mt-8 animate-fade-in" style={{ animationDelay: '350ms' }}>
            <IncomeImpact
              underperformers={underperformers}
              sharesMap={Object.fromEntries(
                sharesList.map((s) => [s.ticker, s.shares_owned ?? 0]),
              )}
              marketPool={liveMarketStocks.length > 0 ? liveMarketStocks : mockMarketStocks}
              portfolioTickers={stocks.map((s) => s.ticker)}
              targetYield={targetYield}
              portfolioValue={portfolioStats.value}
              portfolioIncome={portfolioStats.income}
            />
          </section>
        )}

        {/* "All meeting target" message when there are no underperformers */}
        {!showStockFinder && stocks.length > 0 && underperformers.length === 0 && (
          <section className="mt-8 animate-fade-in" style={{ animationDelay: '300ms' }}>
            <UnderperformersList
              underperformers={underperformers}
              selectedStock={selectedUnderperformer}
              onSelectStock={(stock) => setSelectedUnderperformer(stock)}
              targetYield={targetYield}
            />
          </section>
        )}

        {/* Row 2: Portfolio cards + Suggested stocks */}
        <div className="mt-8">
          <div>

            <section className="animate-fade-in" style={{ animationDelay: '200ms' }}>
              <div className="flex items-center justify-between mb-4">
                <HelpTooltip text="This is the collection of stocks (investments) represented below." side="bottom">
                  <h2 className="text-lg font-semibold">Your Portfolio</h2>
                </HelpTooltip>
              </div>
              
              {!showStockFinder && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {stockAnalyses.map((analysis, index) => (
                    <div
                      key={analysis.stock.ticker}
                      className="animate-fade-in relative"
                      style={{ animationDelay: `${300 + index * 50}ms` }}
                    >
                      <StockCard
                        analysis={analysis}
                        sharesOwned={sharesList.find(s => s.ticker === analysis.stock.ticker)?.shares_owned}
                        onRemove={handleRemoveStock}
                        onSelect={analysis.isUnderperforming ? handleSelectUnderperformer : undefined}
                        onUpdateShares={(ticker, shares) => {
                          if (isGuest) {
                            setGuestShareValue(ticker, shares);
                            toast({ title: 'Shares updated', description: `${ticker} set to ${shares ?? 0} shares.` });
                          } else {
                            updateShares.mutate(
                              { ticker, shares },
                              {
                                onSuccess: () => {
                                  toast({ title: 'Shares updated', description: `${ticker} set to ${shares ?? 0} shares.` });
                                },
                                onError: (err) => {
                                  console.error('Share update failed:', err);
                                  toast({ title: 'Update failed', description: String(err), variant: 'destructive' });
                                },
                              }
                            );
                          }
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Alternative Suggestions Dialog */}
          <Dialog open={replacementDialogOpen} onOpenChange={setReplacementDialogOpen}>
            <DialogContent
              className="max-w-lg max-h-[95vh] overflow-y-auto border-[4px] border-gray-500 pb-8"
              closeLabel="Back to Portfolio"
              onPointerDownOutside={(e) => e.preventDefault()}
              onInteractOutside={(e) => e.preventDefault()}
            >
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  {selectedUnderperformer
                    ? `Alternatives for ${selectedUnderperformer.ticker}`
                    : 'Matching Stocks'}
                </DialogTitle>
              </DialogHeader>
              <ReplacementSuggestions
                removedStock={selectedUnderperformer}
                candidates={replacements}
                sharesYHeld={
                  selectedUnderperformer
                    ? sharesList.find((s) => s.ticker === selectedUnderperformer.ticker)?.shares_owned ?? 0
                    : 0
                }
                targetYield={targetYield}
                portfolioValue={portfolioStats.value}
                portfolioIncome={portfolioStats.income}
                onIncomeDeltaChange={(ticker, delta) =>
                  setIncomeDeltaByTicker((prev) =>
                    prev[ticker] === delta ? prev : { ...prev, [ticker]: delta }
                  )
                }
                onAddStock={(stock, shares) => {
                  handleAddStock(stock, shares);
                  // Keep the list open so several stocks can be picked in one visit.
                }}


                onSwap={(candidate, buyShares, removeTicker, sellShares) => {
                  const fromStock = stocks.find((s) => s.ticker === removeTicker);
                  const sold = sellShares ?? 0;
                  const incomeDelta = (buyShares * candidate.annualDividend) - (sold * (fromStock?.annualDividend ?? 0));
                  const yieldDelta = (candidate.currentYield ?? 0) - (fromStock?.currentYield ?? 0);
                  if (user) logReplacementEvent({
                    userId: user.id, fromTicker: removeTicker, toTicker: candidate.ticker,
                    sharesSold: sold, sharesBought: buyShares, incomeDelta, yieldDelta,
                  });
                  handleAddStock(candidate, buyShares);
                  handleSellShares(removeTicker, sold);
                  setReplacementDialogOpen(false);
                }}
              />
            </DialogContent>
          </Dialog>

          <Dialog open={yieldDialogOpen} onOpenChange={setYieldDialogOpen}>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto border-[4px] border-muted-foreground/50 pt-14" closeLabel="Back to Portfolio">
              <DialogHeader className="sr-only">
                <DialogTitle>Desired Dividend Yield</DialogTitle>
                <DialogDescription>Choose your desired dividend yield.</DialogDescription>
              </DialogHeader>
              <YieldTargetSlider value={targetYield} onChange={setTargetYield} inDialog />
            </DialogContent>
          </Dialog>

          <Dialog open={budgetStockPickerOpen} onOpenChange={setBudgetStockPickerOpen}>
            <DialogContent
              className="max-w-3xl max-h-[90vh] overflow-y-auto border-[4px] border-gray-500 pb-8"
              closeLabel="Back to Portfolio"
              onPointerDownOutside={(e) => e.preventDefault()}
              onInteractOutside={(e) => e.preventDefault()}
            >
              <DialogHeader className="sr-only">
                <DialogTitle>Matching Stocks for Your Investment</DialogTitle>
                <DialogDescription>
                  Select the stocks you want to include and review the suggested whole-share counts.
                </DialogDescription>
              </DialogHeader>
              {budgetStockPickerOpen && (
                <EmptyPortfolio
                  inDialog
                  onSelectStocks={() => {
                    setBudgetStockPickerOpen(false);
                    setAddStockOpen(true);
                  }}
                  onSetYield={() => {
                    setBudgetStockPickerOpen(false);
                    setYieldDialogOpen(true);
                  }}
                  onAddStock={handleAddStock}
                  currentYield={targetYield}
                  onDone={() => {
                    setBudgetStockPickerOpen(false);
                    setWizardDismissed(true);
                    setShowFindStocksFlow(false);
                    setFindStocksStep(3);
                  }}
                  initialStep={3}
                  existingTickers={stocks.map((s) => s.ticker)}
                  budgetInput={budgetInput}
                  budgetMode={budgetMode}
                  onBudgetPurchase={handleBudgetPurchase}
                />
              )}
            </DialogContent>
          </Dialog>

          <Dialog open={Boolean(reportBytes)} onOpenChange={(open) => !open && setReportBytes(null)}>
            <DialogContent className="max-w-5xl h-[88vh] flex flex-col overflow-hidden">
              <DialogHeader>
                <DialogTitle>Portfolio Report</DialogTitle>
                <DialogDescription>Review the report below, then save the PDF to your device.</DialogDescription>
              </DialogHeader>
              {reportBytes && (
                <>
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={handleDownloadReport}>
                      <FileDown className="w-4 h-4" />
                      Download PDF
                    </Button>
                    <p className="self-center text-xs text-muted-foreground">Opens a download page outside the embedded preview.</p>
                  </div>
                  <PdfReportPreview bytes={reportBytes} />
                </>
              )}
            </DialogContent>
          </Dialog>

          <AddStockModal
            existingTickers={stocks.map((s) => s.ticker)}
            onAddStock={handleAddStock}
            open={addStockOpen}
            onOpenChange={setAddStockOpen}
            suggestedStocks={liveMarketStocks}
            targetYield={targetYield}
          />

          <SubscriptionModal
            open={subscriptionOpen}
            onOpenChange={setSubscriptionOpen}
            guestTickers={tickers}
            guestShares={guestShares}
          />
        </div>
      </main>
    </div>
  );
};

export default Index;

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { AdvisorPanel } from "./components/AdvisorPanel";
import { ConfirmModal } from "./components/ConfirmModal";
import { FAMILIAR_COMPANIES, HeroSearch } from "./components/HeroSearch";
import { LiveDashboard } from "./components/LiveDashboard";
import { LoginPage } from "./components/LoginPage";
import { MarketIntelligence } from "./components/MarketIntelligence";
import { Navbar } from "./components/Navbar";
import { PredictionPanel } from "./components/PredictionPanel";
import { ProfileStatusModal } from "./components/ProfileStatusModal";
import { RagAssistant } from "./components/RagAssistant";
import { SlidesView } from "./components/SlidesView";
import { ToastBanner, type ToastMessage } from "./components/ToastBanner";
import { api } from "./services/api";
import type {
  AdvisorResponse,
  CompanyOption,
  DashboardResponse,
  HealthStatus,
  MarketIntelligenceResponse,
  PredictionResponse,
  User,
} from "./types";

const TOKEN_KEY = "stocksense_auth_token";

export default function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_KEY)
  );
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(
    () => Boolean(localStorage.getItem(TOKEN_KEY))
  );
  const [showSlides, setShowSlides] = useState<boolean>(false);
  const [showProfile, setShowProfile] = useState<boolean>(false);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState<boolean>(false);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);

  const [watchlist, setWatchlist] = useState<CompanyOption[]>([]);
  const [confirmRemoveItem, setConfirmRemoveItem] =
    useState<CompanyOption | null>(null);

  const [activeTicker, setActiveTicker] = useState<string>("RELIANCE.NS");
  const [demoMode, setDemoMode] = useState<boolean>(false);

  const [market, setMarket] = useState<MarketIntelligenceResponse | null>(null);
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [advisor, setAdvisor] = useState<AdvisorResponse | null>(null);

  const [marketLoading, setMarketLoading] = useState<boolean>(false);
  const [predictLoading, setPredictLoading] = useState<boolean>(false);
  const [advisorLoading, setAdvisorLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback(
    (type: "success" | "error" | "info", text: string) => {
      setToast({ id: Date.now(), type, text });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!token) {
      setAuthChecking(false);
      return;
    }
    api
      .me(token)
      .then(setUser)
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, [token]);

  const loadDashboard = useCallback(
    async (useDemo: boolean, showToast = false) => {
      setDashboardLoading(true);
      try {
        const res = await api.getDashboard(useDemo);
        setDashboard(res);
        if (showToast) {
          notify("success", "Market dashboard refreshed.");
        }
      } catch (err) {
        if (showToast) {
          notify(
            "error",
            err instanceof Error ? err.message : "Failed to refresh dashboard."
          );
        }
      } finally {
        setDashboardLoading(false);
      }
    },
    [notify]
  );

  const loadStock = useCallback(async (ticker: string, useDemo: boolean) => {
    const clean = ticker.trim().toUpperCase();
    if (!clean) return;
    setActiveTicker(clean);
    setError(null);
    setMarketLoading(true);
    setPredictLoading(true);
    setAdvisorLoading(true);

    try {
      // Run sequentially so backend caches (market -> predict -> advisor) warm cleanly without concurrent memory spikes
      const mktRes = await api.getMarketIntelligence(clean, useDemo);
      setMarket(mktRes);
      setMarketLoading(false);

      const predRes = await api.getPredictions(clean, useDemo);
      setPrediction(predRes);
      setPredictLoading(false);

      const advRes = await api.getAdvisor(clean, useDemo);
      setAdvisor(advRes);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load stock data. Try enabling Demo Data or check the ticker."
      );
    } finally {
      setMarketLoading(false);
      setPredictLoading(false);
      setAdvisorLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user || !token) return;
    api.health().then(setHealth).catch(() => setHealth(null));
    api
      .getWatchlist(token)
      .then(setWatchlist)
      .catch(() => setWatchlist([]));
    loadDashboard(demoMode, false);
    loadStock("RELIANCE.NS", demoMode);
  }, [user, token, demoMode, loadDashboard, loadStock]);

  // Sensible 60s dashboard polling to respect Infoway rate limits
  useEffect(() => {
    if (!user || !autoRefresh) return;
    const interval = setInterval(() => {
      loadDashboard(demoMode, false);
    }, 60000);
    return () => clearInterval(interval);
  }, [user, autoRefresh, demoMode, loadDashboard]);

  const handleAuthSuccess = (newToken: string, loggedUser: User) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(loggedUser);
    notify("success", `Welcome back, ${loggedUser.name}.`);
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await api.logout(token);
      } catch {
        // ignore
      }
    }
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setShowSlides(false);
    setShowProfile(false);
  };

  const handleToggleDemo = () => {
    const nextDemo = !demoMode;
    setDemoMode(nextDemo);
    notify(
      "info",
      nextDemo ? "Switched to Demo Sample Data." : "Switched to Live Market Data."
    );
  };

  const inWatchlist = watchlist.some((w) => w.ticker === activeTicker);

  const handleToggleWatchlist = async () => {
    if (!token) return;
    if (inWatchlist) {
      const target = watchlist.find((w) => w.ticker === activeTicker);
      if (target) setConfirmRemoveItem(target);
      return;
    }

    const known = FAMILIAR_COMPANIES.find((c) => c.ticker === activeTicker);
    const item: CompanyOption = {
      ticker: activeTicker,
      name: known?.name || market?.company_name || activeTicker,
      market: known?.market || (activeTicker.endsWith(".NS") ? "NSE" : "US"),
    };

    try {
      const saved = await api.addToWatchlist(token, item);
      setWatchlist((prev) => [saved, ...prev.filter((p) => p.ticker !== saved.ticker)]);
      notify("success", `Added ${saved.name} to Watchlist.`);
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "Could not save to watchlist."
      );
    }
  };

  const confirmAndRemoveWatchlist = async () => {
    if (!confirmRemoveItem || !token) return;
    const target = confirmRemoveItem;
    setConfirmRemoveItem(null);
    try {
      await api.removeFromWatchlist(token, target.ticker);
      setWatchlist((prev) => prev.filter((w) => w.ticker !== target.ticker));
      notify("info", `Removed ${target.name} from Watchlist.`);
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "Failed to remove from watchlist."
      );
    }
  };

  const handleExportReport = () => {
    if (!market) return;
    const payload = {
      exported_at: new Date().toISOString(),
      market,
      prediction,
      advisor,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `StockSense_${market.ticker}_${market.last_updated}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("success", `Exported ${market.ticker} research report.`);
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const handleRunPrediction = async () => {
    scrollToSection("prediction");
    setPredictLoading(true);
    try {
      const predRes = await api.getPredictions(activeTicker, demoMode);
      setPrediction(predRes);
      notify("success", `Updated future prediction for ${activeTicker}.`);
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "Failed to run prediction."
      );
    } finally {
      setPredictLoading(false);
    }
  };

  const handleRunAdvisor = async () => {
    scrollToSection("advisor");
    setAdvisorLoading(true);
    try {
      const advRes = await api.getAdvisor(activeTicker, demoMode);
      setAdvisor(advRes);
      notify(
        "success",
        `AI Advisor signal for ${activeTicker}: ${advRes.signal}`
      );
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "Failed to run AI Advisor."
      );
    } finally {
      setAdvisorLoading(false);
    }
  };

  if (showSlides) {
    return (
      <SlidesView
        onBack={() => setShowSlides(false)}
        backLabel={user ? "Back to Dashboard" : "Back to Login"}
      />
    );
  }

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050706] font-mono text-xs text-[#22FF66]">
        [ loading.stocksense.ai... ]
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        onSuccess={handleAuthSuccess}
        onOpenSlides={() => setShowSlides(true)}
      />
    );
  }

  const currencySymbol = market?.currency === "INR" ? "₹" : "$";
  const displayCompanyName =
    FAMILIAR_COMPANIES.find((c) => c.ticker === activeTicker)?.name ||
    market?.company_name ||
    activeTicker;

  return (
    <div className="min-h-screen bg-[#050706] text-[#F4F7F5]">
      <Navbar
        user={user}
        demoMode={demoMode}
        onToggleDemo={handleToggleDemo}
        onOpenSlides={() => setShowSlides(true)}
        onOpenProfile={() => setShowProfile(true)}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        {demoMode && (
          <div className="border border-amber-400/50 bg-amber-400/10 px-4 py-3 font-mono text-xs text-amber-200">
            [ DEMO DATA ACTIVE ] Showing simulated sample prices for offline
            exploration. Click "Demo" in the top bar to switch back to Live
            Data.
          </div>
        )}

        <LiveDashboard
          dashboard={dashboard}
          loading={dashboardLoading}
          activeTicker={activeTicker}
          watchlist={watchlist}
          autoRefresh={autoRefresh}
          onRefresh={() => loadDashboard(demoMode, true)}
          onSelectTicker={(t) => {
            loadStock(t, demoMode);
            scrollToSection("explorer");
          }}
          onRequestRemoveWatchlist={(item) => setConfirmRemoveItem(item)}
        />

        <HeroSearch
          activeTicker={activeTicker}
          loading={marketLoading}
          onSelectCompany={(t) => loadStock(t, demoMode)}
        />

        {error && (
          <div className="flex items-start gap-3 border border-[#FF4D5A]/50 bg-[#FF4D5A]/10 px-4 py-3.5 text-sm text-[#FF9BA3]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D5A]" />
            <div>
              <div className="font-mono text-xs font-bold uppercase text-[#FF4D5A]">
                Could Not Load Stock
              </div>
              <p className="mt-0.5 text-xs">{error}</p>
            </div>
          </div>
        )}

        <MarketIntelligence
          market={market}
          loading={marketLoading}
          inWatchlist={inWatchlist}
          onToggleWatchlist={handleToggleWatchlist}
          onExportReport={handleExportReport}
          onPredictClick={handleRunPrediction}
          onShouldIBuyClick={handleRunAdvisor}
        />

        <PredictionPanel
          prediction={prediction}
          loading={predictLoading}
          currencySymbol={currencySymbol}
        />

        <AdvisorPanel
          advisor={advisor}
          loading={advisorLoading}
          onReanalyze={handleRunAdvisor}
        />

        <RagAssistant
          activeTicker={activeTicker}
          companyName={displayCompanyName}
          onNotify={notify}
        />
      </main>

      <footer className="border-t border-white/10 py-6 text-center font-mono text-[11px] text-[#6E7D73]">
        StockSense AI · Educational & Research Platform · Not Financial Advice
      </footer>

      <ProfileStatusModal
        open={showProfile}
        user={user}
        health={health}
        autoRefresh={autoRefresh}
        onToggleAutoRefresh={() => setAutoRefresh((v) => !v)}
        onClose={() => setShowProfile(false)}
        onLogout={handleLogout}
      />

      <ConfirmModal
        open={Boolean(confirmRemoveItem)}
        title="Remove from Watchlist?"
        message={`Remove ${confirmRemoveItem?.name} (${confirmRemoveItem?.ticker}) from your saved watchlist?`}
        confirmLabel="Remove"
        onConfirm={confirmAndRemoveWatchlist}
        onCancel={() => setConfirmRemoveItem(null)}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

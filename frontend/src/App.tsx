import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { AdvisorPanel } from "./components/AdvisorPanel";
import { FAMILIAR_COMPANIES, HeroSearch } from "./components/HeroSearch";
import { LoginPage } from "./components/LoginPage";
import { MarketIntelligence } from "./components/MarketIntelligence";
import { Navbar } from "./components/Navbar";
import { PredictionPanel } from "./components/PredictionPanel";
import { RagAssistant } from "./components/RagAssistant";
import { SlidesView } from "./components/SlidesView";
import { api } from "./services/api";
import type {
  AdvisorResponse,
  CompanyOption,
  MarketIntelligenceResponse,
  PredictionResponse,
  User,
} from "./types";

const TOKEN_KEY = "stocksense_auth_token";
const WATCHLIST_KEY = "stocksense_watchlist";

const DEFAULT_WATCHLIST: CompanyOption[] = [
  { name: "Apple", ticker: "AAPL", market: "US" },
  { name: "Reliance", ticker: "RELIANCE.NS", market: "India" },
  { name: "NVIDIA", ticker: "NVDA", market: "US" },
  { name: "TCS", ticker: "TCS.NS", market: "India" },
];

export default function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_KEY)
  );
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(
    () => Boolean(localStorage.getItem(TOKEN_KEY))
  );
  const [showSlides, setShowSlides] = useState<boolean>(false);

  const [watchlist, setWatchlist] = useState<CompanyOption[]>(() => {
    try {
      const saved = localStorage.getItem(WATCHLIST_KEY);
      return saved ? (JSON.parse(saved) as CompanyOption[]) : DEFAULT_WATCHLIST;
    } catch {
      return DEFAULT_WATCHLIST;
    }
  });

  const [activeTicker, setActiveTicker] = useState<string>("AAPL");
  const [demoMode, setDemoMode] = useState<boolean>(false);

  const [market, setMarket] = useState<MarketIntelligenceResponse | null>(null);
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [advisor, setAdvisor] = useState<AdvisorResponse | null>(null);

  const [marketLoading, setMarketLoading] = useState<boolean>(false);
  const [predictLoading, setPredictLoading] = useState<boolean>(false);
  const [advisorLoading, setAdvisorLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
  }, [watchlist]);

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

  const loadStock = useCallback(async (ticker: string, useDemo: boolean) => {
    const clean = ticker.trim().toUpperCase();
    if (!clean) return;
    setActiveTicker(clean);
    setError(null);
    setMarketLoading(true);
    setPredictLoading(true);
    setAdvisorLoading(true);

    try {
      const [mktRes, predRes, advRes] = await Promise.all([
        api.getMarketIntelligence(clean, useDemo),
        api.getPredictions(clean, useDemo),
        api.getAdvisor(clean, useDemo),
      ]);
      setMarket(mktRes);
      setPrediction(predRes);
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
    if (user) {
      loadStock("AAPL", false);
    }
  }, [user, loadStock]);

  const handleAuthSuccess = (newToken: string, loggedUser: User) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(loggedUser);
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
  };

  const handleToggleDemo = () => {
    const nextDemo = !demoMode;
    setDemoMode(nextDemo);
    loadStock(activeTicker, nextDemo);
  };

  const inWatchlist = watchlist.some((w) => w.ticker === activeTicker);

  const handleToggleWatchlist = () => {
    if (inWatchlist) {
      setWatchlist((prev) => prev.filter((w) => w.ticker !== activeTicker));
    } else {
      const known = FAMILIAR_COMPANIES.find((c) => c.ticker === activeTicker);
      const item: CompanyOption = known || {
        name: market?.company_name || activeTicker,
        ticker: activeTicker,
        market: activeTicker.endsWith(".NS") ? "India" : "US",
      };
      setWatchlist((prev) => [item, ...prev]);
    }
  };

  const handleRemoveFromWatchlist = (ticker: string) => {
    setWatchlist((prev) => prev.filter((w) => w.ticker !== ticker));
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  if (showSlides) {
    return (
      <SlidesView
        onBack={() => setShowSlides(false)}
        backLabel={user ? "Back to Stock Explorer" : "Back to Login"}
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
        onLogout={handleLogout}
      />

      <HeroSearch
        activeTicker={activeTicker}
        loading={marketLoading}
        watchlist={watchlist}
        onSelectCompany={(t) => loadStock(t, demoMode)}
        onRemoveFromWatchlist={handleRemoveFromWatchlist}
      />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
        {demoMode && (
          <div className="border border-amber-400/50 bg-amber-400/10 px-4 py-3 font-mono text-xs text-amber-200">
            [ DEMO DATA ACTIVE ] Showing sample prices for demonstration. Click
            "Demo Data" in the top bar to switch back to Live Data.
          </div>
        )}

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
          onPredictClick={() => scrollToSection("prediction")}
          onShouldIBuyClick={() => scrollToSection("advisor")}
          predictLoading={predictLoading}
          advisorLoading={advisorLoading}
        />

        <PredictionPanel
          prediction={prediction}
          loading={predictLoading}
          currencySymbol={currencySymbol}
        />

        <AdvisorPanel advisor={advisor} loading={advisorLoading} />

        <RagAssistant
          activeTicker={activeTicker}
          companyName={displayCompanyName}
        />
      </main>

      <footer className="border-t border-white/10 py-6 text-center font-mono text-[11px] text-[#6E7D73]">
        StockSense AI · Educational & Research Platform · Not Financial Advice
      </footer>
    </div>
  );
}

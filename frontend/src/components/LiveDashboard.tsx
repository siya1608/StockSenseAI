import React, { useState } from "react";
import {
  Activity,
  Clock,
  RefreshCw,
  Star,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type {
  CompanyOption,
  DashboardQuote,
  DashboardResponse,
} from "../types";

interface LiveDashboardProps {
  dashboard: DashboardResponse | null;
  loading: boolean;
  activeTicker: string;
  watchlist: CompanyOption[];
  autoRefresh: boolean;
  onRefresh: () => void;
  onSelectTicker: (ticker: string) => void;
  onRequestRemoveWatchlist: (item: CompanyOption) => void;
}

const FreshnessBadge: React.FC<{ freshness: string }> = ({ freshness }) => {
  const cls =
    freshness === "LIVE"
      ? "border-[#22FF66]/60 bg-[#1CE85C]/15 text-[#22FF66]"
      : freshness === "DELAYED"
      ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-300"
      : freshness === "DEMO"
      ? "border-amber-400/60 bg-amber-400/10 text-amber-300"
      : "border-white/20 bg-white/5 text-[#A7B5AC]";

  return (
    <span className={`border px-1.5 py-0.5 font-mono text-[10px] uppercase ${cls}`}>
      {freshness}
    </span>
  );
};

export const LiveDashboard: React.FC<LiveDashboardProps> = ({
  dashboard,
  loading,
  activeTicker,
  watchlist,
  autoRefresh,
  onRefresh,
  onSelectTicker,
  onRequestRemoveWatchlist,
}) => {
  const [moverTab, setMoverTab] = useState<"gainers" | "losers" | "active">(
    "gainers"
  );

  if (loading && !dashboard) {
    return (
      <section id="dashboard" className="glass-panel p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 w-48 bg-white/10" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="h-24 bg-white/5" />
            <div className="h-24 bg-white/5" />
            <div className="h-24 bg-white/5" />
          </div>
        </div>
      </section>
    );
  }

  if (!dashboard) return null;

  const moversList: DashboardQuote[] =
    moverTab === "gainers"
      ? dashboard.top_gainers
      : moverTab === "losers"
      ? dashboard.top_losers
      : dashboard.most_active;

  const renderIndexCard = (quote: DashboardQuote | null, fallbackTitle: string) => {
    if (!quote) {
      return (
        <div className="border border-white/10 bg-[#080C0A] p-4">
          <div className="text-xs text-[#8B9A90]">{fallbackTitle}</div>
          <div className="mt-2 font-mono text-sm text-[#6E7D73]">
            Unavailable
          </div>
        </div>
      );
    }
    const up = quote.change >= 0;
    return (
      <div className="border border-white/10 bg-[#080C0A] p-4 transition hover:border-[#1CE85C]/40">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#9AA89F]">
            {quote.name}
          </span>
          <FreshnessBadge freshness={quote.data_freshness} />
        </div>
        <div className="mt-2 flex items-baseline justify-between gap-2">
          <span className="font-display text-2xl font-bold text-white">
            {quote.price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </span>
          <span
            className={`flex items-center gap-1 font-mono text-xs font-semibold ${
              up ? "text-[#22FF66]" : "text-[#FF4D5A]"
            }`}
          >
            {up ? (
              <TrendingUp className="h-3.5 w-3.5" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5" />
            )}
            {up ? "+" : ""}
            {quote.change.toFixed(2)} ({up ? "+" : ""}
            {quote.change_pct.toFixed(2)}%)
          </span>
        </div>
        <div className="mt-1.5 font-mono text-[10px] text-[#6E7D73]">
          Source: {quote.data_source}
        </div>
      </div>
    );
  };

  return (
    <section id="dashboard" className="glass-panel p-5 sm:p-6">
      {/* Header Bar */}
      <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs text-[#22FF66]">
            <Activity className="h-3.5 w-3.5" />
            <span>[ indian.market.overview ]</span>
          </div>
          <h2 className="mt-1 font-display text-xl font-bold uppercase text-white sm:text-2xl">
            Live Market Dashboard
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="flex items-center gap-1.5 border border-white/10 bg-[#080C0A] px-2.5 py-1 font-mono text-[11px] text-[#9AA89F]">
            <Clock className="h-3 w-3 text-[#1CE85C]" />
            Updated: {dashboard.last_updated}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="btn-cyber-ghost flex items-center gap-1.5 px-3 py-1 font-mono text-[11px] uppercase"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* Indices + Market Status Strip */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        {renderIndexCard(dashboard.sensex, "BSE Sensex")}
        {renderIndexCard(dashboard.nifty50, "NSE Nifty 50")}

        <div className="border border-white/10 bg-[#080C0A] p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#9AA89F]">
              Market Status ({dashboard.market_status.exchange})
            </span>
            <span
              className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                dashboard.market_status.status === "OPEN"
                  ? "border-[#22FF66] bg-[#1CE85C]/15 text-[#22FF66]"
                  : "border-amber-400/60 bg-amber-400/10 text-amber-300"
              }`}
            >
              {dashboard.market_status.status}
            </span>
          </div>
          <div className="mt-2 font-display text-lg font-bold text-white">
            {dashboard.market_status.hours}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[#8B9A90]">
            {dashboard.market_status.ist_time} · Auto-refresh:{" "}
            {autoRefresh ? "60s ON" : "Paused"}
          </div>
          <div className="mt-1 font-mono text-[10px] text-[#6E7D73]">
            Schedule: {dashboard.market_status.source}
          </div>
        </div>
      </div>

      {/* Market Movers & Watchlist */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Market Movers */}
        <div className="border border-white/10 bg-[#080C0A] p-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="flex gap-1.5">
              {(
                [
                  ["gainers", "Top Gainers"],
                  ["losers", "Top Losers"],
                  ["active", "Most Active"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMoverTab(key)}
                  className={`border px-3 py-1.5 font-mono text-[11px] uppercase transition ${
                    moverTab === key
                      ? "border-[#22FF66] bg-[#1CE85C]/15 text-[#22FF66]"
                      : "border-white/10 text-[#8B9A90] hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="font-mono text-[10px] text-[#6E7D73]">
              Click any stock to analyze
            </span>
          </div>

          {moversList.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#7D8C82]">
              No stocks available in this category right now.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {moversList.map((q) => {
                const up = q.change_pct >= 0;
                return (
                  <button
                    key={q.ticker}
                    type="button"
                    onClick={() => onSelectTicker(q.ticker)}
                    className={`flex items-center justify-between border px-3.5 py-2.5 text-left transition ${
                      activeTicker === q.ticker
                        ? "border-[#22FF66] bg-[#1CE85C]/10"
                        : "border-white/10 bg-white/[0.02] hover:border-[#1CE85C]/45"
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-semibold text-white">
                          {q.name}
                        </span>
                        <FreshnessBadge freshness={q.data_freshness} />
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-[#7D8C82]">
                        {q.ticker} · Vol {(q.volume / 1_000_000).toFixed(2)}M
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="font-mono text-xs font-bold text-white">
                        ₹{q.price.toFixed(2)}
                      </div>
                      <div
                        className={`font-mono text-[11px] font-semibold ${
                          up ? "text-[#22FF66]" : "text-[#FF4D5A]"
                        }`}
                      >
                        {up ? "+" : ""}
                        {q.change_pct.toFixed(2)}%
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* My Watchlist */}
        <div className="border border-white/10 bg-[#080C0A] p-4 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 fill-[#22FF66] text-[#22FF66]" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
                My Watchlist
              </span>
            </div>
            <span className="font-mono text-[10px] text-[#7D8C82]">
              {watchlist.length} SAVED
            </span>
          </div>

          {watchlist.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#7D8C82]">
              No stocks saved yet. Click "Add to Watchlist" on any stock below.
            </p>
          ) : (
            <ul className="mt-3 max-h-48 space-y-2 overflow-y-auto pr-1">
              {watchlist.map((item) => (
                <li
                  key={item.ticker}
                  className={`flex items-center justify-between border px-3 py-2 transition ${
                    activeTicker === item.ticker
                      ? "border-[#22FF66]/60 bg-[#1CE85C]/10"
                      : "border-white/5 bg-white/[0.02] hover:border-[#1CE85C]/35"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTicker(item.ticker)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate text-xs font-semibold text-white">
                      {item.name}
                    </div>
                    <div className="font-mono text-[10px] text-[#22FF66]">
                      {item.ticker} · {item.market}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestRemoveWatchlist(item)}
                    className="p-1 text-[#6E7D73] transition hover:text-[#FF4D5A]"
                    title="Remove from watchlist"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* API Status & Freshness Notice */}
      <div className="mt-4 flex flex-col justify-between gap-2 border border-white/10 bg-[#060907] px-3.5 py-2.5 font-mono text-[11px] text-[#8B9A90] sm:flex-row sm:items-center">
        <span>{dashboard.infoway_status}</span>
        <span className="text-[#6E7D73]">{dashboard.data_freshness_note}</span>
      </div>
    </section>
  );
};

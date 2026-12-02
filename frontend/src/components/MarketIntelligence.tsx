import React, { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowRight, Star, TrendingDown, TrendingUp } from "lucide-react";
import type { MarketIntelligenceResponse } from "../types";

interface MarketIntelligenceProps {
  market: MarketIntelligenceResponse | null;
  loading: boolean;
  inWatchlist: boolean;
  onToggleWatchlist: () => void;
  onPredictClick: () => void;
  onShouldIBuyClick: () => void;
  predictLoading: boolean;
  advisorLoading: boolean;
}

export const MarketIntelligence: React.FC<MarketIntelligenceProps> = ({
  market,
  loading,
  inWatchlist,
  onToggleWatchlist,
  onPredictClick,
  onShouldIBuyClick,
  predictLoading,
  advisorLoading,
}) => {
  const [showTrendLine, setShowTrendLine] = useState(false);

  if (loading && !market) {
    return (
      <section className="glass-panel p-6">
        <div className="font-mono text-xs text-[#22FF66]">
          [ loading.stock.details ]
        </div>
        <p className="mt-2 text-sm text-[#9AA89F]">
          Fetching latest stock price and historical chart...
        </p>
      </section>
    );
  }

  if (!market) return null;

  const isPositive = market.price_change >= 0;
  const currencySymbol = market.currency === "INR" ? "₹" : "$";

  // Plain-English explanation of current movement
  const rsi = market.technicals.rsi_14;
  let momentumExplanation = "Trading at a steady, balanced pace.";
  if (rsi !== null) {
    if (rsi >= 70) {
      momentumExplanation =
        "The stock has risen quickly recently, so some investors may take profits soon.";
    } else if (rsi <= 30) {
      momentumExplanation =
        "The stock has dropped sharply recently, which sometimes attracts bargain buyers.";
    } else if (rsi >= 55) {
      momentumExplanation =
        "Buyers have been slightly stronger than sellers over the past two weeks.";
    } else if (rsi <= 45) {
      momentumExplanation =
        "Sellers have been slightly stronger than buyers over the past two weeks.";
    }
  }

  const newsTone =
    market.sentiment.overall_label === "positive"
      ? "Recent news headlines are mostly positive."
      : market.sentiment.overall_label === "negative"
      ? "Recent news headlines are mostly cautious or negative."
      : market.sentiment.overall_label === "neutral"
      ? "Recent news headlines are mixed/neutral."
      : "News sentiment is currently unavailable.";

  return (
    <section className="glass-panel p-6">
      {/* Header: Company, Price, Watchlist */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs text-[#22FF66]">
              {market.ticker}
            </span>
            <span
              className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${
                market.is_demo
                  ? "border-amber-400/50 bg-amber-400/10 text-amber-300"
                  : "border-[#22FF66]/40 bg-[#1CE85C]/10 text-[#22FF66]"
              }`}
            >
              {market.is_demo ? "Demo Sample Data" : "Live Market Data"}
            </span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase italic text-white sm:text-3xl">
            {market.company_name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="text-left md:text-right">
            <div className="font-display text-3xl font-bold text-white">
              {currencySymbol}
              {market.latest_price.toFixed(2)}
            </div>
            <div
              className={`flex items-center gap-1 font-mono text-sm font-semibold md:justify-end ${
                isPositive ? "text-[#22FF66]" : "text-[#FF4D5A]"
              }`}
            >
              {isPositive ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )}
              {isPositive ? "+" : ""}
              {currencySymbol}
              {Math.abs(market.price_change).toFixed(2)} ({isPositive ? "+" : ""}
              {market.price_change_pct.toFixed(2)}%) today
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleWatchlist}
            className={`flex items-center gap-2 border px-4 py-2.5 font-mono text-xs uppercase tracking-wider transition ${
              inWatchlist
                ? "border-[#22FF66] bg-[#1CE85C]/15 text-[#22FF66]"
                : "border-white/20 bg-white/[0.03] text-[#C4D0C8] hover:border-[#22FF66]/60 hover:text-white"
            }`}
          >
            <Star
              className={`h-4 w-4 ${
                inWatchlist ? "fill-[#22FF66] text-[#22FF66]" : ""
              }`}
            />
            {inWatchlist ? "In Watchlist" : "Add to Watchlist"}
          </button>
        </div>
      </div>

      {/* Simple Price Chart */}
      <div className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#9AA89F]">
            Recent Price History (Last 120 Trading Days)
          </span>
          <button
            type="button"
            onClick={() => setShowTrendLine((v) => !v)}
            className={`border px-3 py-1 font-mono text-[11px] transition ${
              showTrendLine
                ? "border-amber-400 bg-amber-400/15 text-amber-300"
                : "border-white/15 text-[#8B9A90] hover:text-white"
            }`}
          >
            {showTrendLine ? "Hide Average Trend" : "Show Average Trend"}
          </button>
        </div>

        <div className="h-72 w-full border border-white/10 bg-[#060907] p-3">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={market.history}>
              <defs>
                <linearGradient id="simplePriceFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1CE85C" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#1CE85C" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: "#6E7D73", fontSize: 10 }}
                minTickGap={28}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={["auto", "auto"]}
                tick={{ fill: "#6E7D73", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={58}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0B100D",
                  borderColor: "rgba(34,255,102,0.35)",
                  fontSize: "12px",
                  color: "#F4F7F5",
                }}
              />
              <Area
                type="monotone"
                dataKey="close"
                name="Price"
                stroke="#22FF66"
                strokeWidth={2}
                fill="url(#simplePriceFill)"
              />
              {showTrendLine && (
                <Line
                  type="monotone"
                  dataKey="sma_20"
                  name="20-Day Average"
                  stroke="#F5B731"
                  dot={false}
                  strokeWidth={1.6}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Plain-English "Why is it moving?" + Next Step Guided Buttons */}
      <div className="mt-5 grid grid-cols-1 items-center gap-4 border border-white/10 bg-[#080C0A] p-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[#22FF66]">
            Why is it moving?
          </div>
          <p className="mt-1 text-sm text-[#DCE6DF]">
            {momentumExplanation} {newsTone}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
          <button
            type="button"
            onClick={onPredictClick}
            disabled={predictLoading}
            className="btn-cyber flex items-center gap-2 px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider"
          >
            {predictLoading ? "Predicting..." : "Predict Future"}
            <ArrowRight className="h-4 w-4 text-[#22FF66]" />
          </button>

          <button
            type="button"
            onClick={onShouldIBuyClick}
            disabled={advisorLoading}
            className="btn-cyber-ghost flex items-center gap-2 px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider"
          >
            {advisorLoading ? "Checking..." : "Should I Buy?"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};

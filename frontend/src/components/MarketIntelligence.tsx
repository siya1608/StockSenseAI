import React, { useMemo, useState } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  Download,
  ExternalLink,
  Newspaper,
  Star,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { MarketIntelligenceResponse } from "../types";

interface MarketIntelligenceProps {
  market: MarketIntelligenceResponse | null;
  loading: boolean;
  inWatchlist: boolean;
  onToggleWatchlist: () => void;
  onExportReport: () => void;
  onPredictClick: () => void;
  onShouldIBuyClick: () => void;
}

const TIMEFRAMES = [
  { label: "1M", days: 22 },
  { label: "3M", days: 63 },
  { label: "6M", days: 126 },
  { label: "1Y", days: 252 },
] as const;

export const MarketIntelligence: React.FC<MarketIntelligenceProps> = ({
  market,
  loading,
  inWatchlist,
  onToggleWatchlist,
  onExportReport,
  onPredictClick,
  onShouldIBuyClick,
}) => {
  const [timeframe, setTimeframe] = useState<number>(126);
  const [showSma, setShowSma] = useState(true);
  const [showEma, setShowEma] = useState(false);
  const [showBB, setShowBB] = useState(false);
  const [showVolume, setShowVolume] = useState(false);

  const chartData = useMemo(() => {
    if (!market) return [];
    return market.history.slice(-timeframe);
  }, [market, timeframe]);

  if (loading && !market) {
    return (
      <section className="glass-panel p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 w-64 bg-white/10" />
          <div className="h-72 w-full bg-white/5" />
        </div>
      </section>
    );
  }

  if (!market) return null;

  const isPositive = market.price_change >= 0;
  const currencySymbol = market.currency === "INR" ? "₹" : "$";

  const freshnessBadge =
    market.data_freshness === "LIVE"
      ? "border-[#22FF66]/60 bg-[#1CE85C]/15 text-[#22FF66]"
      : market.data_freshness === "DELAYED"
      ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-300"
      : market.data_freshness === "DEMO"
      ? "border-amber-400/60 bg-amber-400/10 text-amber-300"
      : "border-white/20 bg-white/5 text-[#A7B5AC]";

  return (
    <section className="glass-panel p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#22FF66]">
              {market.ticker}
            </span>
            <span className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${freshnessBadge}`}>
              {market.data_freshness}
            </span>
            <span className="border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-[#9AA89F]">
              {market.data_source}
            </span>
          </div>
          <h2 className="mt-1.5 font-display text-2xl font-bold uppercase text-white sm:text-3xl">
            {market.company_name}
          </h2>
          {market.provider_note && (
            <p className="mt-1 font-mono text-[11px] text-[#7D8C82]">
              {market.provider_note}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="mr-2 text-left lg:text-right">
            <div className="font-display text-3xl font-bold text-white">
              {currencySymbol}
              {market.latest_price.toFixed(2)}
            </div>
            <div
              className={`flex items-center gap-1 font-mono text-xs font-semibold lg:justify-end ${
                isPositive ? "text-[#22FF66]" : "text-[#FF4D5A]"
              }`}
            >
              {isPositive ? (
                <TrendingUp className="h-3.5 w-3.5" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" />
              )}
              {isPositive ? "+" : ""}
              {currencySymbol}
              {Math.abs(market.price_change).toFixed(2)} ({isPositive ? "+" : ""}
              {market.price_change_pct.toFixed(2)}%) · {market.last_updated}
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleWatchlist}
            className={`flex items-center gap-1.5 border px-3.5 py-2 font-mono text-xs uppercase transition ${
              inWatchlist
                ? "border-[#22FF66] bg-[#1CE85C]/15 text-[#22FF66]"
                : "border-white/20 bg-white/[0.03] text-[#C4D0C8] hover:border-[#22FF66]/60 hover:text-white"
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${
                inWatchlist ? "fill-[#22FF66] text-[#22FF66]" : ""
              }`}
            />
            {inWatchlist ? "Saved" : "Watchlist"}
          </button>

          <button
            type="button"
            onClick={onExportReport}
            className="btn-cyber-ghost flex items-center gap-1.5 px-3.5 py-2 font-mono text-xs uppercase"
            title="Download stock analysis JSON report"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </div>
      </div>

      {/* OHLCV Session Strip */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        <div className="border border-white/10 bg-[#080C0A] px-3 py-2">
          <div className="font-mono text-[10px] uppercase text-[#7D8C82]">Open</div>
          <div className="font-mono text-sm font-semibold text-white">
            {currencySymbol}{market.open_price.toFixed(2)}
          </div>
        </div>
        <div className="border border-white/10 bg-[#080C0A] px-3 py-2">
          <div className="font-mono text-[10px] uppercase text-[#7D8C82]">High</div>
          <div className="font-mono text-sm font-semibold text-[#22FF66]">
            {currencySymbol}{market.high_price.toFixed(2)}
          </div>
        </div>
        <div className="border border-white/10 bg-[#080C0A] px-3 py-2">
          <div className="font-mono text-[10px] uppercase text-[#7D8C82]">Low</div>
          <div className="font-mono text-sm font-semibold text-[#FF4D5A]">
            {currencySymbol}{market.low_price.toFixed(2)}
          </div>
        </div>
        <div className="border border-white/10 bg-[#080C0A] px-3 py-2">
          <div className="font-mono text-[10px] uppercase text-[#7D8C82]">Prev Close</div>
          <div className="font-mono text-sm font-semibold text-white">
            {currencySymbol}{market.previous_close.toFixed(2)}
          </div>
        </div>
        <div className="col-span-2 border border-white/10 bg-[#080C0A] px-3 py-2 sm:col-span-1">
          <div className="font-mono text-[10px] uppercase text-[#7D8C82]">Volume</div>
          <div className="font-mono text-sm font-semibold text-white">
            {(market.volume / 1_000_000).toFixed(2)}M
          </div>
        </div>
      </div>

      {/* Main Grid: Chart + Technicals + News Sentiment */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {/* Chart Controls */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex border border-white/15 bg-[#060907]">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf.label}
                  type="button"
                  onClick={() => setTimeframe(tf.days)}
                  className={`px-3 py-1 font-mono text-[11px] transition ${
                    timeframe === tf.days
                      ? "bg-[#1CE85C]/20 font-bold text-[#22FF66]"
                      : "text-[#8B9A90] hover:text-white"
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setShowSma((s) => !s)}
                className={`border px-2.5 py-1 font-mono text-[11px] transition ${
                  showSma
                    ? "border-amber-400 bg-amber-400/15 text-amber-300"
                    : "border-white/15 text-[#8B9A90]"
                }`}
              >
                SMA 20/50
              </button>
              <button
                type="button"
                onClick={() => setShowEma((s) => !s)}
                className={`border px-2.5 py-1 font-mono text-[11px] transition ${
                  showEma
                    ? "border-cyan-400 bg-cyan-400/15 text-cyan-300"
                    : "border-white/15 text-[#8B9A90]"
                }`}
              >
                EMA 12/26
              </button>
              <button
                type="button"
                onClick={() => setShowBB((s) => !s)}
                className={`border px-2.5 py-1 font-mono text-[11px] transition ${
                  showBB
                    ? "border-violet-400 bg-violet-400/15 text-violet-300"
                    : "border-white/15 text-[#8B9A90]"
                }`}
              >
                Bollinger
              </button>
              <button
                type="button"
                onClick={() => setShowVolume((s) => !s)}
                className={`border px-2.5 py-1 font-mono text-[11px] transition ${
                  showVolume
                    ? "border-[#22FF66] bg-[#1CE85C]/15 text-[#22FF66]"
                    : "border-white/15 text-[#8B9A90]"
                }`}
              >
                Volume
              </button>
            </div>
          </div>

          <div className="h-80 w-full border border-white/10 bg-[#060907] p-3">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData}>
                <defs>
                  <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1CE85C" stopOpacity={0.3} />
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
                  yAxisId="price"
                  domain={["auto", "auto"]}
                  tick={{ fill: "#6E7D73", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                {showVolume && (
                  <YAxis
                    yAxisId="vol"
                    orientation="right"
                    hide
                    domain={[0, (dataMax: number) => dataMax * 4]}
                  />
                )}
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0B100D",
                    borderColor: "rgba(34,255,102,0.35)",
                    fontSize: "12px",
                    color: "#F4F7F5",
                  }}
                />
                {showVolume && (
                  <Bar
                    yAxisId="vol"
                    dataKey="volume"
                    name="Volume"
                    fill="rgba(28,232,92,0.18)"
                  />
                )}
                <Area
                  yAxisId="price"
                  type="monotone"
                  dataKey="close"
                  name="Close"
                  stroke="#22FF66"
                  strokeWidth={2}
                  fill="url(#priceFill)"
                />
                {showSma && (
                  <>
                    <Line
                      yAxisId="price"
                      type="monotone"
                      dataKey="sma_20"
                      name="SMA 20"
                      stroke="#F5B731"
                      dot={false}
                      strokeWidth={1.4}
                    />
                    <Line
                      yAxisId="price"
                      type="monotone"
                      dataKey="sma_50"
                      name="SMA 50"
                      stroke="#A78BFA"
                      dot={false}
                      strokeWidth={1.4}
                    />
                  </>
                )}
                {showEma && (
                  <>
                    <Line
                      yAxisId="price"
                      type="monotone"
                      dataKey="ema_12"
                      name="EMA 12"
                      stroke="#22D3EE"
                      dot={false}
                      strokeWidth={1.3}
                    />
                    <Line
                      yAxisId="price"
                      type="monotone"
                      dataKey="ema_26"
                      name="EMA 26"
                      stroke="#F472B6"
                      dot={false}
                      strokeWidth={1.3}
                    />
                  </>
                )}
                {showBB && (
                  <>
                    <Line
                      yAxisId="price"
                      type="monotone"
                      dataKey="bb_upper"
                      name="BB Upper"
                      stroke="#C084FC"
                      strokeDasharray="4 4"
                      dot={false}
                      strokeWidth={1.2}
                    />
                    <Line
                      yAxisId="price"
                      type="monotone"
                      dataKey="bb_lower"
                      name="BB Lower"
                      stroke="#C084FC"
                      strokeDasharray="4 4"
                      dot={false}
                      strokeWidth={1.2}
                    />
                  </>
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Technical Indicator Strip */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="border border-white/10 bg-[#080C0A] p-3">
              <div className="font-mono text-[10px] uppercase text-[#7D8C82]">
                RSI (14)
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-white">
                {market.technicals.rsi_14 !== null
                  ? market.technicals.rsi_14.toFixed(1)
                  : "N/A"}
              </div>
              <div className="font-mono text-[10px] text-[#22FF66]">
                {market.technicals.rsi_state}
              </div>
            </div>

            <div className="border border-white/10 bg-[#080C0A] p-3">
              <div className="font-mono text-[10px] uppercase text-[#7D8C82]">
                MACD (12,26,9)
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-white">
                {market.technicals.macd !== null
                  ? market.technicals.macd.toFixed(2)
                  : "N/A"}
              </div>
              <div className="font-mono text-[10px] text-[#9AA89F]">
                {market.technicals.macd_trend.split(" (")[0]}
              </div>
            </div>

            <div className="border border-white/10 bg-[#080C0A] p-3">
              <div className="font-mono text-[10px] uppercase text-[#7D8C82]">
                20D Volatility
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-white">
                {market.technicals.volatility_20d_pct !== null
                  ? `${market.technicals.volatility_20d_pct}%`
                  : "N/A"}
              </div>
              <div className="font-mono text-[10px] text-[#9AA89F]">
                Annualized
              </div>
            </div>

            <div className="border border-white/10 bg-[#080C0A] p-3">
              <div className="font-mono text-[10px] uppercase text-[#7D8C82]">
                Volume Trend
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-white">
                {market.technicals.volume_ratio_20 !== null
                  ? `${market.technicals.volume_ratio_20}x`
                  : "N/A"}
              </div>
              <div className="font-mono text-[10px] text-[#9AA89F]">
                vs 20-Day Avg
              </div>
            </div>
          </div>

          {/* Guided Workflow Buttons */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-[#080C0A] p-3.5">
            <p className="text-xs text-[#C9D6CE]">{market.market_overview}</p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onPredictClick}
                className="btn-cyber flex items-center gap-1.5 px-4 py-2 font-mono text-xs uppercase"
              >
                Predict Future <ArrowRight className="h-3.5 w-3.5 text-[#22FF66]" />
              </button>
              <button
                type="button"
                onClick={onShouldIBuyClick}
                className="btn-cyber-ghost flex items-center gap-1.5 px-4 py-2 font-mono text-xs uppercase"
              >
                Should I Buy? <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* FinBERT News Sentiment Column */}
        <div className="flex flex-col border border-white/10 bg-[#080C0A] p-4 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Newspaper className="h-4 w-4 text-[#22FF66]" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
                News Sentiment
              </span>
            </div>
            <span
              className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${
                market.sentiment.overall_label === "positive"
                  ? "border-[#22FF66]/50 text-[#22FF66]"
                  : market.sentiment.overall_label === "negative"
                  ? "border-[#FF4D5A]/50 text-[#FF4D5A]"
                  : "border-white/20 text-[#9AA89F]"
              }`}
            >
              {market.sentiment.overall_label}
            </span>
          </div>

          <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] text-[#8B9A90]">
            <span>{market.sentiment.status}</span>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
            <div className="border border-[#22FF66]/25 bg-[#1CE85C]/5 py-1 text-[#22FF66]">
              +{market.sentiment.positive_count} Pos
            </div>
            <div className="border border-white/10 bg-white/[0.02] py-1 text-[#9AA89F]">
              {market.sentiment.neutral_count} Neu
            </div>
            <div className="border border-[#FF4D5A]/25 bg-[#FF4D5A]/5 py-1 text-[#FF4D5A]">
              -{market.sentiment.negative_count} Neg
            </div>
          </div>

          <div
            className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1"
            style={{ maxHeight: "310px" }}
          >
            {market.sentiment.articles.length === 0 ? (
              <p className="py-6 text-center font-mono text-xs text-[#7D8C82]">
                No recent headlines returned for {market.ticker}.
              </p>
            ) : (
              market.sentiment.articles.map((art, idx) => (
                <div
                  key={idx}
                  className="border border-white/10 bg-white/[0.02] p-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium leading-snug text-[#E6ECE8]">
                      {art.title}
                    </span>
                    {art.link && (
                      <a
                        href={art.link}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 text-[#1CE85C] hover:text-[#22FF66]"
                        title="Open article"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#7D8C82]">
                    <span>{art.publisher}</span>
                    <span
                      className={
                        art.sentiment_label === "positive"
                          ? "text-[#22FF66]"
                          : art.sentiment_label === "negative"
                          ? "text-[#FF4D5A]"
                          : "text-[#9AA89F]"
                      }
                    >
                      {art.sentiment_label}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

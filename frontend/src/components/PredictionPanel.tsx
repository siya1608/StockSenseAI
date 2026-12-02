import React, { useState } from "react";
import { AlertTriangle, TrendingDown, TrendingUp } from "lucide-react";
import type { PredictionResponse } from "../types";

interface PredictionPanelProps {
  prediction: PredictionResponse | null;
  loading: boolean;
  currencySymbol: string;
}

export const PredictionPanel: React.FC<PredictionPanelProps> = ({
  prediction,
  loading,
  currencySymbol,
}) => {
  const [selectedHorizon, setSelectedHorizon] = useState<1 | 5 | 10>(5);

  if (loading && !prediction) {
    return (
      <section id="prediction" className="glass-panel p-6">
        <div className="font-mono text-xs text-[#22FF66]">
          [ running.future.prediction ]
        </div>
        <p className="mt-2 text-sm text-[#9AA89F]">
          Analyzing historical price patterns with our AI prediction model...
        </p>
      </section>
    );
  }

  if (!prediction) return null;

  const active =
    prediction.horizons.find((h) => h.horizon_days === selectedHorizon) ||
    prediction.horizons[0];

  if (!active) return null;

  const isUp = active.direction === "UP";
  const mainChance = isUp ? active.prob_up : active.prob_down;

  const plainExplanation = isUp
    ? `Over the next ${active.horizon_days} trading ${
        active.horizon_days === 1 ? "day" : "days"
      }, our AI model estimates a ${active.prob_up}% chance of moving UP, with an estimated price around ${currencySymbol}${active.predicted_price.toFixed(
        2
      )} (${active.predicted_return_pct >= 0 ? "+" : ""}${
        active.predicted_return_pct
      }%).`
    : `Over the next ${active.horizon_days} trading ${
        active.horizon_days === 1 ? "day" : "days"
      }, our AI model estimates a ${active.prob_down}% chance of moving DOWN, with an estimated price around ${currencySymbol}${active.predicted_price.toFixed(
        2
      )} (${active.predicted_return_pct}%).`;

  return (
    <section id="prediction" className="glass-panel p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="font-mono text-xs italic text-[#22FF66]">
            [ 02. future.prediction ]
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase italic text-white">
            Future Prediction
          </h2>
          <p className="mt-0.5 text-xs text-[#9AA89F]">
            Will {prediction.ticker} likely move UP or DOWN?
          </p>
        </div>

        {/* 1-Day, 5-Day, 10-Day Tabs */}
        <div className="flex border border-white/15 bg-[#060907]">
          {([1, 5, 10] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setSelectedHorizon(days)}
              className={`px-4 py-2 font-mono text-xs uppercase transition ${
                selectedHorizon === days
                  ? "bg-[#1CE85C]/20 font-bold text-[#22FF66]"
                  : "text-[#8B9A90] hover:text-white"
              }`}
            >
              {days} {days === 1 ? "Day" : "Days"}
            </button>
          ))}
        </div>
      </div>

      {/* Main Selected Horizon Card */}
      <div className="mt-6 grid grid-cols-1 items-center gap-6 border border-white/10 bg-[#080C0A] p-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="font-mono text-xs uppercase tracking-wider text-[#8B9A90]">
            {active.horizon_days}-Day Outlook
          </div>
          <div className="mt-2 flex items-center gap-4">
            <span
              className={`inline-flex items-center gap-2 border px-4 py-2 font-display text-3xl font-bold italic ${
                isUp
                  ? "border-[#22FF66]/60 bg-[#1CE85C]/15 text-[#22FF66]"
                  : "border-[#FF4D5A]/60 bg-[#FF4D5A]/15 text-[#FF4D5A]"
              }`}
            >
              {isUp ? (
                <TrendingUp className="h-7 w-7" />
              ) : (
                <TrendingDown className="h-7 w-7" />
              )}
              {active.direction}
            </span>

            <div>
              <div className="font-display text-2xl font-bold text-white">
                {active.predicted_return_pct >= 0 ? "+" : ""}
                {active.predicted_return_pct}%
              </div>
              <div className="font-mono text-xs text-[#9AA89F]">
                Target: {currencySymbol}
                {active.predicted_price.toFixed(2)}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <p className="text-sm leading-relaxed text-[#E6EFE9]">
            {plainExplanation}
          </p>

          {/* Probability Bar */}
          <div className="mt-4">
            <div className="mb-1.5 flex justify-between font-mono text-xs">
              <span className="text-[#22FF66]">
                Chance of UP: {active.prob_up}%
              </span>
              <span className="text-[#FF4D5A]">
                Chance of DOWN: {active.prob_down}%
              </span>
            </div>
            <div className="flex h-2 w-full overflow-hidden bg-white/10">
              <div
                className="bg-[#22FF66]"
                style={{ width: `${active.prob_up}%` }}
              />
              <div
                className="bg-[#FF4D5A]"
                style={{ width: `${active.prob_down}%` }}
              />
            </div>
            <div className="mt-2 font-mono text-[11px] text-[#7D8C82]">
              Model confidence estimate: {mainChance}% · Typical price swing: ±
              {active.uncertainty_band_pct}% · Past test accuracy:{" "}
              {active.backtest_directional_accuracy}%
            </div>
          </div>
        </div>
      </div>

      {/* Uncertainty Notice */}
      <div className="mt-4 flex items-start gap-2.5 border border-amber-400/30 bg-amber-400/5 px-4 py-3 text-xs text-amber-200/90">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <span>
          <strong>Important:</strong> Stock predictions are uncertain estimates
          based on historical patterns — never guaranteed. Always consider
          risks before making any financial decision.
        </span>
      </div>
    </section>
  );
};


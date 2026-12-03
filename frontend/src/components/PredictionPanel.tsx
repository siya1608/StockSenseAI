import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Info, TrendingDown, TrendingUp } from "lucide-react";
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
        <div className="animate-pulse space-y-4">
          <div className="h-6 w-56 bg-white/10" />
          <div className="h-36 w-full bg-white/5" />
        </div>
      </section>
    );
  }

  if (!prediction) return null;

  const active =
    prediction.horizons.find((h) => h.horizon_days === selectedHorizon) ||
    prediction.horizons[0];

  if (!active) return null;

  const isUp = active.direction === "UP";

  return (
    <section id="prediction" className="glass-panel p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="font-mono text-xs text-[#22FF66]">
            [ 02. future.prediction · {prediction.model_type} ]
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase text-white">
            Future Prediction
          </h2>
          <p className="mt-0.5 text-xs text-[#9AA89F]">
            Separating observed historical facts from ML model forecasts.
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

      {/* Historical Facts vs Model Prediction */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Observed Historical Facts */}
        <div className="border border-white/10 bg-[#080C0A] p-4 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
              Historical Facts (Observed)
            </span>
            <span className="border border-white/15 px-2 py-0.5 font-mono text-[10px] text-[#9AA89F]">
              VERIFIED DATA
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#8B9A90]">Last 5 Trading Days Return:</span>
              <span
                className={`font-mono font-semibold ${
                  (prediction.historical_facts.last_5d_return_pct ?? 0) >= 0
                    ? "text-[#22FF66]"
                    : "text-[#FF4D5A]"
                }`}
              >
                {prediction.historical_facts.last_5d_return_pct !== null
                  ? `${prediction.historical_facts.last_5d_return_pct >= 0 ? "+" : ""}${prediction.historical_facts.last_5d_return_pct}%`
                  : "N/A"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8B9A90]">Last 20 Trading Days Return:</span>
              <span
                className={`font-mono font-semibold ${
                  (prediction.historical_facts.last_20d_return_pct ?? 0) >= 0
                    ? "text-[#22FF66]"
                    : "text-[#FF4D5A]"
                }`}
              >
                {prediction.historical_facts.last_20d_return_pct !== null
                  ? `${prediction.historical_facts.last_20d_return_pct >= 0 ? "+" : ""}${prediction.historical_facts.last_20d_return_pct}%`
                  : "N/A"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8B9A90]">20-Day Annualized Volatility:</span>
              <span className="font-mono text-white">
                {prediction.historical_facts.volatility_20d_pct !== null
                  ? `${prediction.historical_facts.volatility_20d_pct}%`
                  : "N/A"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8B9A90]">Volume vs 20-Day Average:</span>
              <span className="font-mono text-white">
                {prediction.historical_facts.volume_vs_avg !== null
                  ? `${prediction.historical_facts.volume_vs_avg}x`
                  : "N/A"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8B9A90]">RSI (14):</span>
              <span className="font-mono text-white">
                {prediction.historical_facts.rsi_14 ?? "N/A"}
              </span>
            </div>
          </div>

          {prediction.key_factors.length > 0 && (
            <div className="mt-4 border-t border-white/10 pt-3">
              <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[#22FF66]">
                Top Model Drivers
              </div>
              <ul className="space-y-1 text-[11px] text-[#C9D6CE]">
                {prediction.key_factors.map((f, idx) => (
                  <li key={idx}>• {f}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right: Model Prediction */}
        <div className="border border-white/10 bg-[#080C0A] p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
              ML Model Forecast ({active.horizon_days}-Day Horizon)
            </span>
            <span
              className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${
                active.is_calibrated
                  ? "border-[#22FF66]/50 bg-[#1CE85C]/10 text-[#22FF66]"
                  : "border-amber-400/50 bg-amber-400/10 text-amber-300"
              }`}
            >
              {active.is_calibrated ? "CALIBRATED" : "EXPLORATORY LEAN"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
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
                Estimated Target: {currencySymbol}
                {active.predicted_price.toFixed(2)} (±{active.uncertainty_band_pct}% RMSE band)
              </div>
            </div>
          </div>

          {/* Statistically Calibrated Probability vs Transparent Exploratory Note */}
          <div className="mt-5 border border-white/10 bg-[#050706] p-3.5">
            {active.is_calibrated ? (
              <div>
                <div className="mb-1.5 flex items-center justify-between font-mono text-xs">
                  <span className="flex items-center gap-1.5 text-[#22FF66]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Calibrated UP: {active.prob_up}%
                  </span>
                  <span className="text-[#FF4D5A]">
                    Calibrated DOWN: {active.prob_down}%
                  </span>
                </div>
                <div className="flex h-2 w-full overflow-hidden bg-white/10">
                  <div className="bg-[#22FF66]" style={{ width: `${active.prob_up}%` }} />
                  <div className="bg-[#FF4D5A]" style={{ width: `${active.prob_down}%` }} />
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2 text-xs text-amber-200/90">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <span className="font-semibold text-amber-300">
                    Confidence Not Calibrated:
                  </span>{" "}
                  {active.calibration_note}. No artificial confidence percentage is displayed.
                </div>
              </div>
            )}

            <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[#7D8C82]">
              <span>
                Out-of-sample hit rate: {active.backtest_directional_accuracy}% ({active.test_samples} test days)
              </span>
              <span>Backtest MAE: {active.backtest_mae_pct}%</span>
            </div>
          </div>

          <p className="mt-3 font-mono text-[11px] text-[#6E7D73]">
            {prediction.chronological_split_info}
          </p>
        </div>
      </div>

      {/* Uncertainty Notice */}
      <div className="mt-4 flex items-start gap-2.5 border border-amber-400/30 bg-amber-400/5 px-4 py-3 text-xs text-amber-200/90">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <span>{prediction.disclaimer}</span>
      </div>
    </section>
  );
};

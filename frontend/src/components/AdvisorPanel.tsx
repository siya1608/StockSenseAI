import React from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";
import type { AdvisorResponse } from "../types";

interface AdvisorPanelProps {
  advisor: AdvisorResponse | null;
  loading: boolean;
  onReanalyze: () => void;
}

export const AdvisorPanel: React.FC<AdvisorPanelProps> = ({
  advisor,
  loading,
  onReanalyze,
}) => {
  if (loading && !advisor) {
    return (
      <section id="advisor" className="glass-panel p-6">
        <div className="font-mono text-xs text-[#22FF66]">
          [ checking.should.i.buy ]
        </div>
        <p className="mt-2 text-sm text-[#9AA89F]">
          Combining future predictions with current market conditions...
        </p>
      </section>
    );
  }

  if (!advisor) return null;

  const isInsufficient = advisor.signal === "INSUFFICIENT DATA";

  const badgeStyle =
    advisor.signal === "BUY"
      ? "border-[#22FF66] bg-[#1CE85C]/15 text-[#22FF66] hover:bg-[#1CE85C]/25 shadow-[0_0_24px_rgba(34,255,102,0.22)]"
      : advisor.signal === "SELL"
      ? "border-[#FF4D5A] bg-[#FF4D5A]/15 text-[#FF4D5A] hover:bg-[#FF4D5A]/25"
      : advisor.signal === "HOLD"
      ? "border-amber-400 bg-amber-400/15 text-amber-300 hover:bg-amber-400/25"
      : "border-amber-400/60 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20";

  return (
    <section id="advisor" className="glass-panel p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="font-mono text-xs italic text-[#22FF66]">
            [ 03. should.i.buy · {advisor.llm_used} ]
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase italic text-white">
            Should I Buy?
          </h2>
          <p className="mt-0.5 text-xs text-[#9AA89F]">
            Research assessment combining AI predictions, price trends, and news.
          </p>
        </div>

        <button
          type="button"
          onClick={onReanalyze}
          disabled={loading}
          title="Click to re-run AI Should I Buy? analysis"
          className={`inline-flex cursor-pointer items-center justify-center gap-3 border px-6 py-3 font-display text-2xl font-bold italic tracking-wider transition disabled:opacity-60 ${badgeStyle}`}
        >
          <span>{loading ? "ANALYZING..." : advisor.signal}</span>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Signal Spectrum Indicator */}
      <div className="mt-4 grid grid-cols-3 gap-2 font-mono text-[11px] uppercase">
        {(["BUY", "HOLD", "SELL"] as const).map((sig) => {
          const active = advisor.signal === sig;
          const activeCls =
            sig === "BUY"
              ? "border-[#22FF66] bg-[#1CE85C]/15 text-[#22FF66] font-bold"
              : sig === "HOLD"
              ? "border-amber-400 bg-amber-400/15 text-amber-300 font-bold"
              : "border-[#FF4D5A] bg-[#FF4D5A]/15 text-[#FF4D5A] font-bold";
          return (
            <div
              key={sig}
              className={`border py-1.5 text-center transition ${
                active
                  ? activeCls
                  : "border-white/10 bg-white/[0.02] text-[#6E7D73]"
              }`}
            >
              {sig} {active ? "· AI SIGNAL" : ""}
            </div>
          );
        })}
      </div>

      {isInsufficient ? (
        <div className="mt-5 flex items-start gap-3 border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-100">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <div className="font-semibold text-amber-300">
              Not Enough Evidence for a Clear Signal
            </div>
            <p className="mt-1 text-xs leading-relaxed text-amber-100/85">
              {advisor.summary}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm leading-relaxed text-[#E3EBE6]">
          {advisor.summary}
        </p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Positive Signals */}
        <div className="border border-[#22FF66]/25 bg-[#080C0A] p-4">
          <div className="mb-3 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#22FF66]">
            <CheckCircle2 className="h-4 w-4" />
            Positive Signals
          </div>
          {advisor.bullish_factors.length === 0 ? (
            <p className="text-xs text-[#6E7D73]">
              No strong positive signals found right now.
            </p>
          ) : (
            <ul className="space-y-2 text-xs leading-relaxed text-[#C9D6CE]">
              {advisor.bullish_factors.slice(0, 4).map((f, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-[#22FF66]">+</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Possible Risks */}
        <div className="border border-amber-400/25 bg-[#080C0A] p-4">
          <div className="mb-3 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-amber-300">
            <ShieldAlert className="h-4 w-4" />
            Possible Risks
          </div>
          {advisor.risks.length === 0 && advisor.bearish_factors.length === 0 ? (
            <p className="text-xs text-[#6E7D73]">
              No additional risks highlighted.
            </p>
          ) : (
            <ul className="space-y-2 text-xs leading-relaxed text-[#C9D6CE]">
              {[...advisor.bearish_factors, ...advisor.risks]
                .slice(0, 4)
                .map((r, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-amber-300">!</span>
                    <span>{r}</span>
                  </li>
                ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#6E7D73]">
        <span>Evidence: {advisor.evidence_status}</span>
        <span>For educational & research purposes only — not financial advice.</span>
      </div>
    </section>
  );
};

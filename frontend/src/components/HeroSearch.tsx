import React, { useMemo, useState } from "react";
import { ArrowUpRight, Search, Star, Trash2 } from "lucide-react";
import type { CompanyOption } from "../types";

export const FAMILIAR_COMPANIES: CompanyOption[] = [
  { name: "Apple", ticker: "AAPL", market: "US" },
  { name: "NVIDIA", ticker: "NVDA", market: "US" },
  { name: "Microsoft", ticker: "MSFT", market: "US" },
  { name: "Google", ticker: "GOOGL", market: "US" },
  { name: "Amazon", ticker: "AMZN", market: "US" },
  { name: "Tesla", ticker: "TSLA", market: "US" },
  { name: "Reliance", ticker: "RELIANCE.NS", market: "India" },
  { name: "Tata Motors", ticker: "TATAMOTORS.NS", market: "India" },
  { name: "TCS", ticker: "TCS.NS", market: "India" },
  { name: "Infosys", ticker: "INFY.NS", market: "India" },
  { name: "HDFC Bank", ticker: "HDFCBANK.NS", market: "India" },
  { name: "ICICI Bank", ticker: "ICICIBANK.NS", market: "India" },
];

interface HeroSearchProps {
  activeTicker: string;
  loading: boolean;
  watchlist: CompanyOption[];
  onSelectCompany: (ticker: string) => void;
  onRemoveFromWatchlist: (ticker: string) => void;
}

export const HeroSearch: React.FC<HeroSearchProps> = ({
  activeTicker,
  loading,
  watchlist,
  onSelectCompany,
  onRemoveFromWatchlist,
}) => {
  const [query, setQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FAMILIAR_COMPANIES;
    return FAMILIAR_COMPANIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.ticker.toLowerCase().includes(q)
    );
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const exactMatch = FAMILIAR_COMPANIES.find(
      (c) =>
        c.name.toLowerCase() === q.toLowerCase() ||
        c.ticker.toLowerCase() === q.toLowerCase()
    );
    const target = exactMatch ? exactMatch.ticker : suggestions[0]?.ticker || q.toUpperCase();
    setShowDropdown(false);
    onSelectCompany(target);
  };

  return (
    <section
      id="explorer"
      className="relative overflow-hidden border-b border-white/10 bg-[#050706] py-10 sm:py-14"
    >
      {/* Diagonal geometric dark facet */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "linear-gradient(125deg, rgba(22,28,24,0.55) 0%, rgba(5,7,6,0.95) 55%, rgba(16,24,19,0.5) 100%)",
        }}
      />
      <div className="pointer-events-none absolute left-1/3 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1CE85C]/15 blur-[110px]" />

      {/* Left contour wireframe lines */}
      <svg
        className="pointer-events-none absolute -left-12 bottom-0 h-full w-1/2 opacity-35"
        viewBox="0 0 600 400"
        fill="none"
        aria-hidden="true"
      >
        {Array.from({ length: 16 }).map((_, i) => (
          <path
            key={i}
            d={`M -40 ${380 - i * 12} Q ${140 + i * 6} ${180 - i * 5}, ${
              320 + i * 8
            } ${260 + i * 3} T 620 ${360 - i * 8}`}
            stroke="#1CE85C"
            strokeOpacity={0.12 + i * 0.015}
            strokeWidth="1"
          />
        ))}
      </svg>

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-4 sm:px-6 lg:grid-cols-12">
        {/* Left: Company Search & Familiar Companies */}
        <div className="lg:col-span-8">
          <div className="mb-2 font-mono text-xs italic tracking-wider text-[#22FF66]">
            [ 01. stock.explorer ]
          </div>

          <h1 className="font-display text-3xl font-bold uppercase italic leading-[1.02] tracking-tight text-white sm:text-5xl">
            EXPLORE ANY STOCK
            <span className="block text-[#1CE85C]">IN PLAIN ENGLISH</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#9AA89F]">
            Search by company name (like <span className="text-white">Reliance</span>,{" "}
            <span className="text-white">Tata Motors</span>, or{" "}
            <span className="text-white">Apple</span>) to see live prices, predict
            whether it may go UP or DOWN, and ask AI questions.
          </p>

          {/* Search Bar with Autocomplete Dropdown */}
          <form
            onSubmit={handleSubmit}
            className="relative mt-6 flex flex-col gap-3 sm:flex-row sm:items-stretch"
          >
            <div className="relative flex-1 sm:max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1CE85C]" />
              <input
                type="text"
                value={query}
                onFocus={() => setShowDropdown(true)}
                onBlur={() => setTimeout(() => setShowDropdown(false), 180)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowDropdown(true);
                }}
                placeholder="Search company name or symbol (e.g. Reliance, Apple)"
                className="w-full border border-[#1CE85C]/40 bg-[#0A0E0C]/95 py-3 pl-10 pr-4 text-sm text-white placeholder-[#6B7A70] outline-none transition focus:border-[#22FF66] focus:shadow-[0_0_20px_rgba(34,255,102,0.18)]"
              />

              {showDropdown && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto border border-[#1CE85C]/35 bg-[#0A0E0C] shadow-2xl">
                  {suggestions.map((c) => (
                    <button
                      key={c.ticker}
                      type="button"
                      onMouseDown={() => {
                        setQuery(c.name);
                        setShowDropdown(false);
                        onSelectCompany(c.ticker);
                      }}
                      className="flex w-full items-center justify-between border-b border-white/5 px-4 py-2.5 text-left text-sm transition hover:bg-[#1CE85C]/10"
                    >
                      <span className="font-medium text-white">{c.name}</span>
                      <span className="font-mono text-xs text-[#22FF66]">
                        {c.ticker} · {c.market}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="btn-cyber flex items-center justify-center gap-2 px-7 py-3 font-mono text-xs font-semibold uppercase tracking-[0.16em]"
            >
              {loading ? "Loading..." : "View Stock"}
              <ArrowUpRight className="h-4 w-4 text-[#22FF66]" />
            </button>
          </form>

          {/* Familiar Companies Quick Grid */}
          <div className="mt-5">
            <div className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#6E7D73]">
              Popular Companies:
            </div>
            <div className="flex flex-wrap gap-2">
              {FAMILIAR_COMPANIES.map((c) => (
                <button
                  key={c.ticker}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setQuery(c.name);
                    onSelectCompany(c.ticker);
                  }}
                  className={`border px-3 py-1.5 text-xs transition ${
                    activeTicker === c.ticker
                      ? "border-[#22FF66] bg-[#1CE85C]/15 font-semibold text-[#22FF66]"
                      : "border-white/10 bg-white/[0.02] text-[#B4C2B9] hover:border-[#1CE85C]/50 hover:text-white"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Floating Watchlist Card */}
        <div className="lg:col-span-4">
          <div className="glass-panel p-4">
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 fill-[#22FF66] text-[#22FF66]" />
                <span className="font-display text-xs font-bold uppercase italic tracking-widest text-[#22FF66]">
                  MY WATCHLIST
                </span>
              </div>
              <span className="font-mono text-[10px] text-[#7D8C82]">
                {watchlist.length} SAVED
              </span>
            </div>

            {watchlist.length === 0 ? (
              <p className="py-5 text-center text-xs text-[#7D8C82]">
                Your watchlist is empty. Click "Add to Watchlist" on any stock
                below to save it here.
              </p>
            ) : (
              <ul className="space-y-2">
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
                      onClick={() => onSelectCompany(item.ticker)}
                      className="flex-1 text-left"
                    >
                      <div className="text-xs font-semibold text-white">
                        {item.name}
                      </div>
                      <div className="font-mono text-[10px] text-[#22FF66]">
                        {item.ticker}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFromWatchlist(item.ticker)}
                      className="p-1 text-[#6E7D73] transition hover:text-[#FF4D5A]"
                      title="Remove from Watchlist"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="hatch-bar h-2.5 flex-1 opacity-50" />
              <div className="h-1.5 w-8 bg-[#22FF66]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

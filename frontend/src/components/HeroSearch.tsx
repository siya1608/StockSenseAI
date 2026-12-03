import React, { useEffect, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { api } from "../services/api";
import type { CompanyOption } from "../types";

export const FAMILIAR_COMPANIES: CompanyOption[] = [
  { name: "Reliance", ticker: "RELIANCE.NS", market: "NSE" },
  { name: "TCS", ticker: "TCS.NS", market: "NSE" },
  { name: "Infosys", ticker: "INFY.NS", market: "NSE" },
  { name: "HDFC Bank", ticker: "HDFCBANK.NS", market: "NSE" },
  { name: "ICICI Bank", ticker: "ICICIBANK.NS", market: "NSE" },
  { name: "Tata Motors", ticker: "TMPV.NS", market: "NSE" },
  { name: "SBI", ticker: "SBIN.NS", market: "NSE" },
  { name: "Apple", ticker: "AAPL", market: "US" },
  { name: "NVIDIA", ticker: "NVDA", market: "US" },
  { name: "Microsoft", ticker: "MSFT", market: "US" },
  { name: "Google", ticker: "GOOGL", market: "US" },
  { name: "Tesla", ticker: "TSLA", market: "US" },
];

interface HeroSearchProps {
  activeTicker: string;
  loading: boolean;
  onSelectCompany: (ticker: string) => void;
}

export const HeroSearch: React.FC<HeroSearchProps> = ({
  activeTicker,
  loading,
  onSelectCompany,
}) => {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<CompanyOption[]>(FAMILIAR_COMPANIES);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setSuggestions(FAMILIAR_COMPANIES);
      return;
    }
    const timer = setTimeout(() => {
      api
        .searchCompanies(q)
        .then((res) => {
          if (res.length > 0) setSuggestions(res);
          else {
            setSuggestions(
              FAMILIAR_COMPANIES.filter(
                (c) =>
                  c.name.toLowerCase().includes(q.toLowerCase()) ||
                  c.ticker.toLowerCase().includes(q.toLowerCase())
              )
            );
          }
        })
        .catch(() => {
          // fallback to local list if search fails
        });
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const exact = suggestions.find(
      (c) =>
        c.name.toLowerCase() === q.toLowerCase() ||
        c.ticker.toLowerCase() === q.toLowerCase()
    );
    const target = exact ? exact.ticker : suggestions[0]?.ticker || q.toUpperCase();
    setShowDropdown(false);
    onSelectCompany(target);
  };

  return (
    <section
      id="explorer"
      className="glass-panel p-5 sm:p-6"
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="font-mono text-xs text-[#22FF66]">
            [ stock.explorer · 8,249+ indian & global stocks ]
          </div>
          <h2 className="mt-1 font-display text-xl font-bold uppercase text-white sm:text-2xl">
            Search & Select a Stock
          </h2>
          <p className="mt-1 text-xs text-[#9AA89F]">
            Search any NSE/BSE company (e.g., Reliance, Bajaj Finance, TCS) or
            US stock symbol (e.g., AAPL, NVDA).
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="relative flex w-full flex-col gap-2.5 sm:flex-row lg:w-auto lg:min-w-[440px]"
        >
          <div className="relative flex-1">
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
              placeholder="Search company name or ticker..."
              className="w-full border border-[#1CE85C]/40 bg-[#070B09] py-2.5 pl-10 pr-4 text-sm text-white placeholder-[#6B7A70] outline-none transition focus:border-[#22FF66]"
            />

            {showDropdown && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto border border-[#1CE85C]/35 bg-[#0A0E0C] shadow-2xl">
                {suggestions.map((c) => (
                  <button
                    key={`${c.ticker}-${c.market}`}
                    type="button"
                    onMouseDown={() => {
                      setQuery(c.name);
                      setShowDropdown(false);
                      onSelectCompany(c.ticker);
                    }}
                    className="flex w-full items-center justify-between border-b border-white/5 px-4 py-2.5 text-left text-xs transition hover:bg-[#1CE85C]/10"
                  >
                    <span className="truncate pr-2 font-medium text-white">
                      {c.name}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-[#22FF66]">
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
            className="btn-cyber flex items-center justify-center gap-1.5 px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider"
          >
            {loading ? "Loading..." : "Analyze"}
            <ArrowUpRight className="h-4 w-4 text-[#22FF66]" />
          </button>
        </form>
      </div>

      {/* Quick Pills */}
      <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-4">
        {FAMILIAR_COMPANIES.map((c) => (
          <button
            key={c.ticker}
            type="button"
            disabled={loading}
            onClick={() => {
              setQuery(c.name);
              onSelectCompany(c.ticker);
            }}
            className={`border px-3 py-1 text-xs transition ${
              activeTicker === c.ticker
                ? "border-[#22FF66] bg-[#1CE85C]/15 font-semibold text-[#22FF66]"
                : "border-white/10 bg-white/[0.02] text-[#B4C2B9] hover:border-[#1CE85C]/50 hover:text-white"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>
    </section>
  );
};

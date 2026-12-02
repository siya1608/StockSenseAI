import React, { useState } from "react";
import { ArrowRight, Lock, Mail, Presentation, User as UserIcon } from "lucide-react";
import { api } from "../services/api";
import type { User } from "../types";

interface LoginPageProps {
  onSuccess: (token: string, user: User) => void;
  onOpenSlides: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onSuccess,
  onOpenSlides,
}) => {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === "login"
          ? await api.login(email, password)
          : await api.register(name, email, password);
      onSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.login("demo@stocksense.ai", "password123");
      onSuccess(res.token, res.user);
    } catch (loginErr) {
      const msg = loginErr instanceof Error ? loginErr.message : "";
      if (msg.includes("405") || msg.includes("Backend API")) {
        setError(msg);
      } else {
        try {
          const res = await api.register(
            "Demo Researcher",
            "demo@stocksense.ai",
            "password123"
          );
          onSuccess(res.token, res.user);
        } catch (regErr) {
          setError(
            regErr instanceof Error ? regErr.message : "Demo sign-in failed."
          );
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#050706] text-[#F4F7F5]">
      {/* Diagonal geometric dark facet */}
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "linear-gradient(125deg, rgba(22,28,24,0.6) 0%, rgba(5,7,6,0.96) 55%, rgba(16,24,19,0.55) 100%)",
        }}
      />

      {/* Emerald radial glow */}
      <div className="pointer-events-none absolute left-1/3 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1CE85C]/15 blur-[120px]" />

      {/* Contour wireframe waves */}
      <svg
        className="pointer-events-none absolute -left-16 bottom-0 h-full w-1/2 opacity-40"
        viewBox="0 0 600 400"
        fill="none"
        aria-hidden="true"
      >
        {Array.from({ length: 18 }).map((_, i) => (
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

      {/* Thin circular arc */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 hidden h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15 lg:block" />

      {/* Top Bar */}
      <header className="relative z-10 border-b border-white/10 bg-[#050706]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-baseline gap-1">
            <span className="font-display text-xl font-bold italic text-white">
              STOCKSENSE
            </span>
            <span className="font-display text-xl font-normal text-[#1CE85C]">
              AI
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenSlides}
            className="btn-cyber-ghost flex items-center gap-2 px-4 py-1.5 font-mono text-xs uppercase tracking-wider"
          >
            <Presentation className="h-3.5 w-3.5" />
            Project Slides
          </button>
        </div>
      </header>

      {/* Center Auth Container */}
      <main className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="font-mono text-xs italic tracking-wider text-[#22FF66]">
            [ researcher.access.portal ]
          </div>
          <h1 className="mt-2 font-display text-4xl font-bold uppercase italic leading-[0.98] text-white sm:text-5xl">
            PREDICTIVE
            <span className="block text-[#1CE85C]">EQUITY TERMINAL</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#9AA89F]">
            Sign in to access chronological XGBoost forecasting, FinBERT news
            sentiment, Gemini explainable Buy/Hold/Sell signals, and your
            document-grounded RAG financial assistant.
          </p>

          <div className="mt-8 flex items-center gap-3">
            <div className="hatch-bar h-2.5 w-36 opacity-60" />
            <div className="h-1.5 w-10 bg-[#22FF66]" />
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="glass-panel mx-auto max-w-md p-6 sm:p-8">
            {/* Mode Switcher */}
            <div className="mb-6 grid grid-cols-2 border border-white/10 bg-[#060907]">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`py-2.5 font-mono text-xs uppercase tracking-wider transition ${
                  mode === "login"
                    ? "bg-[#1CE85C]/15 text-[#22FF66] border-b-2 border-[#22FF66]"
                    : "text-[#8B9A90] hover:text-white"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError(null);
                }}
                className={`py-2.5 font-mono text-xs uppercase tracking-wider transition ${
                  mode === "register"
                    ? "bg-[#1CE85C]/15 text-[#22FF66] border-b-2 border-[#22FF66]"
                    : "text-[#8B9A90] hover:text-white"
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div>
                  <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#9AA89F]">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1CE85C]" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Mercer"
                      className="w-full border border-white/15 bg-[#050706] py-2.5 pl-10 pr-3 text-sm text-white placeholder-[#5F6E64] outline-none focus:border-[#22FF66]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#9AA89F]">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1CE85C]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="researcher@stocksense.ai"
                    className="w-full border border-white/15 bg-[#050706] py-2.5 pl-10 pr-3 text-sm text-white placeholder-[#5F6E64] outline-none focus:border-[#22FF66]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#9AA89F]">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1CE85C]" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full border border-white/15 bg-[#050706] py-2.5 pl-10 pr-3 text-sm text-white placeholder-[#5F6E64] outline-none focus:border-[#22FF66]"
                  />
                </div>
              </div>

              {error && (
                <div className="border border-[#FF4D5A]/50 bg-[#FF4D5A]/10 px-3 py-2 font-mono text-xs text-[#FF9BA3]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-cyber flex w-full items-center justify-center gap-2 py-3 font-mono text-xs font-semibold uppercase tracking-[0.18em]"
              >
                {loading
                  ? "Authenticating..."
                  : mode === "login"
                  ? "Enter Terminal"
                  : "Register & Enter"}
                <ArrowRight className="h-4 w-4 text-[#22FF66]" />
              </button>
            </form>

            <div className="mt-4 border-t border-white/10 pt-4">
              <button
                type="button"
                disabled={loading}
                onClick={handleQuickDemoLogin}
                className="btn-cyber-ghost w-full py-2.5 font-mono text-xs uppercase tracking-wider"
              >
                Quick Demo Sign-In (1-Click)
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-white/10 py-4 text-center font-mono text-[11px] text-[#6E7D73]">
        StockSense AI · Research & Decision-Support Platform
      </footer>
    </div>
  );
};

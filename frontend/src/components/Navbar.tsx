import React, { useState } from "react";
import { LogOut, Menu, Presentation, Settings, X } from "lucide-react";
import type { User } from "../types";

interface NavbarProps {
  user: User;
  demoMode: boolean;
  onToggleDemo: () => void;
  onOpenSlides: () => void;
  onOpenProfile: () => void;
  onLogout: () => void;
}

const NAV_LINKS = [
  { href: "#dashboard", label: "Dashboard" },
  { href: "#explorer", label: "Explorer" },
  { href: "#prediction", label: "Predictions" },
  { href: "#advisor", label: "Should I Buy?" },
  { href: "#ask-ai", label: "Ask AI" },
];

export const Navbar: React.FC<NavbarProps> = ({
  user,
  demoMode,
  onToggleDemo,
  onOpenSlides,
  onOpenProfile,
  onLogout,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#050706]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-4">
          <a href="#dashboard" className="flex items-baseline gap-1 tracking-tight">
            <span className="font-display text-xl font-bold italic text-white">
              STOCKSENSE
            </span>
            <span className="font-display text-xl font-normal text-[#1CE85C]">
              AI
            </span>
          </a>
          <span className="hidden border-l border-white/15 pl-4 font-mono text-[11px] leading-tight text-[#8B9A90] sm:inline-block">
            India & Global
            <br />
            <span className="text-[#1CE85C]">{user.name}</span>
          </span>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-5 text-xs font-medium tracking-wide text-[#9AA89F] lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="transition hover:text-[#22FF66]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSlides}
            className="btn-cyber-ghost hidden items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider sm:flex"
          >
            <Presentation className="h-3.5 w-3.5" />
            Slides
          </button>

          <button
            type="button"
            onClick={onToggleDemo}
            className={`px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition ${
              demoMode
                ? "border border-amber-400/70 bg-amber-400/15 text-amber-300"
                : "border border-white/15 bg-white/5 text-[#9AA89F] hover:border-[#1CE85C]/50 hover:text-white"
            }`}
            title="Switch between live/delayed market data and sample demo data"
          >
            {demoMode ? "Demo" : "Live"}
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-1.5 border border-white/15 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] uppercase text-[#C4D0C8] transition hover:border-[#1CE85C]/50 hover:text-white"
            title="Account & API Connection Status"
          >
            <Settings className="h-3.5 w-3.5 text-[#1CE85C]" />
            <span className="hidden md:inline">Status</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="hidden items-center gap-1.5 border border-white/15 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] uppercase text-[#9AA89F] transition hover:border-[#FF4D5A]/60 hover:text-[#FF4D5A] sm:flex"
            title="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="border border-white/15 bg-white/[0.03] p-1.5 text-white lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#070B09] px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="border border-white/5 px-3 py-2 text-xs font-medium text-[#C9D6CE] hover:border-[#1CE85C]/40 hover:text-[#22FF66]"
              >
                {link.label}
              </a>
            ))}
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSlides();
                }}
                className="btn-cyber-ghost flex flex-1 items-center justify-center gap-1.5 py-2 font-mono text-xs uppercase"
              >
                <Presentation className="h-3.5 w-3.5" />
                Slides
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="flex flex-1 items-center justify-center gap-1.5 border border-[#FF4D5A]/40 bg-[#FF4D5A]/10 py-2 font-mono text-xs uppercase text-[#FF9BA3]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

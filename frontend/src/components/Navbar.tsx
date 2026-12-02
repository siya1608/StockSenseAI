import React from "react";
import { LogOut, Presentation } from "lucide-react";
import type { User } from "../types";

interface NavbarProps {
  user: User;
  demoMode: boolean;
  onToggleDemo: () => void;
  onOpenSlides: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  demoMode,
  onToggleDemo,
  onOpenSlides,
  onLogout,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#050706]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-4">
          <a href="#explorer" className="flex items-baseline gap-1 tracking-tight">
            <span className="font-display text-xl font-bold italic text-white">
              STOCKSENSE
            </span>
            <span className="font-display text-xl font-normal text-[#1CE85C]">
              AI
            </span>
          </a>
          <span className="hidden border-l border-white/15 pl-4 font-mono text-[11px] leading-tight text-[#1CE85C]/90 sm:inline-block">
            Simple AI Stock
            <br />
            <span className="text-[#7D8C82]">Explorer · {user.name}</span>
          </span>
        </div>

        <nav className="hidden items-center gap-6 text-xs font-medium tracking-wide text-[#9AA89F] lg:flex">
          <a href="#explorer" className="transition hover:text-[#22FF66]">
            Stock Explorer
          </a>
          <a href="#prediction" className="transition hover:text-[#22FF66]">
            Future Prediction
          </a>
          <a href="#advisor" className="transition hover:text-[#22FF66]">
            Should I Buy?
          </a>
          <a href="#ask-ai" className="transition hover:text-[#22FF66]">
            Ask AI
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSlides}
            className="btn-cyber-ghost flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider"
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
            title="Switch between real market data and sample demo data"
          >
            {demoMode ? "Demo Data" : "Live Data"}
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1.5 border border-white/15 bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#9AA89F] transition hover:border-[#FF4D5A]/60 hover:text-[#FF4D5A]"
            title="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};

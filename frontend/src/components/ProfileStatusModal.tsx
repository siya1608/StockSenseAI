import React from "react";
import { CheckCircle2, Cpu, Database, LogOut, RefreshCw, X, XCircle } from "lucide-react";
import type { HealthStatus, User } from "../types";

interface ProfileStatusModalProps {
  open: boolean;
  user: User;
  health: HealthStatus | null;
  autoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  onClose: () => void;
  onLogout: () => void;
}

export const ProfileStatusModal: React.FC<ProfileStatusModalProps> = ({
  open,
  user,
  health,
  autoRefresh,
  onToggleAutoRefresh,
  onClose,
  onLogout,
}) => {
  if (!open) return null;

  const StatusRow = ({ label, active }: { label: string; active: boolean }) => (
    <div className="flex items-center justify-between border border-white/10 bg-[#070B09] px-3 py-2 text-xs">
      <span className="text-[#C9D6CE]">{label}</span>
      <span
        className={`flex items-center gap-1.5 font-mono text-[11px] ${
          active ? "text-[#22FF66]" : "text-amber-300"
        }`}
      >
        {active ? (
          <>
            <CheckCircle2 className="h-3.5 w-3.5" /> Connected
          </>
        ) : (
          <>
            <XCircle className="h-3.5 w-3.5" /> Not Configured
          </>
        )}
      </span>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm">
      <div className="glass-panel w-full max-w-lg p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#22FF66]">
              [ account & system status ]
            </div>
            <h3 className="mt-0.5 font-display text-lg font-bold uppercase text-white">
              {user.name}
            </h3>
            <p className="font-mono text-xs text-[#8B9A90]">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className="text-[#8B9A90] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Auto-Refresh Setting */}
        <div className="mt-5 flex items-center justify-between border border-white/10 bg-[#080C0A] p-3.5">
          <div className="flex items-center gap-2.5">
            <RefreshCw className="h-4 w-4 text-[#22FF66]" />
            <div>
              <div className="text-xs font-semibold text-white">
                Dashboard Auto-Refresh (60s)
              </div>
              <div className="text-[11px] text-[#7D8C82]">
                Polls every 60s to respect Infoway API rate limits
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleAutoRefresh}
            className={`border px-3 py-1 font-mono text-xs uppercase transition ${
              autoRefresh
                ? "border-[#22FF66] bg-[#1CE85C]/15 text-[#22FF66]"
                : "border-white/20 text-[#9AA89F]"
            }`}
          >
            {autoRefresh ? "ON" : "OFF"}
          </button>
        </div>

        {/* Backend Services */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#8B9A90]">
            <Cpu className="h-3.5 w-3.5 text-[#1CE85C]" />
            Connected Providers
          </div>
          <StatusRow
            label="FastAPI Backend"
            active={health?.status === "ok"}
          />
          <StatusRow
            label="Infoway Indian Stock API (INDIAN_STOCK_API_KEY)"
            active={Boolean(health?.indian_stock_api_configured)}
          />
          <StatusRow
            label="Gemini AI Advisor & RAG (GEMINI_API_KEY)"
            active={Boolean(health?.gemini_configured)}
          />
          <StatusRow
            label="Groq AI Engine (GROQ_STOCK_API_KEY)"
            active={Boolean(health?.groq_configured)}
          />
          <div className="flex items-center justify-between border border-white/10 bg-[#070B09] px-3 py-2 text-xs">
            <span className="flex items-center gap-1.5 text-[#C9D6CE]">
              <Database className="h-3.5 w-3.5 text-[#1CE85C]" />
              Database Engine
            </span>
            <span className="font-mono text-[11px] uppercase text-[#22FF66]">
              {health?.database_backend || "sqlite"}
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-2 border border-[#FF4D5A]/50 bg-[#FF4D5A]/10 px-4 py-2 font-mono text-xs uppercase text-[#FF9BA3] transition hover:bg-[#FF4D5A]/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>

          <button
            type="button"
            onClick={onClose}
            className="btn-cyber px-5 py-2 font-mono text-xs uppercase"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

import React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export interface ToastMessage {
  id: number;
  type: "success" | "error" | "info";
  text: string;
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const styles =
    toast.type === "success"
      ? "border-[#22FF66]/60 bg-[#0B1710] text-[#DDFCE7]"
      : toast.type === "error"
      ? "border-[#FF4D5A]/60 bg-[#1A0B0D] text-[#FFD5D8]"
      : "border-cyan-400/50 bg-[#0A1318] text-cyan-100";

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm">
      <div
        className={`flex items-start gap-3 border px-4 py-3 shadow-2xl backdrop-blur-md ${styles}`}
      >
        {toast.type === "success" ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22FF66]" />
        ) : toast.type === "error" ? (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D5A]" />
        ) : (
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
        )}
        <p className="flex-1 text-xs leading-relaxed">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close notification"
          className="text-white/60 transition hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

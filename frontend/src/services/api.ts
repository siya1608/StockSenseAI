import type {
  AdvisorResponse,
  AuthResponse,
  CompanyOption,
  DashboardResponse,
  DocumentInfo,
  HealthStatus,
  MarketIntelligenceResponse,
  PredictionHistoryItem,
  PredictionResponse,
  RagChatResponse,
  User,
} from "../types";

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, options);
  if (!res.ok) {
    if (res.status === 405) {
      throw new Error(
        "Backend API is not reachable at this URL (HTTP 405). Set VITE_API_BASE_URL to your FastAPI backend URL or open locally at http://localhost:5173/."
      );
    }
    let detail = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (typeof err?.detail === "string") {
        detail = err.detail;
      } else if (Array.isArray(err?.detail) && err.detail.length > 0) {
        detail = err.detail
          .map((d: { msg?: string }) => d?.msg || "Invalid input")
          .join(", ");
      }
    } catch {
      // ignore non-json error
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<HealthStatus>("/api/health"),

  getDashboard: (demo: boolean) =>
    request<DashboardResponse>(`/api/dashboard?demo=${demo}`),

  searchCompanies: (q = "") =>
    request<CompanyOption[]>(`/api/stocks/search?q=${encodeURIComponent(q)}`),

  register: (name: string, email: string, password: string) =>
    request<AuthResponse>("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }),

  me: (token: string) =>
    request<User>("/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    }),

  logout: (token: string) =>
    request<{ status: string }>("/api/auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }),

  getWatchlist: (token: string) =>
    request<CompanyOption[]>("/api/watchlist", {
      headers: { Authorization: `Bearer ${token}` },
    }),

  addToWatchlist: (token: string, item: CompanyOption) =>
    request<CompanyOption>("/api/watchlist", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(item),
    }),

  removeFromWatchlist: (token: string, ticker: string) =>
    request<{ status: string; ticker: string }>(
      `/api/watchlist/${encodeURIComponent(ticker)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  getMarketIntelligence: (ticker: string, demo: boolean) =>
    request<MarketIntelligenceResponse>(
      `/api/market/${encodeURIComponent(ticker)}?demo=${demo}`
    ),

  getPredictions: (ticker: string, demo: boolean) =>
    request<PredictionResponse>(
      `/api/predict/${encodeURIComponent(ticker)}?demo=${demo}`
    ),

  getAdvisor: (ticker: string, demo: boolean) =>
    request<AdvisorResponse>(
      `/api/advisor/${encodeURIComponent(ticker)}?demo=${demo}`
    ),

  getHistory: (limit = 10) =>
    request<PredictionHistoryItem[]>(`/api/history?limit=${limit}`),

  listDocuments: () => request<DocumentInfo[]>("/api/rag/documents"),

  uploadDocument: async (file: File, tickerHint?: string): Promise<DocumentInfo> => {
    const form = new FormData();
    form.append("file", file);
    if (tickerHint?.trim()) {
      form.append("ticker_hint", tickerHint.trim().toUpperCase());
    }
    return request<DocumentInfo>("/api/rag/upload", {
      method: "POST",
      body: form,
    });
  },

  deleteDocument: (docId: string) =>
    request<{ status: string; doc_id: string }>(`/api/rag/documents/${docId}`, {
      method: "DELETE",
    }),

  chatRag: (question: string, tickerFilter?: string) =>
    request<RagChatResponse>("/api/rag/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        ticker_filter: tickerFilter || null,
      }),
    }),
};

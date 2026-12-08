import React, { useEffect, useState } from "react";
import {
  FileText,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import { api } from "../services/api";
import type { DocumentInfo, RagChatResponse } from "../types";
import { ConfirmModal } from "./ConfirmModal";

interface RagAssistantProps {
  activeTicker: string;
  companyName: string;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  meta?: RagChatResponse;
}

export const RagAssistant: React.FC<RagAssistantProps> = ({
  activeTicker,
  companyName,
  onNotify,
}) => {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [confirmDeleteDoc, setConfirmDeleteDoc] = useState<DocumentInfo | null>(
    null
  );
  const [confirmClearChat, setConfirmClearChat] = useState(false);

  const loadDocs = async () => {
    try {
      const list = await api.listDocuments();
      setDocuments(list);
    } catch {
      // ignore if backend not ready
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const uploaded = await api.uploadDocument(file, activeTicker);
      await loadDocs();
      onNotify("success", `Uploaded "${uploaded.filename}" (${uploaded.page_count} pages indexed).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      setUploadError(msg);
      onNotify("error", msg);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const confirmAndDeleteDoc = async () => {
    if (!confirmDeleteDoc) return;
    const target = confirmDeleteDoc;
    setConfirmDeleteDoc(null);
    try {
      await api.deleteDocument(target.doc_id);
      setDocuments((prev) => prev.filter((d) => d.doc_id !== target.doc_id));
      onNotify("info", `Removed "${target.filename}".`);
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to delete document."
      );
    }
  };

  const submitQuestion = async (qText: string) => {
    const q = qText.trim();
    if (!q || asking) return;

    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setQuestion("");
    setAsking(true);

    try {
      const res = await api.chatRag(q, activeTicker || undefined);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: res.answer, meta: res },
      ]);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to answer right now.";
      setMessages((prev) => [...prev, { role: "assistant", text: msg }]);
      onNotify("error", msg);
    } finally {
      setAsking(false);
    }
  };

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuestion(question);
  };

  const starterQuestions = [
    `What are ${companyName}'s main growth drivers?`,
    `What risks are mentioned in ${companyName}'s reports?`,
    "What does P/E ratio mean in simple terms?",
  ];

  return (
    <section id="ask-ai" className="glass-panel p-5 sm:p-6">
      <div className="border-b border-white/10 pb-4">
        <div className="font-mono text-xs text-[#22FF66]">
          [ 04. ask.ai · langchain + chromadb + gemini ]
        </div>
        <h2 className="mt-1 font-display text-2xl font-bold uppercase text-white">
          Ask AI
        </h2>
        <p className="mt-1 text-xs text-[#9AA89F]">
          Ask questions about <span className="text-white">{companyName}</span>{" "}
          or upload its annual/quarterly PDF report to get answers backed by
          official filings.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Simple PDF Upload */}
        <div className="flex flex-col border border-white/10 bg-[#080C0A] p-4 lg:col-span-4">
          <div className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
            Company Reports (PDF)
          </div>
          <p className="mt-1 text-[11px] text-[#7D8C82]">
            Upload annual or quarterly reports so AI can quote exact pages.
          </p>

          <label className="btn-cyber mt-3 flex cursor-pointer items-center justify-center gap-2 px-4 py-2.5 font-mono text-xs uppercase tracking-wider">
            <Upload className="h-4 w-4 text-[#22FF66]" />
            {uploading ? "Reading PDF..." : "Upload Company PDF"}
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>

          {uploadError && (
            <div className="mt-2 border border-[#FF4D5A]/40 bg-[#FF4D5A]/10 px-3 py-2 font-mono text-[11px] text-[#FF4D5A]">
              {uploadError}
            </div>
          )}

          <div
            className="mt-4 flex-1 space-y-2 overflow-y-auto"
            style={{ maxHeight: "240px" }}
          >
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E7D73]">
              Uploaded Reports ({documents.length})
            </div>

            {documents.length === 0 ? (
              <div className="border border-dashed border-white/10 p-4 text-center text-xs text-[#6E7D73]">
                No PDFs uploaded yet.
              </div>
            ) : (
              documents.map((doc) => (
                <div
                  key={doc.doc_id}
                  className="flex items-start justify-between gap-2 border border-white/10 bg-white/[0.02] p-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-white">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#22FF66]" />
                      <span className="truncate">{doc.filename}</span>
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-[#7D8C82]">
                      {doc.page_count} pages
                      {doc.ticker_hint ? ` · ${doc.ticker_hint}` : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteDoc(doc)}
                    className="shrink-0 p-1 text-[#7D8C82] hover:text-[#FF4D5A]"
                    title="Remove report"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Simple Chat */}
        <div className="flex flex-col border border-white/10 bg-[#080C0A] p-4 lg:col-span-8">
          <div className="flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-4">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-white">
                <MessageSquare className="h-5 w-5 shrink-0 text-[#22FF66]" />
                <span>Chat with StockSense AI</span>
              </div>

              <div className="flex items-center gap-2.5 border border-[#22FF66]/75 bg-[#0B1A11] px-4 py-2.5 shadow-[0_0_18px_rgba(34,255,102,0.12)]">
                <ShieldAlert className="h-5 w-5 shrink-0 text-[#22FF66]" />
                <p className="font-display text-sm font-bold tracking-wide text-white sm:text-base">
                  <span className="text-[#22FF66]">Our Predictions,</span>{" "}
                  Your Decisions,{" "}
                  <span className="text-[#22FF66]">Your Responsibility.</span>
                </p>
              </div>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearChat(true)}
                className="flex items-center gap-1 font-mono text-[11px] text-[#8B9A90] transition hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>

          <div
            className="mt-3 flex-1 space-y-4 overflow-y-auto pr-1"
            style={{ minHeight: "230px", maxHeight: "340px" }}
          >
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                <p className="text-xs text-[#8B9A90]">
                  Try asking one of these questions:
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {starterQuestions.map((sq, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => submitQuestion(sq)}
                      className="border border-white/15 bg-white/[0.03] px-3 py-1.5 text-xs text-[#DCE6DF] transition hover:border-[#22FF66] hover:text-[#22FF66]"
                    >
                      {sq}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, i) => (
                <div
                  key={i}
                  className={`p-3.5 ${
                    msg.role === "user"
                      ? "ml-8 border border-[#1CE85C]/30 bg-[#1CE85C]/5"
                      : "mr-4 border border-white/10 bg-[#050706]"
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#7D8C82]">
                      {msg.role === "user" ? "You" : "StockSense AI"}
                    </span>
                    {msg.meta && (
                      <span
                        className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${
                          msg.meta.answer_type === "DOCUMENT_BACKED"
                            ? "border-[#22FF66]/50 bg-[#1CE85C]/10 text-[#22FF66]"
                            : msg.meta.answer_type === "GENERAL_EXPLANATION"
                            ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-300"
                            : "border-amber-400/50 bg-amber-400/10 text-amber-300"
                        }`}
                      >
                        {msg.meta.answer_type === "DOCUMENT_BACKED"
                          ? "From Uploaded Report"
                          : msg.meta.answer_type === "GENERAL_EXPLANATION"
                          ? "General Explanation"
                          : "More Info Needed"}
                      </span>
                    )}
                  </div>

                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#E7EFEA]">
                    {msg.text}
                  </p>

                  {msg.meta && msg.meta.citations.length > 0 && (
                    <div className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#22FF66]">
                        Sources
                      </div>
                      {msg.meta.citations.map((cit, cIdx) => (
                        <div
                          key={cIdx}
                          className="border border-white/10 bg-white/[0.02] p-2 font-mono text-[11px] text-[#9AA89F]"
                        >
                          <div className="text-white">
                            {cit.filename} (Page {cit.page})
                          </div>
                          <p className="mt-1 text-[10px] text-[#7D8C82]">
                            "{cit.excerpt}"
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAsk} className="mt-4 flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`Ask a question about ${companyName}...`}
              className="flex-1 border border-white/15 bg-[#050706] px-3.5 py-2.5 text-sm text-white placeholder-[#5F6E64] outline-none focus:border-[#22FF66]"
            />
            <button
              type="submit"
              disabled={asking || !question.trim()}
              className="btn-cyber flex items-center gap-2 px-5 py-2.5 font-mono text-xs uppercase tracking-wider"
            >
              {asking ? "..." : "Ask"}
              <Send className="h-3.5 w-3.5 text-[#22FF66]" />
            </button>
          </form>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(confirmDeleteDoc)}
        title="Delete Uploaded Report?"
        message={`Remove "${confirmDeleteDoc?.filename}" from the RAG knowledge base? This cannot be undone.`}
        confirmLabel="Delete Report"
        onConfirm={confirmAndDeleteDoc}
        onCancel={() => setConfirmDeleteDoc(null)}
      />

      <ConfirmModal
        open={confirmClearChat}
        title="Clear Chat History?"
        message="Clear all messages in this Ask AI conversation?"
        confirmLabel="Clear Chat"
        onConfirm={() => {
          setMessages([]);
          setConfirmClearChat(false);
          onNotify("info", "Chat history cleared.");
        }}
        onCancel={() => setConfirmClearChat(false)}
      />
    </section>
  );
};

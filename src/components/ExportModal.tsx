import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Download,
  FileText,
  MessageSquareText,
  Printer,
  X,
} from "lucide-react";
import type { VerifiedBrief } from "../types/brief";
import {
  formatClientFollowUpMessage,
  formatClientSummary,
  getBriefReadinessMetrics,
} from "../lib/summaryFormatter";
import { PrintableBrief } from "./PrintableBrief";

type ExportTab = "markdown" | "followup" | "print";

interface ExportModalProps {
  isOpen: boolean;
  brief: VerifiedBrief;
  onClose: () => void;
  onNotify: (message: string, tone?: "success" | "info" | "error") => void;
}

function buildDownloadFilename(projectTitle: string): string {
  const slug = projectTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "briefready-scope"}.md`;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
}

export function ExportModal({
  isOpen,
  brief,
  onClose,
  onNotify,
}: ExportModalProps) {
  const [activeTab, setActiveTab] = useState<ExportTab>("markdown");
  const [copiedTab, setCopiedTab] = useState<ExportTab | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const markdownContent = formatClientSummary(brief);
  const followUpContent = formatClientFollowUpMessage(brief);
  const metrics = getBriefReadinessMetrics(brief);

  const handleCopy = async (content: string, tab: ExportTab) => {
    const ok = await copyText(content);
    if (ok) {
      setCopiedTab(tab);
      onNotify("Copied to clipboard");
      window.setTimeout(() => setCopiedTab(null), 1800);
    } else {
      onNotify("Unable to access clipboard", "error");
    }
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([markdownContent], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = buildDownloadFilename(brief.projectTitle);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify("Brief downloaded");
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-2.5 backdrop-blur-xs sm:p-4 print:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="export-modal-title"
              className="text-base font-bold text-slate-900"
            >
              Export &amp; Client Follow-Up
            </h2>
            <p className="text-xs text-slate-500">
              Share a quote-grounded brief, send open clarifying questions, or
              print for sign-off.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
                Scope Readiness: {metrics.readinessPercent}%
              </span>
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                {metrics.rawWordCount.toLocaleString()} raw{" "}
                {metrics.rawWordCount === 1 ? "word" : "words"} →{" "}
                {metrics.verifiedQuotesCount} verified{" "}
                {metrics.verifiedQuotesCount === 1 ? "quote" : "quotes"}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div
          role="tablist"
          aria-label="Export formats"
          className="flex flex-wrap gap-1.5 border-b border-slate-200 bg-slate-50/80 px-5 py-2.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "markdown"}
            onClick={() => setActiveTab("markdown")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "markdown"
                ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="h-3.5 w-3.5 text-indigo-600" />
            Structured Scope Brief (.md)
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "followup"}
            onClick={() => setActiveTab("followup")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "followup"
                ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5 text-amber-600" />
            Client Follow-Up Message
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "print"}
            onClick={() => setActiveTab("print")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "print"
                ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Printer className="h-3.5 w-3.5 text-emerald-600" />
            Print / Save PDF
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {activeTab === "markdown" && (
            <pre className="whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {markdownContent}
            </pre>
          )}

          {activeTab === "followup" && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Ready to paste directly into WhatsApp, Slack, or Gmail:
              </p>
              <pre className="whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-800">
                {followUpContent}
              </pre>
            </div>
          )}

          {activeTab === "print" && (
            <div className="overflow-hidden rounded-xl border border-slate-200 shadow-sm">
              <PrintableBrief brief={brief} />
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === "markdown" && (
              <>
                <button
                  type="button"
                  onClick={() => handleCopy(markdownContent, "markdown")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  {copiedTab === "markdown" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Markdown
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .md File
                </button>
              </>
            )}

            {activeTab === "followup" && (
              <button
                type="button"
                onClick={() => handleCopy(followUpContent, "followup")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500"
              >
                {copiedTab === "followup" ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Message
                  </>
                )}
              </button>
            )}

            {activeTab === "print" && (
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / Save as PDF
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

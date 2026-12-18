import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Link2,
  Mail,
  MessageCircle,
  MessageSquareText,
  Printer,
  X,
} from "lucide-react";
import type { FollowUpTone, VerifiedBrief } from "../types/brief";
import {
  formatClientFollowUpMessage,
  formatClientSummary,
  getBriefReadinessMetrics,
} from "../lib/summaryFormatter";
import { getSelectedQuestions } from "../lib/questions";
import { buildSignOffUrl } from "../lib/signoffCodec";
import { PrintableBrief } from "./PrintableBrief";

export type ExportTab = "markdown" | "followup" | "print";

interface ExportModalProps {
  isOpen: boolean;
  brief: VerifiedBrief;
  initialTab?: ExportTab;
  onClose: () => void;
  onNotify: (message: string, tone?: "success" | "info" | "error") => void;
  onSignOffLinkGenerated?: () => void;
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
  initialTab = "markdown",
  onClose,
  onNotify,
  onSignOffLinkGenerated,
}: ExportModalProps) {
  const [activeTab, setActiveTab] = useState<ExportTab>(initialTab);
  const [followUpTone, setFollowUpTone] = useState<FollowUpTone>("whatsapp");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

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
  const followUpContent = formatClientFollowUpMessage(brief, followUpTone);
  const metrics = getBriefReadinessMetrics(brief);
  const selectedQuestionsCount = getSelectedQuestions(brief).length;

  const handleCopy = async (
    content: string,
    key: string,
    toastMsg = "Copied to clipboard"
  ) => {
    const ok = await copyText(content);
    if (ok) {
      setCopiedKey(key);
      onNotify(toastMsg);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } else {
      onNotify("Unable to access clipboard", "error");
    }
  };

  const handleDownloadMarkdown = (content = markdownContent) => {
    const blob = new Blob([content], {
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

  const handleCopySignOffLink = async () => {
    const url = buildSignOffUrl(brief);
    onSignOffLinkGenerated?.();
    await handleCopy(url, "signoff-link", "Shareable sign-off link copied");
  };

  const handleOpenSignOffNewTab = () => {
    const signOffUrl = buildSignOffUrl(brief);
    onSignOffLinkGenerated?.();
    window.open(signOffUrl, "_blank", "noopener,noreferrer");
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
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#E6E5E0] bg-white shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E6E5E0] px-5 py-4">
          <div>
            <h2
              id="export-modal-title"
              className="text-base font-semibold tracking-tight text-[#0F172A]"
            >
              Copy Questions &amp; Export Brief
            </h2>
            <p className="text-xs text-[#334155]">
              Copy a ready-to-send message, download the project brief, or share
              a clean approval page link with your client.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-700">
                Ready: {metrics.readinessPercent}%
              </span>
              <span className="inline-flex items-center rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#334155]">
                {metrics.rawWordCount.toLocaleString()}{" "}
                {metrics.rawWordCount === 1 ? "word" : "words"} →{" "}
                {metrics.verifiedQuotesCount} exact{" "}
                {metrics.verifiedQuotesCount === 1 ? "quote" : "quotes"}
              </span>
              {brief.projectType && (
                <span className="inline-flex items-center rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2.5 py-0.5 text-[11px] font-medium text-[#0F172A]">
                  {brief.projectType}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="rounded-md p-1.5 text-[#64748B] hover:bg-[#FAF9F6] hover:text-[#18181B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Shareable Client Approval Link Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE1E7] bg-[#F4F6F9] px-5 py-2.5">
          <span className="text-xs font-medium text-[#334155]">
            Shareable Client Approval Link (no login needed for your client)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenSignOffNewTab}
              className="inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-white px-3 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5 text-emerald-600" />
              Preview Approval Page
            </button>
            <button
              type="button"
              onClick={handleCopySignOffLink}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
            >
              {copiedKey === "signoff-link" ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Link Copied!
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  Copy Approval Link
                </>
              )}
            </button>
          </div>
        </div>

        {/* Modal Tabs */}
        <div
          role="tablist"
          aria-label="Export formats"
          className="flex flex-wrap gap-1.5 border-b border-[#DCE1E7] bg-[#F4F6F9]/60 px-5 py-2.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "markdown"}
            onClick={() => setActiveTab("markdown")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              activeTab === "markdown"
                ? "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-[#DCE1E7]"
                : "text-[#334155] hover:text-[#0F172A]"
            }`}
          >
            <FileText className="h-3.5 w-3.5 text-[#0F172A]" />
            Project Brief (.md)
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "followup"}
            onClick={() => setActiveTab("followup")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              activeTab === "followup"
                ? "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-[#DCE1E7]"
                : "text-[#334155] hover:text-[#0F172A]"
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5 text-amber-600" />
            Client Message (WhatsApp / Email)
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "print"}
            onClick={() => setActiveTab("print")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              activeTab === "print"
                ? "bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-[#E6E5E0]"
                : "text-[#64748B] hover:text-[#18181B]"
            }`}
          >
            <Printer className="h-3.5 w-3.5 text-[#059669]" />
            Print / Save PDF
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {activeTab === "markdown" && (
            <pre className="whitespace-pre-wrap break-words rounded-lg border border-[#E6E5E0] bg-[#18181B] p-4 font-mono text-xs leading-relaxed text-zinc-100">
              {markdownContent}
            </pre>
          )}

          {activeTab === "followup" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-full border border-[#E6E5E0] bg-[#FAF9F6] p-0.5">
                  <button
                    type="button"
                    onClick={() => setFollowUpTone("whatsapp")}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      followUpTone === "whatsapp"
                        ? "bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                        : "text-[#64748B] hover:text-[#18181B]"
                    }`}
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#059669]" />
                    Short WhatsApp Check-In
                  </button>
                  <button
                    type="button"
                    onClick={() => setFollowUpTone("formal_email")}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      followUpTone === "formal_email"
                        ? "bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                        : "text-[#64748B] hover:text-[#18181B]"
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5 text-[#18181B]" />
                    Formal Email
                  </button>
                </div>

                <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                  Using {selectedQuestionsCount} curated{" "}
                  {selectedQuestionsCount === 1 ? "question" : "questions"}
                </span>
              </div>

              <pre className="whitespace-pre-wrap break-words rounded-lg border border-[#E6E5E0] bg-[#FAF9F6] p-4 font-sans text-xs leading-relaxed text-[#18181B]">
                {followUpContent}
              </pre>
            </div>
          )}

          {activeTab === "print" && (
            <div className="overflow-hidden rounded-lg border border-[#E6E5E0]">
              <PrintableBrief brief={brief} />
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E5E0] bg-[#FAF9F6] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#E6E5E0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#18181B]"
          >
            Close
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === "markdown" && (
              <>
                <button
                  type="button"
                  onClick={() => handleCopy(markdownContent, "markdown")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E5E0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F6]"
                >
                  {copiedKey === "markdown" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#059669]" />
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
                  onClick={() => handleDownloadMarkdown(markdownContent)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#27272A]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .md File
                </button>
              </>
            )}

            {activeTab === "followup" && (
              <>
                <button
                  type="button"
                  onClick={() => handleDownloadMarkdown(markdownContent)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E5E0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F6]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .md
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(followUpContent, "followup")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#27272A]"
                >
                  {copiedKey === "followup" ? (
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
              </>
            )}

            {activeTab === "print" && (
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#27272A]"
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

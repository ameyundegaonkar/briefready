import { useState } from "react";
import {
  Check,
  ExternalLink,
  GitCompareArrows,
  Link2,
  Pencil,
  RotateCcw,
  Send,
} from "lucide-react";
import { CattoMark } from "./BrandLogo";
import type { VerifiedBrief } from "../types/brief";

export type BriefVersionView = "v1" | "v2" | "diff";

interface HeaderProps {
  rawText: string;
  verifiedBrief: VerifiedBrief | null;
  hasV2: boolean;
  activeBriefView: BriefVersionView;
  isAnalyzing: boolean;
  onChangeBriefView: (view: BriefVersionView) => void;
  onUpdateProjectTitle: (nextTitle: string) => void;
  onOpenReplyModal: () => void;
  onOpenSignOff: () => void;
  onCopySignOffLink: () => Promise<void> | void;
  onReset: () => void;
  onOpenExport: () => void;
}

export function Header({
  rawText,
  verifiedBrief,
  hasV2,
  activeBriefView,
  isAnalyzing,
  onChangeBriefView,
  onUpdateProjectTitle,
  onOpenReplyModal,
  onOpenSignOff,
  onCopySignOffLink,
  onReset,
  onOpenExport,
}: HeaderProps) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  const startEditingTitle = () => {
    if (!verifiedBrief) return;
    setDraftTitle(verifiedBrief.projectTitle);
    setIsEditingTitle(true);
  };

  const commitTitle = () => {
    const trimmed = draftTitle.trim();
    if (trimmed && verifiedBrief && trimmed !== verifiedBrief.projectTitle) {
      onUpdateProjectTitle(trimmed);
    }
    setIsEditingTitle(false);
  };

  const handleCopyLink = async () => {
    await onCopySignOffLink();
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E6E5E0] bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex min-h-[56px] max-w-[1520px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
        {/* Left: Minimal Mark + Editable Project Title */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex items-center gap-2">
            <CattoMark className="h-7 w-7 shrink-0" />
            <span className="text-sm font-semibold tracking-tight text-[#18181B]">
              BriefReady
            </span>
          </div>

          {verifiedBrief && (
            <>
              <span className="hidden h-4 w-px bg-[#E6E5E0] sm:inline-block" />
              <div className="hidden min-w-0 items-center sm:flex">
                {isEditingTitle ? (
                  <input
                    type="text"
                    autoFocus
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    onBlur={commitTitle}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitTitle();
                      } else if (e.key === "Escape") {
                        setIsEditingTitle(false);
                      }
                    }}
                    aria-label="Edit project title"
                    className="w-52 rounded-md border border-[#E6E5E0] bg-[#FAF9F6] px-2 py-1 text-xs font-medium text-[#18181B] focus:border-[#18181B] focus:bg-white focus:outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={startEditingTitle}
                    title="Click to edit project title"
                    className="group inline-flex max-w-[240px] items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6]"
                  >
                    <span className="truncate">
                      {verifiedBrief.projectTitle}
                    </span>
                    <Pencil className="h-3 w-3 shrink-0 text-[#64748B] opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* Center: Segmented Pill Switcher (Appears smoothly once analyzed) */}
        {verifiedBrief && (
          <div
            role="tablist"
            aria-label="Brief version switcher"
            className="hidden items-center rounded-full border border-[#E6E5E0] bg-[#FAF9F6] p-0.5 transition-opacity md:inline-flex"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeBriefView === "v1"}
              onClick={() => onChangeBriefView("v1")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                activeBriefView === "v1"
                  ? "bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                  : "text-[#64748B] hover:text-[#18181B]"
              }`}
            >
              Brief
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeBriefView === "v2"}
              disabled={!hasV2}
              title={
                hasV2
                  ? "View updated v2 brief"
                  : "Sync a client reply to unlock v2 Updated"
              }
              onClick={() => onChangeBriefView("v2")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                activeBriefView === "v2"
                  ? "bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                  : "text-[#64748B] hover:text-[#18181B]"
              }`}
            >
              v2 Updated
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeBriefView === "diff"}
              disabled={!hasV2}
              title={
                hasV2
                  ? "View v1 to v2 scope delta"
                  : "Sync a client reply to unlock v1 → v2 Diff"
              }
              onClick={() => onChangeBriefView("diff")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                activeBriefView === "diff"
                  ? "bg-[#18181B] text-white shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                  : "text-[#64748B] hover:text-[#18181B]"
              }`}
            >
              v1 → v2 Diff
            </button>
          </div>
        )}

        {/* Right: Clean, Compact Action Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {verifiedBrief && (
            <>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onOpenReplyModal}
                title="Paste a client's follow-up reply to compute a v1 → v2 scope diff"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E5E0] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:opacity-40"
              >
                <GitCompareArrows className="h-3.5 w-3.5 text-[#64748B]" />
                <span>Reply Re-Sync</span>
              </button>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onOpenSignOff}
                title="Open read-only #signoff= client approval page in a new tab"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E5E0] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:opacity-40"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#059669]" />
                <span>Open Sign-Off</span>
              </button>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => void handleCopyLink()}
                title="Copy compressed shareable #signoff= link to clipboard"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E5E0] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:opacity-40"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#059669]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5 text-[#64748B]" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </>
          )}

          {(rawText.length > 0 || verifiedBrief !== null) && (
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onReset}
              title="Clear workspace and local saved draft"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E5E0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#64748B] transition-colors hover:border-rose-200 hover:bg-[#FFF1F2] hover:text-[#E11D48] disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}

          <button
            type="button"
            disabled={!verifiedBrief || isAnalyzing}
            onClick={onOpenExport}
            title="Export verified brief (.md, WhatsApp/Email follow-up, or PDF)"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Export</span>
          </button>
        </div>
      </div>
    </header>
  );
}

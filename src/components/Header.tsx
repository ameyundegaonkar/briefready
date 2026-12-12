import { useState } from "react";
import {
  Check,
  Compass,
  ExternalLink,
  GitCompareArrows,
  Link2,
  RotateCcw,
  Send,
} from "lucide-react";
import { CattoMark } from "./BrandLogo";
import { PROJECT_TYPES, type ProjectType, type VerifiedBrief } from "../types/brief";

export type BriefVersionView = "v1" | "v2" | "diff";

interface HeaderProps {
  rawText: string;
  verifiedBrief: VerifiedBrief | null;
  hasV2: boolean;
  activeBriefView: BriefVersionView;
  isAnalyzing: boolean;
  onChangeBriefView: (view: BriefVersionView) => void;
  onChangeProjectType: (nextType: ProjectType) => void;
  onOpenReplyModal: () => void;
  onOpenSignOff: () => void;
  onCopySignOffLink: () => Promise<void> | void;
  onReset: () => void;
  onOpenExport: () => void;
  onOpenTour: () => void;
}

export function Header({
  rawText,
  verifiedBrief,
  hasV2,
  activeBriefView,
  isAnalyzing,
  onChangeBriefView,
  onChangeProjectType,
  onOpenReplyModal,
  onOpenSignOff,
  onCopySignOffLink,
  onReset,
  onOpenExport,
  onOpenTour,
}: HeaderProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyLink = async () => {
    await onCopySignOffLink();
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E6E5E0] bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex min-h-[56px] max-w-[1560px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
        {/* Left: Brand + Quick Tour Button */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex items-center gap-2">
            <CattoMark className="h-7 w-7 shrink-0" />
            <span className="text-sm font-semibold tracking-tight text-[#18181B]">
              BriefReady
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenTour}
            title="Open interactive 4-step walkthrough"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#18181B] transition-colors hover:border-[#18181B]/40 hover:bg-white"
          >
            <Compass className="h-3.5 w-3.5 text-[#059669]" />
            <span>Quick Tour</span>
          </button>
        </div>

        {/* Center: Capability Pills before analysis | Switcher + Profile after analysis */}
        {!verifiedBrief ? (
          <div className="hidden flex-wrap items-center gap-1.5 md:flex">
            <span className="rounded-full border border-[#E6E5E0] bg-[#FAF9F6] px-3 py-1 text-[11px] font-medium text-slate-600">
              Exact Offset Verification · v1→v2 Reply Sync · Shareable Sign-Off
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Brief version switcher"
              className="inline-flex rounded-full border border-[#CBD5E1] bg-[#FAF9F6] p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeBriefView === "v1"}
                onClick={() => onChangeBriefView("v1")}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeBriefView === "v1"
                    ? "bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                    : "text-slate-600 hover:text-[#18181B]"
                }`}
              >
                v1 Brief
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeBriefView === "v2"}
                disabled={!hasV2}
                title={
                  hasV2
                    ? "View updated v2 brief"
                    : "Paste a client reply to unlock v2 Updated"
                }
                onClick={() => onChangeBriefView("v2")}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  activeBriefView === "v2"
                    ? "bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                    : "text-slate-600 hover:text-[#18181B]"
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
                    ? "Inspect character-grounded v1 → v2 scope diff"
                    : "Paste a client reply to unlock v1 → v2 Diff"
                }
                onClick={() => onChangeBriefView("diff")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  activeBriefView === "diff"
                    ? "bg-[#18181B] text-white"
                    : "text-slate-600 hover:text-[#18181B]"
                }`}
              >
                v1 → v2 Diff
              </button>
            </div>

            <label
              title="Switch project-type checklist profile"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-[#FAF9F6] px-2.5 py-1 text-xs text-slate-600"
            >
              <span className="text-[11px] font-medium">Profile:</span>
              <select
                aria-label="Project-Type Profile"
                value={verifiedBrief.projectType ?? "General Software"}
                onChange={(e) =>
                  onChangeProjectType(e.target.value as ProjectType)
                }
                className="cursor-pointer bg-transparent text-xs font-semibold text-[#18181B] focus:outline-none"
              >
                {PROJECT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {/* Right: Actions */}
        <div
          data-tour="export-actions"
          className="flex flex-wrap items-center gap-1.5"
        >
          {verifiedBrief && (
            <>
              <button
                type="button"
                data-tour="reply-sync"
                disabled={isAnalyzing}
                onClick={onOpenReplyModal}
                title="Paste a client's follow-up reply to compute a v1 → v2 scope diff"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:opacity-45"
              >
                <GitCompareArrows className="h-3.5 w-3.5 text-slate-600" />
                <span>Paste Client Reply</span>
              </button>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onOpenSignOff}
                title="Open read-only #signoff= client approval view in a new tab"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:opacity-45"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#059669]" />
                <span>Open Sign-Off</span>
              </button>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => void handleCopyLink()}
                title="Copy compressed lz-string #signoff= link to clipboard"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:opacity-45"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#059669]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5 text-slate-600" />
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
              title="Reset workspace"
              className="inline-flex items-center gap-1 rounded-full border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-300 hover:bg-[#FFF1F2] hover:text-[#E11D48] disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}

          {verifiedBrief && (
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onOpenExport}
              title="Open Export modal with WhatsApp vs Formal Email tone switcher, Markdown, and PDF"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#27272A] disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Export</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

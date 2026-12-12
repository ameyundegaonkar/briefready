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
    <header className="sticky top-0 z-30 border-b border-[#DCE1E7] bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex min-h-[56px] max-w-[1560px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
        {/* Left: Brand + Quick Tour Button */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex items-center gap-2">
            <CattoMark className="h-7 w-7 shrink-0" />
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-[#0F172A]">
                BriefReady
              </span>
              <span className="hidden text-xs text-[#334155] xl:inline">
                Turn messy client messages into a clear project plan
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenTour}
            title="Take a quick guided tour"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] transition-colors hover:border-slate-400 hover:bg-white"
          >
            <Compass className="h-3.5 w-3.5 text-emerald-600" />
            <span>Quick Tour</span>
          </button>
        </div>

        {/* Center: Capability Pills before extraction | View Tabs + Project Type after extraction */}
        {!verifiedBrief ? (
          <div className="hidden flex-wrap items-center gap-1.5 lg:flex">
            <span className="rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-3 py-1 text-[11px] font-medium text-[#334155]">
              Backed by exact quotes · Reply updates · Client approval link
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Brief version switcher"
              className="inline-flex rounded-full border border-[#DCE1E7] bg-[#F4F6F9] p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeBriefView === "v1"}
                onClick={() => onChangeBriefView("v1")}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeBriefView === "v1"
                    ? "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
                    : "text-[#334155] hover:text-[#0F172A]"
                }`}
              >
                Original Brief
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeBriefView === "v2"}
                disabled={!hasV2}
                title={
                  hasV2
                    ? "View updated brief with client reply"
                    : "Add a client reply to view the updated brief"
                }
                onClick={() => onChangeBriefView("v2")}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  activeBriefView === "v2"
                    ? "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
                    : "text-[#334155] hover:text-[#0F172A]"
                }`}
              >
                Updated Brief
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeBriefView === "diff"}
                disabled={!hasV2}
                title={
                  hasV2
                    ? "See what changed after the client reply"
                    : "Add a client reply to see what changed"
                }
                onClick={() => onChangeBriefView("diff")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  activeBriefView === "diff"
                    ? "bg-[#0F172A] text-white"
                    : "text-[#334155] hover:text-[#0F172A]"
                }`}
              >
                What Changed
              </button>
            </div>

            <label
              title="Choose project type for tailored checklist questions"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2.5 py-1 text-xs text-[#334155]"
            >
              <span className="text-[11px] font-medium">Type:</span>
              <select
                aria-label="Project Type"
                value={verifiedBrief.projectType ?? "General Software"}
                onChange={(e) =>
                  onChangeProjectType(e.target.value as ProjectType)
                }
                className="cursor-pointer bg-transparent text-xs font-semibold text-[#0F172A] focus:outline-none"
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

        {/* Right: Header Actions */}
        <div
          data-tour="header-actions"
          className="flex flex-wrap items-center gap-1.5"
        >
          {verifiedBrief ? (
            <>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onOpenReplyModal}
                title="Paste a client's reply to update your brief"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F4F6F9] disabled:opacity-45"
              >
                <GitCompareArrows className="h-3.5 w-3.5 text-[#334155]" />
                <span>Add Client Reply</span>
              </button>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onOpenSignOff}
                title="Preview the read-only client approval page in a new tab"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F4F6F9] disabled:opacity-45"
              >
                <ExternalLink className="h-3.5 w-3.5 text-emerald-600" />
                <span>Preview Approval Page</span>
              </button>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => void handleCopyLink()}
                title="Copy shareable client approval link"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F4F6F9] disabled:opacity-45"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5 text-[#334155]" />
                    <span>Copy Approval Link</span>
                  </>
                )}
              </button>

              {rawText.length > 0 && (
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={onReset}
                  title="Clear workspace"
                  className="inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onOpenExport}
                title="Copy WhatsApp/Email questions or download project brief"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Copy Questions / Export</span>
              </button>
            </>
          ) : (
            <>
              {rawText.length > 0 && (
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={onReset}
                  title="Clear workspace"
                  className="inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}

              <button
                type="button"
                disabled
                title="Extract a project brief first to copy questions or share the approval page"
                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-3 py-1.5 text-xs font-semibold text-[#334155]/80"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Copy Questions / Export</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

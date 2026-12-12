import { useState } from "react";
import {
  Check,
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
}: HeaderProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyLink = async () => {
    await onCopySignOffLink();
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E6E5E0] bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-[1560px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Left: Logo + Title + Capability Tag */}
        <div className="flex min-w-0 items-center gap-2.5">
          <CattoMark className="h-8 w-8 shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-[#18181B]">
                BriefReady
              </span>
              <span className="rounded-full border border-[#D4D3CE] bg-[#FAF9F6] px-2 py-0.5 text-[10px] font-medium text-[#3F3F46]">
                Deterministic Quote &amp; Scope Engine
              </span>
            </div>
          </div>
        </div>

        {/* Center: Version Switcher + Project-Type Profile Selector */}
        {verifiedBrief && (
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Brief version switcher"
              className="inline-flex rounded-full border border-[#D4D3CE] bg-[#FAF9F6] p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeBriefView === "v1"}
                onClick={() => onChangeBriefView("v1")}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeBriefView === "v1"
                    ? "bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                    : "text-[#52525B] hover:text-[#18181B]"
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
                    : "Paste a client reply to unlock v2 Updated Brief"
                }
                onClick={() => onChangeBriefView("v2")}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  activeBriefView === "v2"
                    ? "bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                    : "text-[#52525B] hover:text-[#18181B]"
                }`}
              >
                v2 Updated Brief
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
                    : "text-[#52525B] hover:text-[#18181B]"
                }`}
              >
                v1 → v2 Diff
              </button>
            </div>

            <label
              title="Switch project-type checklist profile"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D3CE] bg-[#FAF9F6] px-2.5 py-1 text-xs text-[#52525B]"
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

        {/* Right: Prominent Labeled Workspace Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!verifiedBrief || isAnalyzing}
            onClick={onOpenReplyModal}
            title="Paste or upload a client's follow-up reply to compute a v1 → v2 scope diff"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D3CE] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <GitCompareArrows className="h-3.5 w-3.5 text-[#3F3F46]" />
            <span>Paste Client Reply (v1 → v2)</span>
          </button>

          <button
            type="button"
            disabled={!verifiedBrief || isAnalyzing}
            onClick={onOpenSignOff}
            title="Open read-only #signoff= client approval view in a new tab"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D3CE] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#059669]" />
            <span>Open Sign-Off</span>
          </button>

          <button
            type="button"
            disabled={!verifiedBrief || isAnalyzing}
            onClick={() => void handleCopyLink()}
            title="Copy shareable lz-string #signoff= URL to clipboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D3CE] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#059669]" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5 text-[#3F3F46]" />
                <span>Copy Sign-Off Link</span>
              </>
            )}
          </button>

          {(rawText.length > 0 || verifiedBrief !== null) && (
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onReset}
              title="Reset workspace"
              className="inline-flex items-center gap-1 rounded-full border border-[#E6E5E0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#52525B] transition-colors hover:border-rose-200 hover:bg-[#FFF1F2] hover:text-[#E11D48] disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}

          <button
            type="button"
            disabled={!verifiedBrief || isAnalyzing}
            onClick={onOpenExport}
            title="Open Export modal with WhatsApp / Formal Email tone switcher, Markdown, and PDF"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Export</span>
          </button>
        </div>
      </div>
    </header>
  );
}

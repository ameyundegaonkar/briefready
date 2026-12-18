import { useEffect, useRef, useState } from "react";
import {
  Check,
  ExternalLink,
  Gauge,
  GitCompareArrows,
  Link2,
  Pencil,
  Send,
} from "lucide-react";
import { simulateBriefFeasibility } from "../lib/feasibilitySimulator";
import {
  PROJECT_TYPES,
  type ProjectType,
  type VerifiedBrief,
} from "../types/brief";

export type BriefVersionView = "v1" | "v2" | "diff" | "simulator";

interface OutputToolbarProps {
  brief: VerifiedBrief;
  hasV2: boolean;
  activeBriefView: BriefVersionView;
  isAnalyzing: boolean;
  onChangeTitle: (nextTitle: string) => void;
  onChangeProjectType: (nextType: ProjectType) => void;
  onChangeBriefView: (view: BriefVersionView) => void;
  onOpenReplyModal: () => void;
  onOpenSignOff: () => void;
  onCopySignOffLink: () => Promise<void> | void;
  onOpenExport: () => void;
}

export function OutputToolbar({
  brief,
  hasV2,
  activeBriefView,
  isAnalyzing,
  onChangeTitle,
  onChangeProjectType,
  onChangeBriefView,
  onOpenReplyModal,
  onOpenSignOff,
  onCopySignOffLink,
  onOpenExport,
}: OutputToolbarProps) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(brief.projectTitle);
  const [copiedLink, setCopiedLink] = useState(false);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraftTitle(brief.projectTitle);
    setIsEditingTitle(false);
  }, [brief.projectTitle]);

  useEffect(() => {
    if (isEditingTitle) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [isEditingTitle]);

  const commitTitle = () => {
    const trimmed = draftTitle.trim();
    if (trimmed && trimmed !== brief.projectTitle) {
      onChangeTitle(trimmed);
    } else {
      setDraftTitle(brief.projectTitle);
    }
    setIsEditingTitle(false);
  };

  const handleCopyLink = async () => {
    await onCopySignOffLink();
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const simStatus = simulateBriefFeasibility(brief).status;
  const simDotClass =
    simStatus === "On Track"
      ? "bg-emerald-500"
      : simStatus === "Tight / At Risk"
        ? "bg-amber-500"
        : "bg-rose-500";

  return (
    <section
      data-tour="header-actions"
      aria-label="Project brief controls"
      className="rounded-xl border border-[#DCE1E7] bg-white px-4 py-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
    >
      {/* Row 1: Editable Project Title + Project Type + Segmented View Switcher */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
            {isEditingTitle ? (
              <input
                ref={titleInputRef}
                type="text"
                aria-label="Edit project title"
                value={draftTitle}
                maxLength={100}
                onChange={(e) => setDraftTitle(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitTitle();
                  } else if (e.key === "Escape") {
                    setDraftTitle(brief.projectTitle);
                    setIsEditingTitle(false);
                  }
                }}
                className="min-w-[200px] max-w-full flex-1 rounded-lg border border-slate-400 bg-white px-2.5 py-1 text-base font-semibold tracking-tight text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-slate-200"
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingTitle(true)}
                title="Click to rename project"
                className="group -ml-1.5 inline-flex max-w-full items-center gap-1.5 rounded-lg border border-transparent px-1.5 py-0.5 text-left transition-all duration-150 hover:border-[#DCE1E7] hover:bg-[#F4F6F9]"
              >
                <h1 className="truncate text-base font-semibold tracking-tight text-[#0F172A]">
                  {brief.projectTitle}
                </h1>
                <Pencil className="h-3.5 w-3.5 shrink-0 text-[#64748B] opacity-65 transition-opacity group-hover:opacity-100" />
              </button>
            )}

            <label
              title="Choose project type for tailored checklist questions"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2.5 py-1 text-xs text-[#334155] transition-colors hover:border-slate-300"
            >
              <span className="text-[11px] font-medium">Type:</span>
              <select
                aria-label="Project Type"
                value={brief.projectType ?? "General Software"}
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
        </div>

        <div
          role="tablist"
          aria-label="Brief version switcher"
          className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-[#DCE1E7] bg-[#F4F6F9] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeBriefView === "v1"}
            onClick={() => onChangeBriefView("v1")}
            className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-all duration-150 ${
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
            className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${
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
            className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${
              activeBriefView === "diff"
                ? "bg-[#0F172A] text-white shadow-[0_1px_2px_rgba(15,23,42,0.12)]"
                : "text-[#334155] hover:text-[#0F172A]"
            }`}
          >
            What Changed
          </button>
          <button
            type="button"
            role="tab"
            data-tour="simulator-tab"
            aria-selected={activeBriefView === "simulator"}
            title="Simulate Phase 1 (MVP) vs. Phase 2 scope and timeline feasibility"
            onClick={() => onChangeBriefView("simulator")}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-all duration-150 ${
              activeBriefView === "simulator"
                ? "bg-[#0F172A] text-white shadow-[0_1px_2px_rgba(15,23,42,0.12)]"
                : "text-[#334155] hover:text-[#0F172A]"
            }`}
          >
            <Gauge className="h-3.5 w-3.5 shrink-0" />
            <span>Feasibility &amp; MVP Simulator</span>
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${simDotClass}`}
            />
          </button>
        </div>
      </div>

      {/* Row 2: Output Actions */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#ECEEF2] pt-3">
        <div className="flex flex-wrap items-center gap-2">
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
        </div>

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
      </div>
    </section>
  );
}

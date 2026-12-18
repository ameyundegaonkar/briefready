import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Gauge,
  GitCompareArrows,
  Github,
  Link2,
  Lock,
  Pencil,
  RefreshCw,
  Send,
  Shield,
} from "lucide-react";
import { simulateBriefFeasibility } from "../lib/feasibilitySimulator";
import {
  PROJECT_TYPES,
  type ProjectType,
  type SignOffSyncState,
  type VerifiedBrief,
} from "../types/brief";

export type BriefVersionView = "v1" | "v2" | "diff" | "simulator";

interface OutputToolbarProps {
  brief: VerifiedBrief;
  hasV2: boolean;
  activeBriefView: BriefVersionView;
  isAnalyzing: boolean;
  signOffState?: SignOffSyncState | null;
  isRefreshingSignOff?: boolean;
  onRefreshSignOff?: () => void;
  isExecutionReady?: boolean;
  isSignOffLinkStale?: boolean;
  onQuickDownloadCsv?: () => void;
  onOpenExecutionExport?: () => void;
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
  signOffState = null,
  isRefreshingSignOff = false,
  onRefreshSignOff,
  isExecutionReady = false,
  isSignOffLinkStale = false,
  onQuickDownloadCsv,
  onOpenExecutionExport,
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

  const unresolvedConflictsCount = (brief.conflicts ?? []).filter(
    (c) => (c.resolutionStatus ?? "unresolved") === "unresolved"
  ).length;
  const nextStepStage:
    | "resolve-conflicts"
    | "approval-or-simulator"
    | "export-execution" =
    unresolvedConflictsCount > 0
      ? "resolve-conflicts"
      : signOffState?.approved
        ? "export-execution"
        : "approval-or-simulator";

  const handleResolveConflictsJump = () => {
    if (activeBriefView === "simulator" || activeBriefView === "diff") {
      onChangeBriefView(hasV2 ? "v2" : "v1");
    }
    window.setTimeout(() => {
      document
        .querySelector('[data-tour="conflicts-panel"]')
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  };

  return (
    <section
      data-tour="header-actions"
      aria-label="Project brief controls"
      className="rounded-xl border border-[#DCE1E7] bg-white px-3.5 py-2.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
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
                : nextStepStage === "approval-or-simulator"
                  ? "bg-indigo-50/90 text-indigo-800 ring-1 ring-indigo-300/80 hover:bg-indigo-100/70"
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

      {/* Row 2: Client Sign-Off & Execution Actions */}
      <div className="mt-2.5 border-t border-[#ECEEF2] pt-2">
        <p className="mb-2 text-[11px] text-[#64748B]">
          <strong className="font-semibold text-[#334155]">
            Client Sign-Off &amp; Execution:
          </strong>{" "}
          Share an approval link, sync sign-off status, and export tasks.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onOpenReplyModal}
              title="Paste a client's reply to update your brief"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F4F6F9] disabled:opacity-45"
            >
              <GitCompareArrows className="h-3.5 w-3.5 text-[#334155]" />
              <span>Add Client Reply</span>
            </button>

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onOpenSignOff}
              title="Preview the read-only client approval page in a new tab"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F4F6F9] disabled:opacity-45"
            >
              <ExternalLink className="h-3.5 w-3.5 text-emerald-600" />
              <span>Preview Approval Page</span>
            </button>

            {/* Grouped Copy Approval Link + Live Client Sign-Off Sync Badge */}
            <div
              data-tour="signoff-sync-group"
              className="inline-flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => void handleCopyLink()}
                title="Copy shareable client approval link"
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all disabled:opacity-45 ${
                  nextStepStage === "approval-or-simulator"
                    ? "border-indigo-300 bg-indigo-50/75 text-indigo-900 ring-2 ring-indigo-500/15 hover:bg-indigo-100/70"
                    : "border-[#DCE1E7] bg-white text-[#0F172A] hover:bg-[#F4F6F9]"
                }`}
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

              {/* Merged Compact Client Sign-Off Status + Refresh */}
              <div
                data-tour="signoff-status"
                className="inline-flex items-center gap-1"
              >
                {signOffState?.approved ? (
                  <span
                    title={
                      signOffState.approvedAt
                        ? `Approved on ${new Date(signOffState.approvedAt).toLocaleString()}`
                        : "Approved by client"
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"
                  >
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                    <span>Approved by {signOffState.approvedBy}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2.5 py-1 text-[11px] font-medium text-[#334155]">
                    <Lock className="h-3 w-3 text-[#64748B]" />
                    <span>Client Sign-Off: Pending</span>
                  </span>
                )}
                {onRefreshSignOff && (
                  <button
                    type="button"
                    disabled={isRefreshingSignOff}
                    onClick={onRefreshSignOff}
                    title="Refresh live client sign-off status from /api/signoff"
                    aria-label="Refresh Status"
                    className="inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-white px-2 py-1 text-[11px] font-medium text-[#334155] transition-colors hover:bg-[#F4F6F9] hover:text-[#0F172A] disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${
                        isRefreshingSignOff ? "animate-spin" : ""
                      }`}
                    />
                    <span className="hidden sm:inline">Refresh Status</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Compact Execution Handoff Controls */}
            <div
              data-tour="execution-export"
              className="inline-flex flex-wrap items-center gap-1.5"
            >
              {isExecutionReady ? (
                <>
                  {onQuickDownloadCsv && (
                    <button
                      type="button"
                      onClick={onQuickDownloadCsv}
                      title="Download RFC-4180 CSV for Linear or Jira import"
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                        nextStepStage === "export-execution"
                          ? "border-emerald-300 bg-emerald-50/90 text-emerald-900 ring-2 ring-emerald-500/20 hover:bg-emerald-100/80"
                          : "border-[#DCE1E7] bg-white text-[#0F172A] hover:bg-[#F4F6F9]"
                      }`}
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Linear / Jira CSV</span>
                    </button>
                  )}
                  {onOpenExecutionExport && (
                    <button
                      type="button"
                      onClick={onOpenExecutionExport}
                      title="Export deliverables to GitHub Issues"
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                        nextStepStage === "export-execution"
                          ? "border-emerald-300 bg-emerald-50/90 text-emerald-900 ring-2 ring-emerald-500/20 hover:bg-emerald-100/80"
                          : "border-[#DCE1E7] bg-white text-[#0F172A] hover:bg-[#F4F6F9]"
                      }`}
                    >
                      <Github className="h-3.5 w-3.5 text-[#0F172A]" />
                      <span>GitHub Issues</span>
                    </button>
                  )}
                  <a
                    href="#scope-creep-shield"
                    title="Jump to Mid-Sprint Scope-Creep Shield"
                    className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition-colors hover:bg-indigo-100/70"
                  >
                    <Shield className="h-3 w-3" />
                    <span>Scope Shield</span>
                  </a>
                </>
              ) : (
                <span
                  title="Unlocks once scope is confirmed or client approves — exports Linear/Jira CSV & GitHub Issues"
                  className="rounded-full border border-dashed border-[#DCE1E7] bg-[#F8FAFC] px-2.5 py-1 text-[11px] text-[#64748B]"
                >
                  Unlocks on confirm · CSV &amp; GitHub export
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onOpenExport}
              title="Copy WhatsApp/Email questions or download project brief"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Copy Questions / Export</span>
            </button>
          </div>
        </div>
      </div>

      {/* Subtle Progressive Next-Step Guidance Strip */}
      <div
        className={`mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-[11px] transition-colors duration-200 ${
          nextStepStage === "resolve-conflicts"
            ? "border-rose-200/80 bg-rose-50/50 text-rose-900"
            : nextStepStage === "export-execution"
              ? "border-emerald-200/80 bg-emerald-50/50 text-emerald-900"
              : "border-[#ECEEF2] bg-[#F8FAFC] text-[#334155]"
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              nextStepStage === "resolve-conflicts"
                ? "bg-rose-100 text-rose-800"
                : nextStepStage === "export-execution"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-indigo-100/80 text-indigo-800"
            }`}
          >
            Next Step
          </span>
          <span>
            {nextStepStage === "resolve-conflicts" ? (
              <>
                <strong className="font-semibold">Resolve Conflicts</strong> —{" "}
                {unresolvedConflictsCount} cross-document{" "}
                {unresolvedConflictsCount === 1
                  ? "contradiction needs"
                  : "contradictions need"}{" "}
                a governing choice below.
              </>
            ) : nextStepStage === "export-execution" ? (
              <>
                <strong className="font-semibold">Export to Execution</strong> —
                client approved scope! Export ready-to-run tickets to Linear/Jira
                CSV or GitHub Issues.
              </>
            ) : (
              <>
                Check feasibility in{" "}
                <strong className="font-semibold">
                  Feasibility &amp; MVP Simulator
                </strong>{" "}
                or click{" "}
                <strong className="font-semibold">Copy Approval Link</strong> for
                client sign-off.
              </>
            )}
          </span>
        </div>

        {nextStepStage === "resolve-conflicts" && (
          <button
            type="button"
            onClick={handleResolveConflictsJump}
            className="inline-flex items-center gap-1 font-semibold text-rose-800 hover:underline"
          >
            <span>Resolve Conflicts</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        )}
        {nextStepStage === "approval-or-simulator" &&
          activeBriefView !== "simulator" && (
            <button
              type="button"
              onClick={() => onChangeBriefView("simulator")}
              className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline"
            >
              <span>Open Feasibility Simulator</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          )}
      </div>

      {isSignOffLinkStale && (
        <div
          role="status"
          className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-1.5 text-[11px] text-amber-900"
        >
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>
              Scope changed since link was generated — copy a fresh approval
              link.
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-950"
          >
            Copy fresh link
          </button>
        </div>
      )}
    </section>
  );
}

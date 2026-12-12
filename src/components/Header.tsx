import {
  ExternalLink,
  GitCompareArrows,
  HelpCircle,
  RotateCcw,
  Send,
} from "lucide-react";
import { CattoMark } from "./BrandLogo";
import {
  CORE_SLOT_LABELS,
  CORE_SLOTS,
  type CoreSlot,
  type VerifiedBrief,
} from "../types/brief";

export type BriefVersionView = "v1" | "v2" | "diff";

interface HeaderProps {
  rawText: string;
  verifiedBrief: VerifiedBrief | null;
  hasV2: boolean;
  activeBriefView: BriefVersionView;
  isAnalyzing: boolean;
  onChangeBriefView: (view: BriefVersionView) => void;
  onOpenReplyModal: () => void;
  onOpenSignOff: () => void;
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
  onOpenReplyModal,
  onOpenSignOff,
  onReset,
  onOpenExport,
  onOpenTour,
}: HeaderProps) {
  const unresolvedSlotSet = new Set<CoreSlot>(
    verifiedBrief
      ? verifiedBrief.missingSlots
          .filter((m) => !m.isResolved)
          .map((m) => m.slot)
      : CORE_SLOTS
  );

  const verifiedPillarsCount = CORE_SLOTS.length - unresolvedSlotSet.size;
  const unclearCount = verifiedBrief
    ? verifiedBrief.requirements.filter((r) => r.status === "unclear").length
    : 0;

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white print:hidden">
      <div className="mx-auto flex min-h-[56px] max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
        {/* Left: Mark + BriefReady + Active Project Title & Type Badge */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex items-center gap-2">
            <CattoMark className="h-7 w-7 shrink-0" />
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold tracking-tight text-slate-900">
                BriefReady
              </span>
              <span className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-slate-500 sm:inline-block">
                by Catto
              </span>
            </div>
          </div>

          {verifiedBrief ? (
            <>
              <span className="hidden h-4 w-px bg-slate-200 sm:inline-block" />
              <div className="hidden min-w-0 items-center gap-2 sm:flex">
                <span className="max-w-[180px] truncate text-xs font-medium text-slate-800 xl:max-w-[240px]">
                  {verifiedBrief.projectTitle}
                </span>
                <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                  {verifiedBrief.projectType ?? "General Software"}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                    verifiedPillarsCount === CORE_SLOTS.length &&
                    unclearCount === 0
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                      : "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200"
                  }`}
                  title={`${verifiedPillarsCount}/${CORE_SLOTS.length} core pillars verified`}
                >
                  {verifiedPillarsCount}/{CORE_SLOTS.length}
                </span>
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-1.5 md:flex">
              <span className="h-4 w-px bg-slate-200" />
              <div
                className="flex items-center gap-1"
                aria-label="Core pillars progress"
              >
                {CORE_SLOTS.map((slot) => (
                  <span
                    key={slot}
                    title={CORE_SLOT_LABELS[slot]}
                    className="h-1.5 w-4 rounded-full bg-slate-200"
                  />
                ))}
              </div>
              <span className="font-mono text-[11px] tabular-nums text-slate-500">
                0/{CORE_SLOTS.length}
              </span>
            </div>
          )}
        </div>

        {/* Center: Segmented View Switcher (v1 Brief | v2 Updated | v1 -> v2 Diff) */}
        {hasV2 && (
          <div
            role="tablist"
            aria-label="Brief version switcher"
            className="inline-flex rounded-md border border-[#E2E8F0] bg-slate-50 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeBriefView === "v1"}
              onClick={() => onChangeBriefView("v1")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                activeBriefView === "v1"
                  ? "bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              v1 Brief
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeBriefView === "v2"}
              onClick={() => onChangeBriefView("v2")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                activeBriefView === "v2"
                  ? "bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              v2 Updated
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeBriefView === "diff"}
              onClick={() => onChangeBriefView("diff")}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                activeBriefView === "diff"
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <GitCompareArrows className="h-3 w-3" />
              v1 → v2 Diff
            </button>
          </div>
        )}

        {/* Right: Primary Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          {verifiedBrief && (
            <>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onOpenReplyModal}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
              >
                <GitCompareArrows className="h-3.5 w-3.5 text-blue-600" />
                <span className="hidden sm:inline">Reply Re-Sync</span>
                <span className="sm:hidden">Reply</span>
              </button>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onOpenSignOff}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
              >
                <ExternalLink className="h-3.5 w-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Open Sign-Off</span>
                <span className="sm:hidden">Sign-Off</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onOpenTour}
            title="Quick product tour"
            className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <HelpCircle className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden xl:inline">Tour</span>
          </button>

          <button
            type="button"
            disabled={isAnalyzing || (!rawText && !verifiedBrief)}
            onClick={onReset}
            title="Reset workspace"
            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:border-rose-100 disabled:bg-rose-50/40 disabled:text-rose-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Reset</span>
          </button>

          <button
            type="button"
            data-tour="export-cta"
            disabled={!verifiedBrief || isAnalyzing}
            onClick={onOpenExport}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            <Send className="h-3.5 w-3.5" />
            Export
          </button>
        </div>
      </div>
    </header>
  );
}

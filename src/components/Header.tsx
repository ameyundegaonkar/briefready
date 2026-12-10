import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  CORE_SLOT_LABELS,
  CORE_SLOTS,
  type CoreSlot,
  type VerifiedBrief,
} from "../types/brief";
import { SAMPLE_PRESETS, type SamplePreset } from "../lib/presets";

interface HeaderProps {
  rawText: string;
  verifiedBrief: VerifiedBrief | null;
  isAnalyzing: boolean;
  onSelectPreset: (preset: SamplePreset) => void;
  onReset: () => void;
  onOpenExport: () => void;
}

export function Header({
  rawText,
  verifiedBrief,
  isAnalyzing,
  onSelectPreset,
  onReset,
  onOpenExport,
}: HeaderProps) {
  const unresolvedSlotSet = new Set<CoreSlot>(
    verifiedBrief
      ? verifiedBrief.missingSlots.filter((m) => !m.isResolved).map((m) => m.slot)
      : CORE_SLOTS
  );

  const verifiedPillarsCount = CORE_SLOTS.length - unresolvedSlotSet.size;
  const unclearCount = verifiedBrief
    ? verifiedBrief.requirements.filter((r) => r.status === "unclear").length
    : 0;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-4 py-3 sm:px-6 xl:flex-row xl:items-center xl:justify-between">
        {/* Left: Brand Identity */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400 shadow-sm ring-1 ring-slate-800">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                  BriefReady
                </h1>
                <span className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 sm:inline-block">
                  v1.0
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Quote-Grounded Scope Verification
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!verifiedBrief || isAnalyzing}
            onClick={onOpenExport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 xl:hidden"
          >
            <Send className="h-3.5 w-3.5" />
            Export &amp; Follow-Up
          </button>
        </div>

        {/* Center: 7-Segment Scope Readiness Bar + Ambiguity Badge */}
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-800">
                {verifiedPillarsCount}/{CORE_SLOTS.length} Core Pillars Verified
              </span>
              {verifiedBrief && (
                <span className="font-mono text-[10px] font-medium text-slate-500">
                  {Math.round((verifiedPillarsCount / CORE_SLOTS.length) * 100)}%
                </span>
              )}
            </div>
            <div
              className="flex items-center gap-1"
              role="progressbar"
              aria-valuenow={verifiedPillarsCount}
              aria-valuemin={0}
              aria-valuemax={CORE_SLOTS.length}
              aria-label="Core project pillars verified"
            >
              {CORE_SLOTS.map((slot) => {
                const isVerified = verifiedBrief !== null && !unresolvedSlotSet.has(slot);
                return (
                  <span
                    key={slot}
                    title={`${CORE_SLOT_LABELS[slot]}: ${
                      isVerified ? "Verified" : "To be confirmed"
                    }`}
                    className={`h-2 w-6 rounded-full transition-all duration-300 sm:w-7 ${
                      isVerified
                        ? "bg-emerald-500 shadow-[0_0_0_1px_rgba(16,185,129,0.2)]"
                        : "bg-slate-200"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="h-6 w-px bg-slate-200" />

          {!verifiedBrief ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600">
              Ready to analyze
            </span>
          ) : unclearCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              {unclearCount} {unclearCount === 1 ? "Ambiguity" : "Ambiguities"}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              0 Ambiguities
            </span>
          )}
        </div>

        {/* Right: Sample Presets + Reset + Export CTA */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            Samples:
          </span>

          {SAMPLE_PRESETS.map((preset) => {
            const isActive = rawText === preset.rawText;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isAnalyzing}
                onClick={() => onSelectPreset(preset)}
                title={preset.description}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                  isActive
                    ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                {preset.label}
              </button>
            );
          })}

          <button
            type="button"
            disabled={isAnalyzing || (!rawText && !verifiedBrief)}
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <button
            type="button"
            disabled={!verifiedBrief || isAnalyzing}
            onClick={onOpenExport}
            className="hidden items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 xl:inline-flex"
          >
            <Send className="h-3.5 w-3.5" />
            Export &amp; Follow-Up
          </button>
        </div>
      </div>
    </header>
  );
}

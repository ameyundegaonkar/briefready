import { RotateCcw, ShieldCheck, Sparkles } from "lucide-react";
import { CORE_SLOTS, type VerifiedBrief } from "../types/brief";
import { SAMPLE_PRESETS, type SamplePreset } from "../lib/presets";

interface HeaderProps {
  rawText: string;
  verifiedBrief: VerifiedBrief | null;
  isAnalyzing: boolean;
  onSelectPreset: (preset: SamplePreset) => void;
  onReset: () => void;
}

export function Header({
  rawText,
  verifiedBrief,
  isAnalyzing,
  onSelectPreset,
  onReset,
}: HeaderProps) {
  const unresolvedMissingCount = verifiedBrief
    ? verifiedBrief.missingSlots.filter((m) => !m.isResolved).length
    : CORE_SLOTS.length;
  const verifiedPillarsCount = Math.max(
    0,
    CORE_SLOTS.length - unresolvedMissingCount
  );
  const unclearCount = verifiedBrief
    ? verifiedBrief.requirements.filter((r) => r.status === "unclear").length
    : 0;

  const isFullyReady =
    verifiedBrief !== null &&
    verifiedPillarsCount === CORE_SLOTS.length &&
    unclearCount === 0;

  const meterLabel = verifiedBrief
    ? `${verifiedPillarsCount}/${CORE_SLOTS.length} Core Pillars Verified · ${unclearCount} ${
        unclearCount === 1 ? "Ambiguity" : "Ambiguities"
      } Flagged`
    : `0/${CORE_SLOTS.length} Core Pillars Verified · Ready to analyze`;

  const meterClasses = !verifiedBrief
    ? "border-slate-200 bg-slate-100 text-slate-700"
    : isFullyReady
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : "border-amber-200 bg-amber-50 text-amber-800";

  const dotClasses = !verifiedBrief
    ? "bg-slate-400"
    : isFullyReady
      ? "bg-emerald-500"
      : "bg-amber-500";

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-emerald-400 shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                BriefReady
              </h1>
              <p className="text-xs text-slate-500">
                Quote-Grounded Project Scope Extractor
              </p>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${meterClasses}`}
          >
            <span className={`h-2 w-2 rounded-full ${dotClasses}`} />
            <span>{meterLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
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
                    ? "border-slate-900 bg-slate-900 text-white"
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
            Reset / New Brief
          </button>
        </div>
      </div>
    </header>
  );
}

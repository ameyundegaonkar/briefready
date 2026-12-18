import {
  ArrowRight,
  Compass,
  FileCheck2,
  GitCompareArrows,
  Layers,
  Link2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

interface EmptyStateBlueprintProps {
  hasInputText: boolean;
  isAnalyzing: boolean;
  onPrimaryAction: () => void;
  onTryRound3Demo: () => void;
  onOpenTour: () => void;
}

const CAPABILITIES = [
  {
    icon: FileCheck2,
    title: "Exact Quote Proof",
    description:
      "Every confirmed detail links directly back to the client's exact words so nothing is guessed or invented.",
    accentClass: "text-emerald-700",
    badgeBg: "bg-emerald-50 border-emerald-200",
  },
  {
    icon: Layers,
    title: "Tailored Project Checklists",
    description:
      "Spots whether you are building a Website, Web App, Mobile App, or Automation Tool and checks for common blind spots.",
    accentClass: "text-[#0F172A]",
    badgeBg: "bg-[#F4F6F9] border-[#DCE1E7]",
  },
  {
    icon: GitCompareArrows,
    title: "Easy Client Reply Updates",
    description:
      "Paste a client's follow-up email or chat to automatically see what got answered, what changed, and what is still open.",
    accentClass: "text-amber-700",
    badgeBg: "bg-amber-50 border-amber-200",
  },
  {
    icon: Link2,
    title: "1-Click Client Approval Page",
    description:
      "Turn missing details into a ready-to-send WhatsApp or Email message, or share a clean approval link with your client.",
    accentClass: "text-emerald-700",
    badgeBg: "bg-emerald-50 border-emerald-200",
  },
] as const;

const PIPELINE_STAGES = [
  { step: "1", label: "Paste or Upload Message" },
  { step: "2", label: "Extract Key Details" },
  { step: "3", label: "Match Exact Quotes" },
  { step: "4", label: "Share for Client Approval" },
] as const;

export function EmptyStateBlueprint({
  hasInputText,
  isAnalyzing,
  onPrimaryAction,
  onTryRound3Demo,
  onOpenTour,
}: EmptyStateBlueprintProps) {
  return (
    <div className="flex flex-col justify-between gap-4 lg:min-h-[620px]">
      <section className="flex flex-1 flex-col justify-between rounded-xl border border-[#DCE1E7] bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Quote-Backed Project Planning
          </span>

          <h2 className="mt-3.5 text-xl font-semibold tracking-tight text-[#0F172A] sm:text-2xl">
            Turn messy client messages into a clear project plan
          </h2>

          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#334155] sm:text-[13px]">
            Pick a sample message on the left—or paste your own email, chat
            thread, or PDF—to check what is confirmed and what still needs
            answers before you start work.
          </p>

          {/* Primary Action Row */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onPrimaryAction}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>
                {hasInputText
                  ? "Extract Project Brief"
                  : "Load Sample #1 (B2B SaaS MVP)"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              data-tour="round3-demo"
              disabled={isAnalyzing}
              onClick={onTryRound3Demo}
              title="Loads 3 conflicting client sources, extracts scope, and shows the Cross-Document Conflict Resolver immediately"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(79,70,229,0.22)] transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Try Full Round 3 Demo →</span>
            </button>

            <button
              type="button"
              onClick={onOpenTour}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-4 py-2.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-slate-400 hover:bg-white"
            >
              <Compass className="h-3.5 w-3.5 text-emerald-600" />
              <span>Start Quick Tour</span>
            </button>
          </div>
        </div>

        {/* 2x2 Plain-English Welcome Cards */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.title}
                className="rounded-xl border border-[#DCE1E7] bg-[#F4F6F9]/75 p-4 transition-colors hover:bg-white"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${cap.badgeBg}`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${cap.accentClass}`} />
                  </span>
                  <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
                    {cap.title}
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#334155]">
                  {cap.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4-Step Flow Bar */}
      <section
        aria-label="How BriefReady works in 4 simple steps"
        className="rounded-xl border border-[#DCE1E7] bg-white px-4 py-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          {PIPELINE_STAGES.map((stage, idx) => (
            <div key={stage.step} className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-3 py-1">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#0F172A] font-mono text-[10px] font-semibold tabular-nums text-white">
                  {stage.step}
                </span>
                <span className="text-[11px] font-semibold text-[#0F172A]">
                  {stage.label}
                </span>
              </div>
              {idx < PIPELINE_STAGES.length - 1 && (
                <ArrowRight className="hidden h-3.5 w-3.5 shrink-0 text-[#334155] xl:block" />
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

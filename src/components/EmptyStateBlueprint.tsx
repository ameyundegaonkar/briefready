import {
  ArrowRight,
  Compass,
  FileSearch,
  GitCompareArrows,
  Layers,
  Link2,
  ShieldCheck,
} from "lucide-react";

interface EmptyStateBlueprintProps {
  hasInputText: boolean;
  isAnalyzing: boolean;
  onAnalyzeNow: () => void;
  onOpenTour: () => void;
}

const CAPABILITIES = [
  {
    icon: FileSearch,
    title: "Exact Character-Offset Grounding",
    description:
      'Checks every extracted scope claim verbatim against source offsets (chars X–Y) and downgrades vague words ("fast", "responsive").',
    accentClass: "text-[#059669]",
    badgeBg: "bg-[#ECFDF5] border-emerald-200",
  },
  {
    icon: Layers,
    title: "Project-Type Scope Profiles",
    description:
      "Auto-classifies Web App, Website, Mobile App, or Automation Tool and injects domain-specific blind-spot checks.",
    accentClass: "text-[#18181B]",
    badgeBg: "bg-[#FAF9F6] border-[#CBD5E1]",
  },
  {
    icon: GitCompareArrows,
    title: "v1 → v2 Client Reply Re-Sync",
    description:
      "Paste a client's follow-up email or chat to compute a side-by-side diff of newly verified answers, budget/date changes, and open items.",
    accentClass: "text-[#D97706]",
    badgeBg: "bg-[#FFFBEB] border-amber-200",
  },
  {
    icon: Link2,
    title: "Zero-Backend #signoff= Links & Tone Switcher",
    description:
      "Customize clarifying questions, format for WhatsApp or Formal Email, and open a live read-only client sign-off page in one click.",
    accentClass: "text-[#059669]",
    badgeBg: "bg-[#ECFDF5] border-emerald-200",
  },
] as const;

const PIPELINE_STAGES = [
  { step: "1", label: "Ingest .txt/.eml/.pdf" },
  { step: "2", label: "Schema Extract" },
  { step: "3", label: "Offset & Injection Guard" },
  { step: "4", label: "Client Sign-Off" },
] as const;

export function EmptyStateBlueprint({
  hasInputText,
  isAnalyzing,
  onAnalyzeNow,
  onOpenTour,
}: EmptyStateBlueprintProps) {
  return (
    <div className="flex flex-col justify-between gap-4 lg:min-h-[620px]">
      {/* Hero Header + Primary Action Row + 2x2 Core Capabilities Grid */}
      <section className="flex flex-1 flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-[#ECFDF5] px-3 py-1 text-[11px] font-semibold text-[#059669]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Deterministic Scope &amp; Quote Engine
          </span>

          <h2 className="mt-3.5 text-xl font-semibold tracking-tight text-[#18181B] sm:text-2xl">
            Turn messy client threads into verified scope specs
          </h2>

          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-[13px]">
            Choose a sample scenario on the left—or paste your own email,
            WhatsApp export, or PDF—then verify every claim against exact
            character offsets before kickoff.
          </p>

          {/* Primary Action Row */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onAnalyzeNow}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#18181B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>
                {hasInputText
                  ? "Analyze & Verify Current Text"
                  : "Load & Analyze Sample #1 (B2B SaaS MVP)"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onOpenTour}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#CBD5E1] bg-[#FAF9F6] px-4 py-2.5 text-xs font-semibold text-[#18181B] transition-colors hover:border-[#18181B]/50 hover:bg-white"
            >
              <Compass className="h-3.5 w-3.5 text-[#059669]" />
              <span>Take 30s Quick Tour</span>
            </button>
          </div>
        </div>

        {/* 2x2 Core Capabilities Grid */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.title}
                className="rounded-xl border border-[#CBD5E1] bg-[#FAF9F6]/70 p-4 transition-colors hover:bg-white"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${cap.badgeBg}`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${cap.accentClass}`} />
                  </span>
                  <h3 className="text-xs font-semibold tracking-tight text-[#18181B]">
                    {cap.title}
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {cap.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4-Stage Deterministic Guardrail Strip (Footer Card) */}
      <section
        aria-label="4-stage deterministic verification pipeline"
        className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          {PIPELINE_STAGES.map((stage, idx) => (
            <div key={stage.step} className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-full border border-[#CBD5E1] bg-[#FAF9F6] px-3 py-1">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#18181B] font-mono text-[10px] font-semibold tabular-nums text-white">
                  {stage.step}
                </span>
                <span className="text-[11px] font-semibold text-[#18181B]">
                  {stage.label}
                </span>
              </div>
              {idx < PIPELINE_STAGES.length - 1 && (
                <ArrowRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-500 xl:block" />
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

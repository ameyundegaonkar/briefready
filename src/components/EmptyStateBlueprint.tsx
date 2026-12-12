import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitCompareArrows,
  Lock,
  ScanSearch,
  ShieldCheck,
} from "lucide-react";

interface EmptyStateBlueprintProps {
  hasInputText: boolean;
  isAnalyzing: boolean;
  onAnalyzeNow: () => void;
}

export function EmptyStateBlueprint({
  hasInputText,
  isAnalyzing,
  onAnalyzeNow,
}: EmptyStateBlueprintProps) {
  return (
    <div className="space-y-4">
      {/* Structured "How BriefReady Works" Guide Card */}
      <div className="rounded-xl border border-[#CBD5E1] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]">
            <ShieldCheck className="h-3.5 w-3.5" />
            How BriefReady Works
          </span>
          <span className="font-mono text-[11px] font-medium tabular-nums text-slate-600">
            7 Core Pillars · Exact Offset Verification
          </span>
        </div>

        <h2 className="mt-3 text-lg font-semibold tracking-tight text-[#18181B] sm:text-xl">
          Turn messy client threads into verified scope specs
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
          Choose a sample scenario on the left—or paste your own email, WhatsApp
          export, or PDF—then verify every claim before kickoff.
        </p>

        {/* 3 Explicit Steps */}
        <div className="mt-5 space-y-3">
          <div className="flex items-start gap-3 rounded-xl border border-[#E6E5E0] bg-[#FAF9F6] p-3.5">
            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#18181B] font-mono text-[11px] font-semibold text-white">
              1
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#18181B]">
                <ScanSearch className="h-3.5 w-3.5 text-[#059669]" />
                Step 1 — Extract &amp; Verify Quotes
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Extracts the 7 core scope pillars and checks every quote against
                exact character offsets (
                <code className="rounded border border-[#CBD5E1] bg-white px-1 py-0.5 font-mono text-[11px] text-[#18181B]">
                  chars X–Y
                </code>
                ) in your source text—zero hallucination.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-[#E6E5E0] bg-[#FAF9F6] p-3.5">
            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#18181B] font-mono text-[11px] font-semibold text-white">
              2
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#18181B]">
                <AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" />
                Step 2 — Catch Vague Scope &amp; Missing Decisions
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Automatically downgrades unquantified words (like{" "}
                <code className="font-mono text-[11px] font-medium text-[#18181B]">
                  &ldquo;fast&rdquo;
                </code>{" "}
                or{" "}
                <code className="font-mono text-[11px] font-medium text-[#18181B]">
                  &ldquo;responsive&rdquo;
                </code>
                ) and generates ready-to-send clarifying questions.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-[#E6E5E0] bg-[#FAF9F6] p-3.5">
            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#18181B] font-mono text-[11px] font-semibold text-white">
              3
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#18181B]">
                <GitCompareArrows className="h-3.5 w-3.5 text-[#18181B]" />
                Step 3 — Sync Client Replies (v1 → v2) &amp; Share Sign-Off Link
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Paste a client&apos;s reply to compute a{" "}
                <span className="font-mono text-[11px] font-medium text-[#18181B]">
                  v1 → v2
                </span>{" "}
                scope diff, then open or share a read-only{" "}
                <code className="rounded border border-[#CBD5E1] bg-white px-1 py-0.5 font-mono text-[11px] text-[#18181B]">
                  #signoff=
                </code>{" "}
                link for client approval.
              </p>
            </div>
          </div>
        </div>

        {/* Prominent 1-Click Analyze CTA */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6E5E0] pt-4">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={onAnalyzeNow}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#18181B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <span>
              {hasInputText
                ? "Analyze & Verify Current Text →"
                : "Load & Analyze Sample #1 (B2B SaaS MVP) →"}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <span className="text-[11px] font-medium text-slate-600">
            Instant deterministic verification · no signup required
          </span>
        </div>
      </div>

      {/* Compact Visual Output Preview Card */}
      <div
        aria-label="Example verified brief output preview"
        className="rounded-xl border border-[#CBD5E1] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E5E0] pb-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            Sample Output Preview
          </span>
          <span className="inline-flex items-center rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#059669]">
            6/7 Pillars Verified
          </span>
        </div>

        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#CBD5E1] bg-[#FAF9F6] px-3 py-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#18181B]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
              <span>PostgreSQL + React with Google SSO login</span>
            </div>
            <span className="rounded-full border border-emerald-200 bg-[#ECFDF5] px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[#059669]">
              Quote verified · chars 61–110
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-[#FFFBEB] px-3 py-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#18181B]">
              <AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" />
              <span>Budget / Pricing — awaiting fixed confirmation</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#D97706]">
              <Lock className="h-2.5 w-2.5" />
              To be confirmed
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

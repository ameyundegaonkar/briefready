import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SAMPLE_PRESETS, type SamplePreset } from "../lib/presets";

interface EmptyStateBlueprintProps {
  isAnalyzing: boolean;
  onTryPreset: (preset: SamplePreset) => void;
}

const CARD_META: Record<
  string,
  { title: string; projectType: string; focus: string }
> = {
  "b2b-saas-mvp": {
    title: "B2B SaaS MVP",
    projectType: "Web App",
    focus: "Budget, timeline conflict & vague-term detection",
  },
  "hinglish-mobile-app": {
    title: "FitPulse Booking App (Hinglish)",
    projectType: "Mobile App",
    focus: "Multilingual quote grounding & ASAP timeline check",
  },
  "multi-stakeholder-thread": {
    title: "Kaveri Multi-Stakeholder Thread",
    projectType: "Web App",
    focus: "Competing approvers & ₹1.2L vs ₹1.5L budget conflict",
  },
};

export function EmptyStateBlueprint({
  isAnalyzing,
  onTryPreset,
}: EmptyStateBlueprintProps) {
  return (
    <div className="space-y-4">
      {/* Crisp Value Header */}
      <div className="rounded-xl border border-[#E6E5E0] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-medium text-[#059669]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Deterministic Scope Verification
        </span>

        <h2 className="mt-3 text-lg font-semibold tracking-tight text-[#18181B] sm:text-xl">
          Turn messy client threads into verified scope specs
        </h2>

        <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#64748B] sm:text-[13px]">
          Every extracted claim is checked character-for-character against your
          client&apos;s exact words, missing pillars are gated before kickoff,
          and client follow-ups sync cleanly via{" "}
          <span className="font-mono text-[11px] font-medium text-[#18181B]">
            v1 → v2
          </span>{" "}
          diffs.
        </p>

        {/* Visual "How It Verifies" Preview Card (Subtle Elevated Mock) */}
        <div
          aria-label="Sample verified brief output preview"
          className="mt-5 rounded-xl border border-[#E6E5E0] bg-[#FAF9F6]/65 p-4 shadow-[0_2px_8px_rgba(0,0,0,0.03)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E5E0] pb-3">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Example Verified Spec
              </span>
              <span className="text-xs font-medium text-[#18181B]">
                OpsPulse B2B SaaS MVP
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#059669]">
              6/7 Pillars Verified
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            {/* Sample Verified Quote Row */}
            <div className="rounded-lg border border-[#E6E5E0] bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                  <span className="rounded border border-[#E6E5E0] bg-[#FAF9F6] px-1.5 py-0.5 text-[10px] font-medium text-[#18181B]">
                    Technical / Brand Constraints
                  </span>
                </div>
                <span className="rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[#059669]">
                  Quote verified · chars 61–110
                </span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-[#18181B]">
                Run on PostgreSQL + React with Google SSO login
              </p>
              <p className="mt-1 border-l-2 border-[#059669]/50 pl-2.5 text-[11px] text-[#64748B]">
                “Must run on PostgreSQL + React, and support Google SSO login.”
              </p>
            </div>

            {/* Sample Unresolved Decision Flag */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200/80 bg-[#FFFBEB]/60 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                <span className="text-xs font-medium text-[#18181B]">
                  Budget / Pricing
                </span>
                <span className="text-[11px] text-[#64748B]">
                  — &ldquo;let&apos;s talk pricing once we narrow scope&rdquo;
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-white px-2 py-0.5 text-[10px] font-medium text-[#D97706]">
                <Lock className="h-2.5 w-2.5" />
                Unresolved Decision
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Clickable Scenario Starter Cards (1-Click Load & Analyze) */}
      <div className="rounded-xl border border-[#E6E5E0] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#18181B]" />
            <h3 className="text-xs font-semibold tracking-tight text-[#18181B]">
              1-Click Interactive Scenarios
            </h3>
          </div>
          <span className="text-[11px] text-[#64748B]">
            Click any card to load &amp; verify instantly
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {SAMPLE_PRESETS.map((preset) => {
            const meta = CARD_META[preset.id] ?? {
              title: preset.label,
              projectType: "Software",
              focus: preset.description,
            };

            return (
              <button
                key={preset.id}
                type="button"
                disabled={isAnalyzing}
                onClick={() => onTryPreset(preset)}
                className="group flex flex-col justify-between rounded-xl border border-[#E6E5E0] bg-[#FAF9F6]/50 p-3.5 text-left transition-all hover:border-[#18181B]/40 hover:bg-white hover:shadow-[0_2px_6px_rgba(0,0,0,0.04)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="rounded-full border border-[#E6E5E0] bg-white px-2 py-0.5 text-[10px] font-medium text-[#18181B]">
                      {meta.projectType}
                    </span>
                    <span className="text-[10px] font-medium text-[#64748B]">
                      {preset.sourceType}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs font-semibold text-[#18181B]">
                    {meta.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                    {meta.focus}
                  </p>
                </div>

                <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-[#18181B]">
                  <span>Load &amp; Analyze</span>
                  <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

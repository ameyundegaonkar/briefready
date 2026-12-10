import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Info,
  Layers,
  Lock,
  ScanSearch,
  Sparkles,
  X,
} from "lucide-react";
import { CORE_SLOTS, type CoreSlot } from "../types/brief";

const PILLAR_BLUEPRINT: Record<
  CoreSlot,
  { title: string; auditFocus: string }
> = {
  goal: {
    title: "Project Goal",
    auditFocus: "Primary business objective & measurable outcome",
  },
  deliverables: {
    title: "Core Deliverables",
    auditFocus: "Explicit pages, flows, integrations & artifacts",
  },
  targetUsers: {
    title: "Target Users",
    auditFocus: "Intended audience segment & primary user actions",
  },
  timeline: {
    title: "Timeline",
    auditFocus: "Firm dates & milestone conflict detection",
  },
  budget: {
    title: "Budget",
    auditFocus: "Approved amount, currency & conflicting quotes",
  },
  constraints: {
    title: "Technical / Brand Constraints",
    auditFocus: "Required stack, SLAs, compliance & brand rules",
  },
  approvalOwner: {
    title: "Final Approval Owner",
    auditFocus: "Single stakeholder with sign-off authority",
  },
};

export function EmptyStateBlueprint() {
  const [isPipelineOpen, setIsPipelineOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isPipelineOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setIsPipelineOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsPipelineOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isPipelineOpen]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        {/* Top Row + How Verification Works Pill */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-indigo-50 shadow-xs">
              <FileCheck2 className="h-[18px] w-[18px] text-emerald-600" />
              <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-md border border-indigo-200/80 bg-white shadow-2xs">
                <ScanSearch className="h-2.5 w-2.5 text-indigo-600" />
              </span>
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-900">
                Quote-Grounded Verification Workspace
              </h2>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-600">
                Paste raw client messages on the left—or click a quick-start
                example inside the editor—then run{" "}
                <span className="font-semibold text-slate-800">
                  Extract &amp; Verify Brief
                </span>
                . Every claim is audited against exact character spans before
                handoff.
              </p>
            </div>
          </div>

          <div ref={popoverRef} className="relative">
            <button
              type="button"
              aria-expanded={isPipelineOpen}
              onClick={() => setIsPipelineOpen((open) => !open)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                isPipelineOpen
                  ? "border-indigo-300 bg-indigo-50 text-indigo-800"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700"
              }`}
            >
              <Info className="h-3.5 w-3.5 text-indigo-600" />
              How Verification Works
            </button>

            {isPipelineOpen && (
              <div
                role="dialog"
                aria-label="BriefReady 3-stage verification pipeline"
                className="absolute right-0 z-30 mt-2 w-[min(24rem,calc(100vw-2.5rem))] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Layers className="h-3.5 w-3.5 text-indigo-600" />
                    3-Stage Verification Pipeline
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPipelineOpen(false)}
                    aria-label="Close pipeline details"
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <ol className="mt-3 space-y-2.5 text-xs">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 font-mono text-[10px] font-bold text-white">
                      1
                    </span>
                    <div>
                      <div className="font-semibold text-slate-900">
                        Structured Extraction
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                        Gemini Flash schema-enforced parsing maps explicit
                        client facts and verbatim quotes.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 font-mono text-[10px] font-bold text-white">
                      2
                    </span>
                    <div>
                      <div className="font-semibold text-slate-900">
                        Deterministic Offset Verification
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                        Exact <code className="font-mono">indexOf</code>{" "}
                        substring &amp; character-span validation; ungrounded
                        claims rejected.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 font-mono text-[10px] font-bold text-white">
                      3
                    </span>
                    <div>
                      <div className="font-semibold text-slate-900">
                        Ambiguity Triage
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                        Subjective buzzwords &amp; conflicting constraints
                        quarantined for client sign-off.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>
            )}
          </div>
        </div>

        {/* 3 Core Capability Cards */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Bidirectional Grounding
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-emerald-800">
              Every confirmed claim maps to exact character offsets and syncs
              directly with inline highlights in the source text.
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Ambiguity &amp; Conflict Guard
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-amber-800">
              Automatically downgrades subjective buzzwords, unbounded scope,
              and conflicting dates or budgets for triage.
            </p>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-950">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Client Handoff Suite
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-indigo-900">
              Export verified Markdown briefs, ready-to-send follow-up messages,
              or clean print/PDF sign-off sheets.
            </p>
          </div>
        </div>
      </div>

      {/* 7 Core Scope Pillars Blueprint Preview */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              7 Core Scope Pillars Blueprint
            </h3>
          </div>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Audited on Every Extraction
          </span>
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {CORE_SLOTS.map((slot, index) => {
            const meta = PILLAR_BLUEPRINT[slot];
            const isLastOdd = index === CORE_SLOTS.length - 1;
            return (
              <div
                key={slot}
                className={`rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-3 ${
                  isLastOdd ? "sm:col-span-2" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-md bg-white font-mono text-[10px] font-bold text-slate-500 ring-1 ring-slate-200">
                      {index + 1}
                    </span>
                    <span className="text-xs font-semibold text-slate-800">
                      {meta.title}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500">
                    <Lock className="h-2.5 w-2.5 text-slate-400" />
                    Awaiting Brief
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {meta.auditFocus}
                </p>
                <div className="mt-2 h-1.5 w-2/3 rounded-full bg-slate-200/70" />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

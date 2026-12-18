import { useState } from "react";
import {
  CheckCircle2,
  Compass,
  Highlighter,
  Lock,
  RotateCcw,
} from "lucide-react";
import type { DomainCheckItem, ProjectType, QuoteSpan } from "../types/brief";
import type { HighlightTone } from "./InputPane";
import { SourceBadge } from "./SourceBadge";

interface DomainChecksSectionProps {
  projectType: ProjectType;
  domainChecks: DomainCheckItem[];
  onHighlight: (
    span: QuoteSpan,
    tone: HighlightTone,
    origin?: "initial" | "reply",
    sourceId?: string
  ) => void;
  onResolveCheck: (id: string, answer: string) => void;
  onReopenCheck: (id: string) => void;
}

export function DomainChecksSection({
  projectType,
  domainChecks,
  onHighlight,
  onResolveCheck,
  onReopenCheck,
}: DomainChecksSectionProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  if (domainChecks.length === 0) return null;

  const coveredOrResolvedCount = domainChecks.filter(
    (c) => c.isCovered || c.isResolved
  ).length;

  const handleResolve = (id: string, fallback?: string) => {
    const val = (drafts[id] ?? fallback ?? "").trim();
    if (!val) return;
    onResolveCheck(id, val);
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  return (
    <section className="overflow-hidden rounded-xl border border-[#DCE1E7] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE1E7] bg-[#F4F6F9]/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[#334155]" />
          <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
            {projectType} Checklist
          </h3>
        </div>
        <span className="rounded-full border border-[#DCE1E7] bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#334155]">
          {coveredOrResolvedCount}/{domainChecks.length} checked
        </span>
      </div>

      <div className="divide-y divide-[#E6E5E0]/70">
        {domainChecks.map((item) => {
          const isOk = item.isCovered || item.isResolved;
          const draftValue = drafts[item.id] ?? item.userAnswer ?? "";

          return (
            <div key={item.id} className="p-4 transition-colors hover:bg-[#FAF9F6]/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#18181B]">
                  {item.label}
                </span>

                {isOk ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-medium text-[#059669]">
                    <CheckCircle2 className="h-3 w-3" />
                    {item.isCovered ? "Covered in brief" : "Confirmed"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-medium text-[#D97706]">
                    <Lock className="h-3 w-3" />
                    To be confirmed
                  </span>
                )}
              </div>

              {item.isCovered && item.evidenceQuote ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {item.sourceName && (
                      <SourceBadge
                        sourceType={item.sourceType}
                        sourceName={item.sourceName}
                        compact
                      />
                    )}
                    <p className="border-l-2 border-[#059669]/50 pl-2.5 text-xs text-[#64748B]">
                      “{item.evidenceQuote}”
                    </p>
                  </div>
                  {item.quoteSpan && (
                    <button
                      type="button"
                      onClick={() =>
                        onHighlight(
                          item.quoteSpan!,
                          "confirmed",
                          "initial",
                          item.sourceId
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-[#E6E5E0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#64748B] hover:bg-[#FAF9F6] hover:text-[#18181B]"
                    >
                      <Highlighter className="h-3 w-3" />
                      Show in Message · chars {item.quoteSpan.start}–{item.quoteSpan.end}
                    </button>
                  )}
                </div>
              ) : item.isResolved ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200/70 bg-[#ECFDF5]/40 px-3 py-2">
                  <p className="text-xs text-[#18181B]">
                    <span className="font-medium text-[#059669]">
                      Confirmed:
                    </span>{" "}
                    {item.userAnswer}
                  </p>
                  <button
                    type="button"
                    onClick={() => onReopenCheck(item.id)}
                    className="inline-flex items-center gap-1 rounded border border-[#E6E5E0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#64748B] hover:text-[#18181B]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reopen
                  </button>
                </div>
              ) : (
                <>
                  <p className="mt-1 text-xs text-[#64748B]">{item.question}</p>
                  <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={draftValue}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleResolve(item.id, item.userAnswer);
                        }
                      }}
                      placeholder={`Add confirmed ${item.label.toLowerCase()} note...`}
                      className="flex-1 rounded-lg border border-[#CBD5E1] bg-[#FAF9F6]/60 px-2.5 py-1.5 text-xs text-[#18181B] placeholder:text-slate-500 focus:border-[#18181B] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={draftValue.trim().length === 0}
                      onClick={() => handleResolve(item.id, item.userAnswer)}
                      className="inline-flex items-center justify-center gap-1 rounded-full bg-[#18181B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#27272A] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
                    >
                      Confirm
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

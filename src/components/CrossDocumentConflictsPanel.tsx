import {
  AlertOctagon,
  Check,
  CheckCircle2,
  GitFork,
  Highlighter,
} from "lucide-react";
import type {
  CrossDocumentConflict,
  QuoteSpan,
  SourceOrigin,
} from "../types/brief";
import type { HighlightTone } from "./InputPane";
import { SourceBadge } from "./SourceBadge";

interface CrossDocumentConflictsPanelProps {
  conflicts: CrossDocumentConflict[];
  onHighlightClaim: (
    span: QuoteSpan,
    tone: HighlightTone,
    origin?: SourceOrigin,
    sourceId?: string
  ) => void;
  onResolveConflict: (conflictId: string, choice: "A" | "B") => void;
}

export function CrossDocumentConflictsPanel({
  conflicts = [],
  onHighlightClaim,
  onResolveConflict,
}: CrossDocumentConflictsPanelProps) {
  const safeConflicts = Array.isArray(conflicts) ? conflicts : [];
  if (safeConflicts.length === 0) return null;

  const unresolvedCount = safeConflicts.filter(
    (c) => (c?.resolutionStatus ?? "unresolved") === "unresolved"
  ).length;

  return (
    <section
      data-tour="conflicts-panel"
      aria-label="Cross-Document Conflicts"
      className={`overflow-hidden rounded-xl border bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-colors duration-200 ${
        unresolvedCount > 0 ? "border-rose-200" : "border-emerald-200"
      }`}
    >
      {/* Header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 ${
          unresolvedCount > 0
            ? "border-rose-200 bg-rose-50/70"
            : "border-emerald-200 bg-emerald-50/70"
        }`}
      >
        <div className="flex items-start gap-2">
          {unresolvedCount > 0 ? (
            <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <div>
            <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
              Cross-Document Conflicts
            </h3>
            <p className="mt-0.5 text-[11px] text-[#475569]">
              Flags contradictions across your files so you can pick the winning
              source.
            </p>
          </div>
        </div>

        <span
          className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
            unresolvedCount > 0
              ? "border-rose-200 bg-white text-rose-700"
              : "border-emerald-200 bg-white text-emerald-700"
          }`}
        >
          {unresolvedCount > 0
            ? `${unresolvedCount} unresolved`
            : `${safeConflicts.length}/${safeConflicts.length} resolved`}
        </span>
      </div>

      {/* Conflict Cards */}
      <div className="divide-y divide-[#DCE1E7]/80">
        {safeConflicts.map((conflict) => {
          if (!conflict || !conflict.claimA || !conflict.claimB) return null;
          const status = conflict.resolutionStatus ?? "unresolved";
          const isAcceptedA = status === "accepted_a";
          const isAcceptedB = status === "accepted_b";

          return (
            <article key={conflict.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded border border-[#DCE1E7] bg-[#F4F6F9] px-2 py-0.5 text-[11px] font-semibold text-[#0F172A]">
                    <GitFork className="h-3 w-3 text-[#334155]" />
                    {conflict.topic}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      conflict.severity === "high"
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    {conflict.severity} priority
                  </span>
                </div>

                {status !== "unresolved" && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <Check className="h-3 w-3" />
                    Accepted{" "}
                    {isAcceptedA
                      ? conflict.claimA.sourceName
                      : conflict.claimB.sourceName}
                  </span>
                )}
              </div>

              {/* Side-by-Side Claims */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {(
                  [
                    {
                      choice: "A" as const,
                      claim: conflict.claimA,
                      isAccepted: isAcceptedA,
                      isSuperseded: isAcceptedB,
                    },
                    {
                      choice: "B" as const,
                      claim: conflict.claimB,
                      isAccepted: isAcceptedB,
                      isSuperseded: isAcceptedA,
                    },
                  ] as const
                ).map(({ choice, claim, isAccepted, isSuperseded }) => (
                  <div
                    key={choice}
                    className={`flex min-w-0 flex-col justify-between rounded-lg border p-3.5 transition-all duration-200 ${
                      isAccepted
                        ? "border-emerald-300 bg-emerald-50/50 ring-1 ring-emerald-200"
                        : isSuperseded
                          ? "border-[#DCE1E7] bg-[#F4F6F9]/70 opacity-65"
                          : "border-[#DCE1E7] bg-[#F8FAFC]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                          <span className="shrink-0 font-mono text-[10px] font-semibold text-[#64748B]">
                            Source {choice}
                          </span>
                          <SourceBadge
                            sourceType={claim.sourceType}
                            sourceName={claim.sourceName}
                            showFileName
                            compact
                          />
                        </div>

                        {claim.offsets && (
                          <button
                            type="button"
                            onClick={() =>
                              onHighlightClaim(
                                {
                                  start: claim.offsets!.startChar,
                                  end: claim.offsets!.endChar,
                                },
                                isAccepted ? "confirmed" : "unclear",
                                "initial",
                                claim.sourceId
                              )
                            }
                            title={`Jump to ${claim.sourceName} chars ${claim.offsets.startChar}–${claim.offsets.endChar}`}
                            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#DCE1E7] bg-white px-2 py-0.5 font-mono text-[10px] font-normal tabular-nums text-slate-400 transition-colors hover:border-slate-400 hover:text-[#0F172A]"
                          >
                            <Highlighter className="h-2.5 w-2.5 text-amber-600" />
                            chars {claim.offsets.startChar}–
                            {claim.offsets.endChar}
                          </button>
                        )}
                      </div>

                      <blockquote
                        className={`mt-2.5 break-words border-l-2 pl-2.5 font-mono text-xs leading-relaxed text-[#0F172A] ${
                          isAccepted
                            ? "border-emerald-500"
                            : isSuperseded
                              ? "border-slate-300 line-through"
                              : "border-rose-300"
                        }`}
                      >
                        “{claim.quote}”
                      </blockquote>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      {isSuperseded && (
                        <span className="text-[10px] font-medium text-[#64748B]">
                          Superseded by Source {choice === "A" ? "B" : "A"}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onResolveConflict(conflict.id, choice)}
                        className={`ml-auto inline-flex min-h-[30px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/25 ${
                          isAccepted
                            ? "bg-emerald-600 text-white"
                            : "border border-[#DCE1E7] bg-white text-[#0F172A] hover:border-[#0F172A] hover:bg-[#0F172A] hover:text-white"
                        }`}
                      >
                        {isAccepted && <Check className="h-3 w-3" />}
                        {isAccepted
                          ? `Accepted Source ${choice}`
                          : `Accept Source ${choice}`}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <p className="rounded-lg border border-[#DCE1E7] bg-[#F4F6F9]/80 px-3 py-2 text-[11px] leading-relaxed text-[#334155]">
                <strong className="font-semibold text-[#0F172A]">
                  Recommended check:
                </strong>{" "}
                {conflict.recommendedResolution}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

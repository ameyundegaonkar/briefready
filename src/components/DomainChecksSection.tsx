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

interface DomainChecksSectionProps {
  projectType: ProjectType;
  domainChecks: DomainCheckItem[];
  onHighlight: (
    span: QuoteSpan,
    tone: HighlightTone,
    origin?: "initial" | "reply"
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
    <section className="overflow-hidden rounded-xl border border-indigo-200/80 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            {projectType} Scope Profile Checks
          </h3>
        </div>
        <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo-800">
          {coveredOrResolvedCount}/{domainChecks.length} verified
        </span>
      </div>

      <div className="divide-y divide-slate-100">
        {domainChecks.map((item) => {
          const isOk = item.isCovered || item.isResolved;
          const draftValue = drafts[item.id] ?? item.userAnswer ?? "";

          return (
            <div key={item.id} className="p-3.5 hover:bg-slate-50/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  {item.label}
                </span>

                {isOk ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    <CheckCircle2 className="h-3 w-3" />
                    {item.isCovered ? "Covered in brief" : "Confirmed"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-300">
                    <Lock className="h-3 w-3 text-slate-500" />
                    To be confirmed
                  </span>
                )}
              </div>

              {item.isCovered && item.evidenceQuote ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="border-l-2 border-emerald-400 pl-2.5 font-mono text-[11px] text-slate-600">
                    “{item.evidenceQuote}”
                  </p>
                  {item.quoteSpan && (
                    <button
                      type="button"
                      onClick={() =>
                        onHighlight(item.quoteSpan!, "confirmed", "initial")
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Highlighter className="h-3 w-3" />
                      Highlight
                    </button>
                  )}
                </div>
              ) : item.isResolved ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/40 px-3 py-2">
                  <p className="text-xs text-emerald-950">
                    <span className="font-semibold text-emerald-700">
                      Confirmed:
                    </span>{" "}
                    {item.userAnswer}
                  </p>
                  <button
                    type="button"
                    onClick={() => onReopenCheck(item.id)}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:text-slate-900"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reopen
                  </button>
                </div>
              ) : (
                <>
                  <p className="mt-1 text-xs text-slate-600">{item.question}</p>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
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
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={draftValue.trim().length === 0}
                      onClick={() => handleResolve(item.id, item.userAnswer)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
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

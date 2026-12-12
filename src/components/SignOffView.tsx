import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CheckSquare,
  ListChecks,
  Lock,
  Printer,
  Square,
} from "lucide-react";
import type { SignOffPayload } from "../types/brief";
import { BrandLogo } from "./BrandLogo";

interface SignOffViewProps {
  payload: SignOffPayload | null;
  onExit: () => void;
}

export function SignOffView({ payload, onExit }: SignOffViewProps) {
  const [acknowledgedKeys, setAcknowledgedKeys] = useState<Set<string>>(
    () => new Set()
  );

  const toggleAck = (key: string) => {
    setAcknowledgedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  if (!payload) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6 text-slate-900">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-base font-bold text-slate-900">
            Invalid or Corrupted Sign-Off Link
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            This shareable sign-off URL could not be decoded. Ask the sender for
            a fresh link or open the BriefReady workspace directly.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Exit Sign-Off View / Edit in BriefReady
          </button>
        </div>
      </div>
    );
  }

  const totalChecklistItems =
    payload.confirmedItems.length + payload.deliverables.length;
  const acknowledgedCount = acknowledgedKeys.size;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo showTagline={false} />
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
              Client Scope Sign-Off View
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Exit Sign-Off View / Edit in BriefReady
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        {/* Title & Readiness Summary */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                  {payload.projectType}
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  Read-Only Client Review
                </span>
              </div>
              <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                {payload.projectTitle}
              </h1>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-right">
              <div className="font-mono text-xs font-bold text-emerald-800">
                {payload.verifiedPillarsCount}/{payload.totalPillars} Core
                Pillars Verified ({payload.readinessPercent}%)
              </div>
              {totalChecklistItems > 0 && (
                <div className="mt-0.5 font-mono text-[11px] text-emerald-700">
                  {acknowledgedCount}/{totalChecklistItems} items reviewed by
                  you
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Verified Requirements with Quoted Evidence */}
        <section className="overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-50/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Verified Scope &amp; Quoted Evidence
              </h2>
            </div>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-800">
              {payload.confirmedItems.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {payload.confirmedItems.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-slate-500">
                No confirmed scope items attached yet.
              </p>
            ) : (
              payload.confirmedItems.map((item, idx) => {
                const key = `conf-${idx}`;
                const checked = acknowledgedKeys.has(key);
                return (
                  <div key={key} className="p-4">
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleAck(key)}
                        aria-label="Acknowledge requirement"
                        className="mt-0.5 shrink-0 text-slate-500 hover:text-emerald-700 print:hidden"
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Square className="h-4 w-4 text-slate-400" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                            {item.slotLabel}
                          </span>
                          {item.quoteSpan && (
                            <span className="font-mono text-[10px] text-emerald-700">
                              chars {item.quoteSpan.start}–{item.quoteSpan.end}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-sm font-medium text-slate-900">
                          {item.statement}
                        </p>
                        {item.exactQuote && (
                          <blockquote className="mt-2 border-l-2 border-emerald-400 bg-emerald-50/40 py-1 pl-3 font-mono text-xs text-slate-600">
                            “{item.exactQuote}”
                          </blockquote>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Deliverables Checklist */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-3">
            <div className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Deliverables Checklist
              </h2>
            </div>
            <span className="rounded-full bg-slate-200 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
              {payload.deliverables.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {payload.deliverables.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-slate-500">
                No deliverables listed.
              </p>
            ) : (
              payload.deliverables.map((d, idx) => {
                const key = `deliv-${idx}`;
                const ack = acknowledgedKeys.has(key);
                return (
                  <div
                    key={key}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleAck(key)}
                        aria-label="Acknowledge deliverable"
                        className="shrink-0 text-slate-500 hover:text-emerald-700 print:hidden"
                      >
                        {ack ? (
                          <CheckSquare className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Square className="h-4 w-4 text-slate-400" />
                        )}
                      </button>
                      <span className="font-mono text-xs font-bold text-slate-500">
                        {d.checked ? "[x]" : "[ ]"}
                      </span>
                      <span className="text-sm font-medium text-slate-900">
                        {d.item}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {d.verificationBadge}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Open Decisions & Curated Questions */}
        <section className="overflow-hidden rounded-xl border border-amber-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-amber-100 bg-amber-50/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Open Decisions &amp; Questions Awaiting Confirmation
              </h2>
            </div>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-xs font-semibold text-amber-800">
              {payload.curatedQuestions.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {payload.unresolvedDecisions.length > 0 && (
              <div className="flex flex-wrap gap-2 bg-slate-50/60 px-4 py-3">
                {payload.unresolvedDecisions.map((u, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-900"
                  >
                    <Lock className="h-3 w-3 text-amber-600" />
                    {u.label}: {u.reason}
                  </span>
                ))}
              </div>
            )}

            {payload.curatedQuestions.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs font-medium text-emerald-700">
                No open questions — ready for final sign-off!
              </p>
            ) : (
              payload.curatedQuestions.map((q, idx) => (
                <div key={idx} className="p-4 text-xs">
                  <span className="mr-2 font-mono font-bold text-slate-400">
                    {idx + 1}.
                  </span>
                  <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                    {q.label}
                  </span>
                  <span className="text-slate-900">{q.question}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

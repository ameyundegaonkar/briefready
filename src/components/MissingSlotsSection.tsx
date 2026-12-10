import { useState } from "react";
import { CheckCircle2, Lock, RotateCcw } from "lucide-react";
import type { CoreSlot, MissingSlotItem } from "../types/brief";

interface MissingSlotsSectionProps {
  missingSlots: MissingSlotItem[];
  onResolveSlot: (slot: CoreSlot, answer: string) => void;
  onReopenSlot: (slot: CoreSlot) => void;
}

export function MissingSlotsSection({
  missingSlots,
  onResolveSlot,
  onReopenSlot,
}: MissingSlotsSectionProps) {
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});

  const unresolvedCount = missingSlots.filter((m) => !m.isResolved).length;

  const handleResolve = (slot: CoreSlot, fallbackAnswer?: string) => {
    const value = (draftAnswers[slot] ?? fallbackAnswer ?? "").trim();
    if (!value) return;
    onResolveSlot(slot, value);
    setDraftAnswers((prev) => {
      const next = { ...prev };
      delete next[slot];
      return next;
    });
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-slate-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            Missing Decisions (&ldquo;To be confirmed&rdquo;)
          </h3>
        </div>
        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-800">
          {unresolvedCount} open
        </span>
      </div>

      <div className="divide-y divide-slate-100">
        {missingSlots.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-emerald-700">
            All 7 mandatory project pillars are grounded and confirmed!
          </p>
        ) : (
          missingSlots.map((item) => {
            const draftValue =
              draftAnswers[item.slot] ?? item.userAnswer ?? "";

            return (
              <div key={item.slot} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {item.label}
                  </span>

                  {item.isResolved ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      <CheckCircle2 className="h-3 w-3" />
                      Resolved
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-300">
                      <Lock className="h-3 w-3" />
                      {item.status}
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-xs text-slate-600">{item.question}</p>

                {item.isResolved ? (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2">
                    <p className="text-xs font-medium text-emerald-900">
                      <span className="font-semibold">Confirmed Note:</span>{" "}
                      {item.userAnswer}
                    </p>
                    <button
                      type="button"
                      onClick={() => onReopenSlot(item.slot)}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-white hover:text-slate-900"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reopen
                    </button>
                  </div>
                ) : (
                  <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={draftValue}
                      onChange={(e) =>
                        setDraftAnswers((prev) => ({
                          ...prev,
                          [item.slot]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleResolve(item.slot, item.userAnswer);
                        }
                      }}
                      placeholder={`Resolve ${item.label.toLowerCase()} with client note...`}
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={draftValue.trim().length === 0}
                      onClick={() => handleResolve(item.slot, item.userAnswer)}
                      className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      Resolve with Client Note
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

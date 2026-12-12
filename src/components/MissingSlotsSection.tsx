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
    <section className="overflow-hidden rounded-xl border border-[#DCE1E7] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex items-center justify-between border-b border-[#DCE1E7] bg-[#F4F6F9]/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-amber-600" />
          <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
            Missing Details to Ask Client
          </h3>
        </div>
        <span className="rounded-full border border-[#DCE1E7] bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#334155]">
          {unresolvedCount} missing
        </span>
      </div>

      <div className="divide-y divide-[#DCE1E7]/70">
        {missingSlots.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs font-medium text-emerald-700">
            All 7 key project details are confirmed.
          </p>
        ) : (
          missingSlots.map((item) => {
            const draftValue =
              draftAnswers[item.slot] ?? item.userAnswer ?? "";

            return (
              <div
                key={item.slot}
                className={`p-4 transition-colors ${
                  item.isResolved ? "bg-[#ECFDF5]/35" : "bg-white"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#18181B]">
                    {item.label}
                  </span>

                  {item.isResolved ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-medium text-[#059669]">
                      <CheckCircle2 className="h-3 w-3" />
                      Confirmed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-medium text-[#D97706]">
                      <Lock className="h-3 w-3" />
                      {item.status}
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  {item.question}
                </p>

                {item.isResolved ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200/70 bg-white px-3 py-2">
                    <p className="text-xs text-[#18181B]">
                      <span className="font-medium text-[#059669]">
                        Confirmed:
                      </span>{" "}
                      {item.userAnswer}
                    </p>
                    <button
                      type="button"
                      onClick={() => onReopenSlot(item.slot)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E6E5E0] px-2 py-1 text-[11px] font-medium text-[#64748B] hover:bg-[#FAF9F6] hover:text-[#18181B]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reopen
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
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
                      placeholder={`Add confirmed ${item.label.toLowerCase()} note...`}
                      className="flex-1 rounded-lg border border-[#CBD5E1] bg-[#F4F6F9]/60 px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-slate-500 focus:border-[#0F172A] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={draftValue.trim().length === 0}
                      onClick={() => handleResolve(item.slot, item.userAnswer)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirm Detail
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

import {
  CORE_SLOT_LABELS,
  CORE_SLOTS,
  type RequirementSlot,
  type VerifiedBrief,
} from "../types/brief";

interface PrintableBriefProps {
  brief: VerifiedBrief;
}

function getSlotLabel(slot: RequirementSlot): string {
  return slot === "other" ? "Additional Scope" : CORE_SLOT_LABELS[slot];
}

export function PrintableBrief({ brief }: PrintableBriefProps) {
  const unresolvedMissing = brief.missingSlots.filter((m) => !m.isResolved);
  const resolvedMissing = brief.missingSlots.filter(
    (m) => m.isResolved && m.userAnswer?.trim()
  );
  const verifiedPillarsCount = Math.max(
    0,
    CORE_SLOTS.length - unresolvedMissing.length
  );

  const confirmedRequirements = brief.requirements.filter(
    (r) => r.status === "confirmed"
  );
  const unclearRequirements = brief.requirements.filter(
    (r) => r.status === "unclear"
  );

  const seenQuestions = new Set<string>();
  const openQuestions: Array<{ label: string; question: string }> = [];

  const pushQuestion = (question: string, label: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seenQuestions.has(key)) return;
    seenQuestions.add(key);
    openQuestions.push({ label, question: trimmed });
  };

  for (const unclear of unclearRequirements) {
    pushQuestion(unclear.clarifyingQuestion, getSlotLabel(unclear.slot));
  }
  for (const missing of unresolvedMissing) {
    pushQuestion(missing.question, missing.label);
  }
  for (const custom of brief.customQuestions ?? []) {
    pushQuestion(custom.question, "Additional Question");
  }

  return (
    <div className="bg-white p-6 text-slate-900 sm:p-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            BriefReady · Client Scope Sign-Off
          </span>
          <span className="font-mono text-xs font-semibold text-emerald-700">
            {verifiedPillarsCount}/{CORE_SLOTS.length} Core Pillars Verified
          </span>
        </div>
        <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
          {brief.projectTitle}
        </h1>
      </div>

      {/* Confirmed Scope */}
      <div className="mt-5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Confirmed Scope
        </h2>
        {confirmedRequirements.length === 0 && resolvedMissing.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            No confirmed scope items verified yet.
          </p>
        ) : (
          <ul className="mt-2.5 space-y-2.5">
            {confirmedRequirements.map((req) => (
              <li
                key={req.id}
                className="rounded-lg border border-slate-200 bg-slate-50/50 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    [{getSlotLabel(req.slot)}] {req.statement}
                  </span>
                  {req.quoteSpan && (
                    <span className="font-mono text-[10px] text-emerald-700">
                      chars {req.quoteSpan.start}–{req.quoteSpan.end}
                    </span>
                  )}
                </div>
                {req.exactQuote.trim() && (
                  <p className="mt-1 border-l-2 border-emerald-400 pl-2.5 font-mono text-[11px] text-slate-600">
                    “{req.exactQuote.trim()}”
                  </p>
                )}
              </li>
            ))}

            {resolvedMissing.map((resolved) => (
              <li
                key={resolved.slot}
                className="rounded-lg border border-slate-200 bg-slate-50/50 p-3"
              >
                <span className="text-xs font-semibold text-slate-900">
                  [{resolved.label}] {resolved.userAnswer?.trim()}
                </span>
                <span className="ml-2 font-mono text-[10px] text-emerald-700">
                  (Confirmed during review)
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Deliverables */}
      <div className="mt-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Deliverables Checklist
        </h2>
        {brief.deliverables.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            No explicit deliverables extracted.
          </p>
        ) : (
          <ul className="mt-2.5 space-y-1.5">
            {brief.deliverables.map((d) => (
              <li
                key={d.id}
                className="flex items-baseline justify-between gap-2 border-b border-slate-100 py-1.5 text-xs"
              >
                <span>
                  <span className="mr-2 font-mono font-bold">
                    {d.checked ? "[x]" : "[ ]"}
                  </span>
                  <span className="font-medium text-slate-900">{d.item}</span>
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  {d.quoteSpan
                    ? `chars ${d.quoteSpan.start}–${d.quoteSpan.end}`
                    : d.verificationBadge}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Open Decisions & Questions */}
      <div className="mt-6">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Open Decisions &amp; Questions for Client
        </h2>
        {openQuestions.length === 0 ? (
          <p className="mt-2 text-xs font-medium text-emerald-700">
            No open questions — ready for client sign-off and kickoff.
          </p>
        ) : (
          <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-xs text-slate-800">
            {openQuestions.map((q, idx) => (
              <li key={idx}>
                <span className="font-semibold text-slate-900">
                  [{q.label}]
                </span>{" "}
                {q.question}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

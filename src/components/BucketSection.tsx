import { useState } from "react";
import {
  AlertTriangle,
  ArrowDownCircle,
  Check,
  CheckCircle2,
  Highlighter,
  Pencil,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import {
  CORE_SLOT_LABELS,
  REQUIREMENT_SLOTS,
  type QuoteSpan,
  type RequirementSlot,
  type VerifiedRequirement,
} from "../types/brief";
import type { HighlightTone } from "./InputPane";

interface BucketSectionProps {
  variant: "confirmed" | "unclear";
  items: VerifiedRequirement[];
  activeSpan: QuoteSpan | null;
  activeSourceOrigin?: "initial" | "reply";
  focusedCardId: string | null;
  onHighlight: (
    span: QuoteSpan,
    tone: HighlightTone,
    origin?: "initial" | "reply"
  ) => void;
  onUpdate: (
    id: string,
    patch: Partial<
      Pick<VerifiedRequirement, "statement" | "slot" | "clarifyingQuestion">
    >
  ) => void;
  onToggleStatus: (id: string, nextStatus: "confirmed" | "unclear") => void;
  onDelete: (id: string) => void;
}

function getSlotLabel(slot: RequirementSlot): string {
  return slot === "other" ? "Additional Scope" : CORE_SLOT_LABELS[slot];
}

function buildCrispTemplate(slot: RequirementSlot): string {
  switch (slot) {
    case "goal":
      return "Achieve [Confirm Measurable KPI, e.g., +25% qualified inquiries] within [Confirm Timeframe].";
    case "deliverables":
      return "Deliver [Confirm Exact Page / Feature List] meeting [Confirm Acceptance Criteria].";
    case "targetUsers":
      return "Primary users: [Confirm Segment / Role] completing [Confirm Core Action].";
    case "timeline":
      return "Staging review on [Confirm Review Date] and production launch by [Confirm Exact Date].";
    case "budget":
      return "Fixed budget of [Confirm Exact Amount & Currency] with [Confirm Milestone Split].";
    case "constraints":
      return "Must satisfy [Confirm Stack / Brand Tokens / Performance SLA < 2s & 320px responsive].";
    case "approvalOwner":
      return "Final sign-off owned solely by [Confirm Full Name, Title] within [Confirm SLA, e.g., 48h].";
    case "other":
      return "Confirmed requirement: [Confirm Exact Scope & Measurable Metric].";
  }
}

function isSameSpan(a: QuoteSpan | null, b: QuoteSpan | null): boolean {
  if (!a || !b) return false;
  return a.start === b.start && a.end === b.end;
}

export function BucketSection({
  variant,
  items,
  activeSpan,
  activeSourceOrigin = "initial",
  focusedCardId,
  onHighlight,
  onUpdate,
  onToggleStatus,
  onDelete,
}: BucketSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftStatement, setDraftStatement] = useState("");
  const [draftSlot, setDraftSlot] = useState<RequirementSlot>("goal");
  const [draftQuestion, setDraftQuestion] = useState("");

  const isConfirmed = variant === "confirmed";

  const startEditing = (item: VerifiedRequirement) => {
    setEditingId(item.id);
    setDraftStatement(item.statement);
    setDraftSlot(item.slot);
    setDraftQuestion(item.clarifyingQuestion);
  };

  const applyCrispTemplate = (item: VerifiedRequirement) => {
    setEditingId(item.id);
    setDraftStatement(buildCrispTemplate(item.slot));
    setDraftSlot(item.slot);
    setDraftQuestion(item.clarifyingQuestion);
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const saveEditing = (id: string) => {
    const trimmed = draftStatement.trim();
    if (!trimmed) return;
    onUpdate(id, {
      statement: trimmed,
      slot: draftSlot,
      clarifyingQuestion: draftQuestion.trim(),
    });
    setEditingId(null);
  };

  return (
    <section className="overflow-hidden rounded-xl border border-[#E6E5E0] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
      <div className="flex items-center justify-between border-b border-[#E6E5E0] bg-[#FAF9F6]/70 px-4 py-3">
        <div className="flex items-center gap-2">
          {isConfirmed ? (
            <CheckCircle2 className="h-4 w-4 text-[#059669]" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-[#D97706]" />
          )}
          <h3 className="text-sm font-semibold tracking-tight text-[#18181B]">
            {isConfirmed
              ? "Confirmed Scope"
              : "Needs Clarification"}
          </h3>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
            isConfirmed
              ? "border-emerald-200/80 bg-[#ECFDF5] text-[#059669]"
              : "border-amber-200/80 bg-[#FFFBEB] text-[#D97706]"
          }`}
        >
          {items.length}
        </span>
      </div>

      <div className="divide-y divide-[#E6E5E0]/70">
        {items.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-[#64748B]">
            {isConfirmed
              ? "No confirmed requirements yet. Approve unclear items or review source notes."
              : "No unclear or conflicting items flagged."}
          </p>
        ) : (
          items.map((item) => {
            const cardId = `req-${item.id}`;
            const itemOrigin = item.sourceOrigin ?? "initial";
            const isEditing = editingId === item.id;
            const isActiveHighlight =
              itemOrigin === activeSourceOrigin &&
              isSameSpan(item.quoteSpan, activeSpan);
            const isFocused = focusedCardId === cardId;

            return (
              <article
                key={item.id}
                id={`card-${cardId}`}
                className={`p-4 transition-colors ${
                  isFocused
                    ? "animate-quote-pulse bg-[#ECFDF5]/40 ring-1 ring-inset ring-[#059669]/40"
                    : isConfirmed
                      ? isActiveHighlight
                        ? "bg-[#ECFDF5]/35"
                        : "bg-white hover:bg-[#FAF9F6]/40"
                      : isActiveHighlight
                        ? "bg-[#FFFBEB]/60"
                        : "bg-[#FFFBEB]/20 hover:bg-[#FFFBEB]/35"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-[#DCE1E7] bg-[#F4F6F9] px-2 py-0.5 text-[11px] font-medium text-[#0F172A]">
                      {getSlotLabel(item.slot)}
                    </span>
                    {itemOrigin === "reply" && (
                      <span className="rounded border border-[#DCE1E7] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#334155]">
                        From Reply
                      </span>
                    )}
                    {item.quoteSpan ? (
                      <button
                        type="button"
                        onClick={() =>
                          onHighlight(item.quoteSpan!, variant, itemOrigin)
                        }
                        title="Click to inspect exact character span in source"
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums transition-colors ${
                          isConfirmed
                            ? "bg-[#ECFDF5] text-[#059669] hover:bg-emerald-100/80"
                            : "bg-[#FFFBEB] text-[#D97706] hover:bg-amber-100/80"
                        }`}
                      >
                        {item.verificationBadge.includes("chars ")
                          ? item.verificationBadge
                          : `${item.verificationBadge} · chars ${item.quoteSpan.start}–${item.quoteSpan.end}`}
                      </button>
                    ) : (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          isConfirmed
                            ? "bg-[#ECFDF5] text-[#059669]"
                            : "bg-[#FFFBEB] text-[#D97706]"
                        }`}
                      >
                        {item.verificationBadge}
                      </span>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="mt-3 space-y-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Core Pillar / Slot
                      </label>
                      <select
                        value={draftSlot}
                        onChange={(e) =>
                          setDraftSlot(e.target.value as RequirementSlot)
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                      >
                        {REQUIREMENT_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {getSlotLabel(slot)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-600">
                        Requirement Statement
                      </label>
                      <textarea
                        rows={2}
                        value={draftStatement}
                        onChange={(e) => setDraftStatement(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                      />
                    </div>

                    {!isConfirmed && (
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-600">
                          Clarifying Question
                        </label>
                        <textarea
                          rows={2}
                          value={draftQuestion}
                          onChange={(e) => setDraftQuestion(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                        />
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => saveEditing(item.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="mt-2.5 text-sm font-medium leading-snug text-[#18181B]">
                      {item.statement}
                    </p>

                    {item.exactQuote.trim().length > 0 && (
                      <blockquote
                        onClick={() => {
                          if (item.quoteSpan) {
                            onHighlight(item.quoteSpan, variant, itemOrigin);
                          }
                        }}
                        title={
                          item.quoteSpan
                            ? "Click to highlight in source text"
                            : undefined
                        }
                        className={`mt-2.5 rounded-r-lg border-l-2 py-1.5 pl-3 pr-2 text-xs leading-relaxed text-[#64748B] ${
                          isConfirmed
                            ? "border-[#059669]/50 bg-[#ECFDF5]/45"
                            : "border-[#D97706]/50 bg-[#FFFBEB]/55"
                        } ${
                          item.quoteSpan
                            ? "cursor-pointer hover:text-[#18181B]"
                            : ""
                        }`}
                      >
                        “{item.exactQuote}”
                      </blockquote>
                    )}

                    {!isConfirmed && (
                      <div className="mt-3 rounded-lg border border-amber-200/80 bg-[#FFFBEB]/40 p-2.5">
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#D97706]">
                          Editable Clarifying Question
                        </label>
                        <input
                          type="text"
                          value={item.clarifyingQuestion}
                          onChange={(e) =>
                            onUpdate(item.id, {
                              clarifyingQuestion: e.target.value,
                            })
                          }
                          placeholder="Customize the question to send to the client..."
                          className="w-full rounded-md border border-[#E6E5E0] bg-white px-2.5 py-1.5 text-xs text-[#18181B] focus:border-[#18181B] focus:outline-none"
                        />
                      </div>
                    )}
                  </>
                )}

                {!isEditing && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {item.quoteSpan && (
                      <button
                        type="button"
                        onClick={() =>
                          onHighlight(item.quoteSpan!, variant, itemOrigin)
                        }
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          isActiveHighlight
                            ? isConfirmed
                              ? "border-emerald-400 bg-emerald-100 text-emerald-900"
                              : "border-amber-400 bg-amber-100 text-amber-900"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <Highlighter className="h-3 w-3" />
                        Highlight in Source
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => startEditing(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3 w-3" />
                      {isConfirmed ? "Edit" : "Edit Statement"}
                    </button>

                    {!isConfirmed && (
                      <button
                        type="button"
                        onClick={() => applyCrispTemplate(item)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E6E5E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#18181B] hover:bg-[#FAF9F6]"
                      >
                        <Wand2 className="h-3 w-3 text-[#64748B]" />
                        Use Crisp Template
                      </button>
                    )}

                    {isConfirmed ? (
                      <button
                        type="button"
                        onClick={() => onToggleStatus(item.id, "unclear")}
                        className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-[#FFFBEB] px-2.5 py-1 text-[11px] font-medium text-[#D97706] hover:bg-amber-100/70"
                      >
                        <ArrowDownCircle className="h-3 w-3" />
                        Move to Unclear
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onToggleStatus(item.id, "confirmed")}
                        className="inline-flex items-center gap-1 rounded-full bg-[#059669] px-3 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Approve &amp; Confirm
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E6E5E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#64748B] hover:border-rose-200 hover:bg-[#FFF1F2] hover:text-[#E11D48]"
                    >
                      <Trash2 className="h-3 w-3" />
                      {isConfirmed ? "Delete" : "Dismiss"}
                    </button>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}

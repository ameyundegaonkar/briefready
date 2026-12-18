import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckSquare,
  HelpCircle,
  Mail,
  MessageCircle,
  Pencil,
  Plus,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { buildQuestionsList, type ManagedQuestion } from "../lib/questions";
import { formatClientFollowUpMessage } from "../lib/summaryFormatter";
import type {
  CoreSlot,
  FollowUpTone,
  QuoteSpan,
  SourceOrigin,
  VerifiedBrief,
} from "../types/brief";
import type { HighlightTone } from "./InputPane";
import { SourceBadge } from "./SourceBadge";

interface QuestionsPanelProps {
  brief: VerifiedBrief;
  onHighlight?: (
    span: QuoteSpan,
    tone: HighlightTone,
    origin?: SourceOrigin,
    sourceId?: string
  ) => void;
  onUpdateQuestion: (target: {
    unclearIds: string[];
    missingSlots: CoreSlot[];
    domainCheckId?: string;
    customId?: string;
    question: string;
  }) => void;
  onToggleQuestion: (key: string) => void;
  onMoveQuestion: (
    key: string,
    direction: "up" | "down",
    orderedKeys: string[]
  ) => void;
  onAddCustomQuestion: (question: string) => void;
  onDeleteCustomQuestion: (id: string) => void;
  onNotify?: (message: string, tone?: "success" | "info" | "error") => void;
}

export function QuestionsPanel({
  brief,
  onHighlight,
  onUpdateQuestion,
  onToggleQuestion,
  onMoveQuestion,
  onAddCustomQuestion,
  onDeleteCustomQuestion,
  onNotify,
}: QuestionsPanelProps) {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftQuestion, setDraftQuestion] = useState("");
  const [newQuestion, setNewQuestion] = useState("");
  const [copiedTone, setCopiedTone] = useState<FollowUpTone | null>(null);

  const questions = buildQuestionsList(brief);
  const orderedKeys = questions.map((q) => q.key);
  const selectedCount = questions.filter((q) => q.enabled).length;

  const startEdit = (item: ManagedQuestion) => {
    setEditingKey(item.key);
    setDraftQuestion(item.question);
  };

  const saveEdit = (item: ManagedQuestion) => {
    const trimmed = draftQuestion.trim();
    if (!trimmed) return;
    onUpdateQuestion({
      unclearIds: item.unclearIds,
      missingSlots: item.missingSlots,
      domainCheckId: item.domainCheckId,
      customId: item.customId,
      question: trimmed,
    });
    setEditingKey(null);
  };

  const handleAddCustom = () => {
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    onAddCustomQuestion(trimmed);
    setNewQuestion("");
  };

  const handleCopyFollowUp = async (tone: FollowUpTone) => {
    const text = formatClientFollowUpMessage(brief, tone);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedTone(tone);
    window.setTimeout(() => setCopiedTone(null), 1800);
    onNotify?.(
      tone === "whatsapp"
        ? "WhatsApp follow-up copied to clipboard"
        : "Formal email follow-up copied to clipboard"
    );
  };

  return (
    <section className="overflow-hidden rounded-xl border border-[#DCE1E7] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE1E7] bg-[#F4F6F9]/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-[#334155]" />
          <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
            Questions to Send Client
          </h3>
          <span className="rounded-full border border-[#DCE1E7] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#334155]">
            {selectedCount}/{questions.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={selectedCount === 0}
            onClick={() => void handleCopyFollowUp("whatsapp")}
            className="inline-flex items-center gap-1 rounded-full border border-[#E6E5E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {copiedTone === "whatsapp" ? (
              <>
                <Check className="h-3 w-3 text-[#059669]" />
                Copied WhatsApp
              </>
            ) : (
              <>
                <MessageCircle className="h-3 w-3 text-[#059669]" />
                Copy WhatsApp
              </>
            )}
          </button>

          <button
            type="button"
            disabled={selectedCount === 0}
            onClick={() => void handleCopyFollowUp("formal_email")}
            className="inline-flex items-center gap-1 rounded-full border border-[#E6E5E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {copiedTone === "formal_email" ? (
              <>
                <Check className="h-3 w-3 text-[#059669]" />
                Copied Email
              </>
            ) : (
              <>
                <Mail className="h-3 w-3 text-[#64748B]" />
                Copy Email
              </>
            )}
          </button>
        </div>
      </div>

      <div className="divide-y divide-[#E6E5E0]/70">
        {questions.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-[#059669]">
            No open client questions remaining.
          </p>
        ) : (
          questions.map((item, idx) => {
            const isEditing = editingKey === item.key;

            return (
              <div
                key={item.key}
                className={`px-4 py-3.5 transition-colors ${
                  item.enabled
                    ? "hover:bg-[#FAF9F6]/60"
                    : "bg-[#FAF9F6]/80 opacity-60"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleQuestion(item.key)}
                    aria-label={
                      item.enabled
                        ? "Exclude question from client export"
                        : "Include question in client export"
                    }
                    className="mt-0.5 shrink-0 text-[#64748B] hover:text-[#18181B]"
                  >
                    {item.enabled ? (
                      <CheckSquare className="h-4 w-4 text-[#18181B]" />
                    ) : (
                      <Square className="h-4 w-4 text-zinc-400" />
                    )}
                  </button>

                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FAF9F6] font-mono text-[11px] font-medium tabular-nums text-[#64748B] ring-1 ring-[#E6E5E0]">
                    {idx + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-block rounded border border-[#E6E5E0] bg-[#FAF9F6] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                        {item.label}
                      </span>
                      {item.sourceName && (
                        <SourceBadge
                          sourceType={item.sourceType}
                          sourceName={item.sourceName}
                          showFileName={Boolean(
                            brief.sources && brief.sources.length > 1
                          )}
                          compact
                        />
                      )}
                      {item.startChar !== null &&
                        item.startChar !== undefined &&
                        item.endChar !== null &&
                        item.endChar !== undefined &&
                        onHighlight && (
                          <button
                            type="button"
                            onClick={() =>
                              onHighlight(
                                {
                                  start: item.startChar!,
                                  end: item.endChar!,
                                },
                                "unclear",
                                "initial",
                                item.sourceId
                              )
                            }
                            className="rounded-full bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums text-amber-800 hover:bg-amber-100"
                          >
                            chars {item.startChar}–{item.endChar}
                          </button>
                        )}
                    </div>

                    {isEditing ? (
                      <div className="mt-2 space-y-2">
                        <textarea
                          rows={2}
                          value={draftQuestion}
                          onChange={(e) => setDraftQuestion(e.target.value)}
                          className="w-full rounded-lg border border-[#E6E5E0] px-2.5 py-1.5 text-xs text-[#18181B] focus:border-[#18181B] focus:outline-none"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => saveEdit(item)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#18181B] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#27272A]"
                          >
                            <Check className="h-3 w-3" />
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingKey(null)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E6E5E0] bg-white px-3 py-1 text-[11px] font-medium text-[#64748B] hover:text-[#18181B]"
                          >
                            <X className="h-3 w-3" />
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p
                          className={`mt-1 text-xs leading-relaxed ${
                            item.enabled
                              ? "text-[#18181B]"
                              : "text-[#64748B] line-through"
                          }`}
                        >
                          {item.question}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              onMoveQuestion(item.key, "up", orderedKeys)
                            }
                            aria-label="Move question up"
                            className="inline-flex items-center rounded-md border border-[#E6E5E0] bg-white p-1 text-[#64748B] hover:bg-[#FAF9F6] hover:text-[#18181B] disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === questions.length - 1}
                            onClick={() =>
                              onMoveQuestion(item.key, "down", orderedKeys)
                            }
                            aria-label="Move question down"
                            className="inline-flex items-center rounded-md border border-[#E6E5E0] bg-white p-1 text-[#64748B] hover:bg-[#FAF9F6] hover:text-[#18181B] disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E6E5E0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#64748B] hover:bg-[#FAF9F6] hover:text-[#18181B]"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                          {item.customId && (
                            <button
                              type="button"
                              onClick={() =>
                                onDeleteCustomQuestion(item.customId!)
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-[#E6E5E0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#64748B] hover:border-rose-200 hover:bg-[#FFF1F2] hover:text-[#E11D48]"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="border-t border-[#E6E5E0] bg-[#FAF9F6]/60 p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddCustom();
              }
            }}
            placeholder="Add a custom question for the client..."
            className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#18181B] placeholder:text-slate-500 focus:border-[#18181B] focus:outline-none"
          />
          <button
            type="button"
            disabled={newQuestion.trim().length === 0}
            onClick={handleAddCustom}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E6E5E0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Question
          </button>
        </div>
      </div>
    </section>
  );
}

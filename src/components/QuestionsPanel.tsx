import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckSquare,
  HelpCircle,
  Pencil,
  Plus,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { buildQuestionsList, type ManagedQuestion } from "../lib/questions";
import type { CoreSlot, VerifiedBrief } from "../types/brief";

interface QuestionsPanelProps {
  brief: VerifiedBrief;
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
}

export function QuestionsPanel({
  brief,
  onUpdateQuestion,
  onToggleQuestion,
  onMoveQuestion,
  onAddCustomQuestion,
  onDeleteCustomQuestion,
}: QuestionsPanelProps) {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftQuestion, setDraftQuestion] = useState("");
  const [newQuestion, setNewQuestion] = useState("");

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

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-slate-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            Questions for the Client
          </h3>
        </div>
        <span className="rounded-full bg-slate-200 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
          {selectedCount}/{questions.length} selected
        </span>
      </div>

      <div className="divide-y divide-slate-100">
        {questions.length === 0 ? (
          <p className="px-4 py-5 text-center text-xs text-emerald-700">
            No open client questions remaining.
          </p>
        ) : (
          questions.map((item, idx) => {
            const isEditing = editingKey === item.key;

            return (
              <div
                key={item.key}
                className={`p-3.5 transition-colors ${
                  item.enabled ? "hover:bg-slate-50/60" : "bg-slate-50/70 opacity-65"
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
                    className="mt-0.5 shrink-0 text-slate-500 hover:text-indigo-600"
                  >
                    {item.enabled ? (
                      <CheckSquare className="h-4 w-4 text-indigo-600" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-400" />
                    )}
                  </button>

                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 font-mono text-[11px] font-semibold text-white">
                    {idx + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                      {item.label}
                    </span>

                    {isEditing ? (
                      <div className="mt-2 space-y-2">
                        <textarea
                          rows={2}
                          value={draftQuestion}
                          onChange={(e) => setDraftQuestion(e.target.value)}
                          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => saveEdit(item)}
                            className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-800"
                          >
                            <Check className="h-3 w-3" />
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingKey(null)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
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
                              ? "text-slate-800"
                              : "text-slate-500 line-through"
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
                            className="inline-flex items-center rounded-md border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35"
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
                            className="inline-flex items-center rounded-md border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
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
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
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

      <div className="border-t border-slate-200 bg-slate-50/50 p-3">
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
            placeholder="Add a custom follow-up question for the client..."
            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
          />
          <button
            type="button"
            disabled={newQuestion.trim().length === 0}
            onClick={handleAddCustom}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Custom Question
          </button>
        </div>
      </div>
    </section>
  );
}

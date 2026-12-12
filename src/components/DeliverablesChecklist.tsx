import { useState } from "react";
import {
  Check,
  CheckSquare,
  Highlighter,
  ListChecks,
  Pencil,
  Plus,
  Square,
  Trash2,
  X,
} from "lucide-react";
import type { DeliverableItem, QuoteSpan } from "../types/brief";
import type { HighlightTone } from "./InputPane";

interface DeliverablesChecklistProps {
  deliverables: DeliverableItem[];
  activeSpan: QuoteSpan | null;
  activeSourceOrigin?: "initial" | "reply";
  focusedCardId: string | null;
  onHighlight: (
    span: QuoteSpan,
    tone: HighlightTone,
    origin?: "initial" | "reply"
  ) => void;
  onToggleCheck: (id: string) => void;
  onEdit: (id: string, itemText: string) => void;
  onDelete: (id: string) => void;
  onAdd: (itemText: string) => void;
}

export function DeliverablesChecklist({
  deliverables,
  activeSpan,
  activeSourceOrigin = "initial",
  focusedCardId,
  onHighlight,
  onToggleCheck,
  onEdit,
  onDelete,
  onAdd,
}: DeliverablesChecklistProps) {
  const [newItemText, setNewItemText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");

  const checkedCount = deliverables.filter((d) => d.checked).length;

  const handleAdd = () => {
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setNewItemText("");
  };

  const startEdit = (item: DeliverableItem) => {
    setEditingId(item.id);
    setDraftText(item.item);
  };

  const saveEdit = (id: string) => {
    const trimmed = draftText.trim();
    if (!trimmed) return;
    onEdit(id, trimmed);
    setEditingId(null);
  };

  return (
    <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
        <div className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-emerald-600" />
          <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
            Deliverables Checklist
          </h3>
        </div>
        <span className="rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-slate-700">
          {checkedCount}/{deliverables.length} checked
        </span>
      </div>

      <div className="divide-y divide-slate-100">
        {deliverables.length === 0 ? (
          <p className="px-4 py-5 text-center text-xs text-slate-500">
            No deliverables extracted yet. Add one below if needed.
          </p>
        ) : (
          deliverables.map((item) => {
            const cardId = `deliv-${item.id}`;
            const itemOrigin = item.sourceOrigin ?? "initial";
            const isEditing = editingId === item.id;
            const isHighlighted =
              itemOrigin === activeSourceOrigin &&
              activeSpan !== null &&
              item.quoteSpan !== null &&
              activeSpan.start === item.quoteSpan.start &&
              activeSpan.end === item.quoteSpan.end;
            const isFocused = focusedCardId === cardId;

            return (
              <div
                key={item.id}
                id={`card-${cardId}`}
                className={`p-3.5 transition-all ${
                  isFocused
                    ? "animate-quote-pulse bg-blue-50/40 ring-2 ring-inset ring-blue-500/30"
                    : "hover:bg-slate-50/70"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleCheck(item.id)}
                    aria-label={
                      item.checked ? "Uncheck deliverable" : "Check deliverable"
                    }
                    className="mt-0.5 shrink-0 text-slate-600 hover:text-slate-900"
                  >
                    {item.checked ? (
                      <CheckSquare className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-400" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={draftText}
                          onChange={(e) => setDraftText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              saveEdit(item.id);
                            }
                          }}
                          className="flex-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => saveEdit(item.id)}
                            className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-1 text-[11px] font-medium text-white hover:bg-slate-800"
                          >
                            <Check className="h-3 w-3" />
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                          >
                            <X className="h-3 w-3" />
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`text-sm font-medium ${
                              item.checked
                                ? "text-slate-900"
                                : "text-slate-500 line-through"
                            }`}
                          >
                            {item.item}
                            {itemOrigin === "reply" && (
                              <span className="ml-2 inline-block rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                                From Reply
                              </span>
                            )}
                          </span>
                          {item.quoteSpan ? (
                            <button
                              type="button"
                              onClick={() =>
                                onHighlight(
                                  item.quoteSpan!,
                                  item.isQuoteVerified
                                    ? "confirmed"
                                    : "unclear",
                                  itemOrigin
                                )
                              }
                              title="Click to highlight exact character span in source"
                              className={`rounded px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums transition-colors ${
                                item.isQuoteVerified
                                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100"
                                  : "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200 hover:bg-amber-100"
                              }`}
                            >
                              chars {item.quoteSpan.start}–{item.quoteSpan.end}
                            </button>
                          ) : (
                            <span
                              className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-medium ${
                                item.isQuoteVerified
                                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                                  : "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200"
                              }`}
                            >
                              {item.verificationBadge}
                            </span>
                          )}
                        </div>

                        {item.exactQuote.trim().length > 0 && (
                          <blockquote
                            onClick={() => {
                              if (item.quoteSpan) {
                                onHighlight(
                                  item.quoteSpan,
                                  item.isQuoteVerified
                                    ? "confirmed"
                                    : "unclear",
                                  itemOrigin
                                );
                              }
                            }}
                            title={
                              item.quoteSpan
                                ? "Click to highlight in source text"
                                : undefined
                            }
                            className={`mt-1.5 border-l-2 pl-2.5 font-mono text-xs text-slate-500 ${
                              item.isQuoteVerified
                                ? "border-emerald-300"
                                : "border-amber-300"
                            } ${
                              item.quoteSpan
                                ? "cursor-pointer hover:text-slate-900"
                                : ""
                            }`}
                          >
                            “{item.exactQuote}”
                          </blockquote>
                        )}

                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {item.quoteSpan && (
                            <button
                              type="button"
                              onClick={() =>
                                onHighlight(
                                  item.quoteSpan!,
                                  item.isQuoteVerified ? "confirmed" : "unclear",
                                  itemOrigin
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                isHighlighted
                                  ? "border-emerald-400 bg-emerald-100 text-emerald-900"
                                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <Highlighter className="h-3 w-3" />
                              Highlight in Source
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(item.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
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

      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder="Add a manual deliverable item..."
            className="flex-1 rounded-md border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="button"
            disabled={newItemText.trim().length === 0}
            onClick={handleAdd}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Deliverable
          </button>
        </div>
      </div>
    </section>
  );
}

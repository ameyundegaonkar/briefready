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
import { SourceBadge } from "./SourceBadge";

interface DeliverablesChecklistProps {
  deliverables: DeliverableItem[];
  isMultiSource?: boolean;
  activeSpan: QuoteSpan | null;
  activeSourceOrigin?: "initial" | "reply";
  activeSourceId?: string | null;
  focusedCardId: string | null;
  onHighlight: (
    span: QuoteSpan,
    tone: HighlightTone,
    origin?: "initial" | "reply",
    sourceId?: string
  ) => void;
  onToggleCheck: (id: string) => void;
  onEdit: (id: string, itemText: string) => void;
  onDelete: (id: string) => void;
  onAdd: (itemText: string) => void;
}

export function DeliverablesChecklist({
  deliverables,
  isMultiSource = false,
  activeSpan,
  activeSourceOrigin = "initial",
  activeSourceId = null,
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
    <section className="overflow-hidden rounded-xl border border-[#E6E5E0] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
      <div className="flex items-center justify-between border-b border-[#E6E5E0] bg-[#FAF9F6]/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-[#059669]" />
          <h3 className="text-sm font-semibold tracking-tight text-[#18181B]">
            Deliverables Checklist
          </h3>
        </div>
        <span className="rounded-full border border-[#E6E5E0] bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#64748B]">
          {checkedCount}/{deliverables.length} checked
        </span>
      </div>

      <div className="divide-y divide-[#E6E5E0]/70">
        {deliverables.length === 0 ? (
          <p className="px-4 py-5 text-center text-xs text-[#64748B]">
            No deliverables extracted yet. Add one below if needed.
          </p>
        ) : (
          deliverables.map((item) => {
            const cardId = `deliv-${item.id}`;
            const itemOrigin = item.sourceOrigin ?? "initial";
            const isEditing = editingId === item.id;
            const matchesActiveSource =
              !isMultiSource ||
              itemOrigin === "reply" ||
              !activeSourceId ||
              !item.sourceId ||
              item.sourceId === activeSourceId;
            const isHighlighted =
              itemOrigin === activeSourceOrigin &&
              matchesActiveSource &&
              activeSpan !== null &&
              item.quoteSpan !== null &&
              activeSpan.start === item.quoteSpan.start &&
              activeSpan.end === item.quoteSpan.end;
            const isFocused = focusedCardId === cardId;

            return (
              <div
                key={item.id}
                id={`card-${cardId}`}
                className={`p-4 transition-colors ${
                  isFocused
                    ? "animate-quote-pulse bg-[#ECFDF5]/40 ring-1 ring-inset ring-[#059669]/40"
                    : "hover:bg-[#FAF9F6]/40"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleCheck(item.id)}
                    aria-label={
                      item.checked ? "Uncheck deliverable" : "Check deliverable"
                    }
                    className="mt-0.5 shrink-0 text-[#64748B] hover:text-[#18181B]"
                  >
                    {item.checked ? (
                      <CheckSquare className="h-4 w-4 text-[#059669]" />
                    ) : (
                      <Square className="h-4 w-4 text-zinc-400" />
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
                            {item.sourceName && (
                              <span className="ml-2 inline-flex align-middle">
                                <SourceBadge
                                  sourceType={item.sourceType}
                                  sourceName={item.sourceName}
                                  showFileName={isMultiSource}
                                  compact
                                />
                              </span>
                            )}
                            {itemOrigin === "reply" && (
                              <span className="ml-2 inline-block rounded border border-[#E6E5E0] bg-[#FAF9F6] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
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
                                  itemOrigin,
                                  item.sourceId
                                )
                              }
                              title="Show this item in the client message"
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                                item.isQuoteVerified
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                              }`}
                            >
                              <span>
                                {item.isQuoteVerified
                                  ? "Confirmed from message"
                                  : "Needs clearer details"}
                              </span>
                              <span className="font-mono text-[10px] font-normal tabular-nums text-slate-400">
                                chars {item.quoteSpan.start}–{item.quoteSpan.end}
                              </span>
                            </button>
                          ) : (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                item.isQuoteVerified
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-amber-50 text-amber-800"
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
                                  itemOrigin,
                                  item.sourceId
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
                                  itemOrigin,
                                  item.sourceId
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                isHighlighted
                                  ? "border-emerald-400 bg-emerald-100 text-emerald-900"
                                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <Highlighter className="h-3 w-3" />
                              Show in Message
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

      <div className="border-t border-[#E6E5E0] bg-[#FAF9F6]/60 p-3">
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
            className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#18181B] placeholder:text-slate-500 focus:border-[#18181B] focus:outline-none"
          />
          <button
            type="button"
            disabled={newItemText.trim().length === 0}
            onClick={handleAdd}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E6E5E0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Deliverable
          </button>
        </div>
      </div>
    </section>
  );
}

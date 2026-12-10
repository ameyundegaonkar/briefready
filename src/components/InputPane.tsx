import { useEffect, useMemo, useRef } from "react";
import {
  AlertCircle,
  ClipboardPaste,
  Eraser,
  Eye,
  FileText,
  Loader2,
  PencilLine,
  ScanSearch,
  X,
} from "lucide-react";
import type { QuoteSpan, VerifiedBrief } from "../types/brief";

export const MAX_INPUT_CHARS = 15_000;

export type HighlightTone = "confirmed" | "unclear";

interface GroundedSpanItem {
  cardId: string;
  span: QuoteSpan;
  tone: HighlightTone;
  label: string;
}

interface TextSegment {
  start: number;
  end: number;
  isActive: boolean;
  primary: GroundedSpanItem | null;
}

interface InputPaneProps {
  rawText: string;
  verifiedBrief: VerifiedBrief | null;
  viewMode: "edit" | "grounding";
  activeSpan: QuoteSpan | null;
  activeTone: HighlightTone;
  activeHighlightTick: number;
  isAnalyzing: boolean;
  error: string | null;
  onChangeRawText: (value: string) => void;
  onChangeViewMode: (mode: "edit" | "grounding") => void;
  onClearHighlight: () => void;
  onSelectSourceQuote: (
    cardId: string,
    span: QuoteSpan,
    tone: HighlightTone
  ) => void;
  onPasteFromClipboard: () => void;
  onClearInput: () => void;
  onAnalyze: () => void;
}

function buildSourceSegments(
  sourceText: string,
  items: GroundedSpanItem[],
  activeSpan: QuoteSpan | null
): TextSegment[] {
  const len = sourceText.length;
  if (len === 0) return [];

  const boundarySet = new Set<number>([0, len]);
  for (const item of items) {
    boundarySet.add(item.span.start);
    boundarySet.add(item.span.end);
  }
  if (
    activeSpan &&
    activeSpan.start >= 0 &&
    activeSpan.end <= len &&
    activeSpan.start < activeSpan.end
  ) {
    boundarySet.add(activeSpan.start);
    boundarySet.add(activeSpan.end);
  }

  const points = Array.from(boundarySet).sort((a, b) => a - b);
  const segments: TextSegment[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    if (start >= end) continue;

    const isActive =
      activeSpan !== null &&
      start >= activeSpan.start &&
      end <= activeSpan.end;

    const covering = items.filter(
      (item) => item.span.start <= start && item.span.end >= end
    );

    let primary: GroundedSpanItem | null = null;
    if (covering.length > 0) {
      covering.sort((a, b) => {
        const lenDiff =
          a.span.end - a.span.start - (b.span.end - b.span.start);
        if (lenDiff !== 0) return lenDiff;
        if (a.tone === b.tone) return 0;
        return a.tone === "unclear" ? -1 : 1;
      });
      primary = covering[0];
    }

    segments.push({ start, end, isActive, primary });
  }

  return segments;
}

export function InputPane({
  rawText,
  verifiedBrief,
  viewMode,
  activeSpan,
  activeTone,
  activeHighlightTick,
  isAnalyzing,
  error,
  onChangeRawText,
  onChangeViewMode,
  onClearHighlight,
  onSelectSourceQuote,
  onPasteFromClipboard,
  onClearInput,
  onAnalyze,
}: InputPaneProps) {
  const activeMarkRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (viewMode === "grounding" && activeSpan && activeMarkRef.current) {
      activeMarkRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [viewMode, activeSpan, activeHighlightTick]);

  const charCount = rawText.length;
  const isOverLimit = charCount > MAX_INPUT_CHARS;
  const isEmpty = rawText.trim().length === 0;
  const canAnalyze = !isAnalyzing && !isEmpty && !isOverLimit;

  const sourceText = verifiedBrief?.rawText ?? rawText;
  const isSourceStale =
    verifiedBrief !== null && rawText !== verifiedBrief.rawText;

  const hasValidSpan =
    activeSpan !== null &&
    activeSpan.start >= 0 &&
    activeSpan.end <= sourceText.length &&
    activeSpan.start < activeSpan.end;

  const groundedItems = useMemo<GroundedSpanItem[]>(() => {
    if (!verifiedBrief) return [];
    const len = verifiedBrief.rawText.length;
    const list: GroundedSpanItem[] = [];

    for (const req of verifiedBrief.requirements) {
      if (
        req.quoteSpan &&
        req.quoteSpan.start >= 0 &&
        req.quoteSpan.end <= len &&
        req.quoteSpan.start < req.quoteSpan.end
      ) {
        list.push({
          cardId: `req-${req.id}`,
          span: req.quoteSpan,
          tone: req.status,
          label: req.statement,
        });
      }
    }

    for (const deliv of verifiedBrief.deliverables) {
      if (
        deliv.quoteSpan &&
        deliv.quoteSpan.start >= 0 &&
        deliv.quoteSpan.end <= len &&
        deliv.quoteSpan.start < deliv.quoteSpan.end
      ) {
        list.push({
          cardId: `deliv-${deliv.id}`,
          span: deliv.quoteSpan,
          tone: "confirmed",
          label: deliv.item,
        });
      }
    }

    return list;
  }, [verifiedBrief]);

  const segments = useMemo(
    () => buildSourceSegments(sourceText, groundedItems, activeSpan),
    [sourceText, groundedItems, activeSpan]
  );

  let attachedActiveRef = false;

  return (
    <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-[84px] lg:max-h-[calc(100vh-6.5rem)]">
      {/* Pane Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">
            Client Input &amp; Source
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Input pane mode"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "edit"}
            onClick={() => onChangeViewMode("edit")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
              viewMode === "edit"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <PencilLine className="h-3.5 w-3.5" />
            Edit Raw Text
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "grounding" && verifiedBrief !== null}
            disabled={!verifiedBrief}
            onClick={() => onChangeViewMode("grounding")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
              viewMode === "grounding" && verifiedBrief
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Source Grounding View
          </button>
        </div>
      </div>

      {isSourceStale && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
          Raw text changed after extraction. Re-run{" "}
          <span className="font-semibold">Extract &amp; Verify Brief</span> to
          recompute character spans.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mx-4 mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Body */}
      <div className="flex flex-1 flex-col overflow-hidden p-4">
        {viewMode === "grounding" && verifiedBrief ? (
          <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 text-xs">
              {hasValidSpan && activeSpan ? (
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      activeTone === "confirmed"
                        ? "bg-emerald-500"
                        : "bg-amber-500"
                    }`}
                  />
                  <span className="font-mono text-[11px] font-semibold text-slate-700">
                    chars {activeSpan.start}–{activeSpan.end}
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                  <span>Click any highlighted quote to jump to its card:</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Confirmed
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-700">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    Unclear
                  </span>
                </div>
              )}

              {hasValidSpan && (
                <button
                  type="button"
                  onClick={onClearHighlight}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  <X className="h-3 w-3" />
                  Clear highlight
                </button>
              )}
            </div>

            <div className="min-h-[320px] flex-1 overflow-y-auto whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed text-slate-800 lg:min-h-0">
              {segments.map((seg) => {
                const slice = sourceText.slice(seg.start, seg.end);
                const key = `${seg.start}-${seg.end}-${
                  seg.isActive ? activeHighlightTick : "base"
                }`;

                if (seg.isActive) {
                  const shouldAttachRef = !attachedActiveRef;
                  if (shouldAttachRef) attachedActiveRef = true;

                  const activeClasses =
                    activeTone === "confirmed"
                      ? "animate-quote-pulse rounded bg-emerald-200/95 px-0.5 text-emerald-950 ring-2 ring-emerald-500"
                      : "animate-quote-pulse rounded bg-amber-200/95 px-0.5 text-amber-950 ring-2 ring-amber-500";

                  return (
                    <mark
                      key={key}
                      ref={shouldAttachRef ? activeMarkRef : undefined}
                      onClick={() => {
                        if (seg.primary) {
                          onSelectSourceQuote(
                            seg.primary.cardId,
                            seg.primary.span,
                            seg.primary.tone
                          );
                        }
                      }}
                      title={
                        seg.primary
                          ? `Jump to card: ${seg.primary.label}`
                          : undefined
                      }
                      className={`${activeClasses} ${
                        seg.primary ? "cursor-pointer" : ""
                      }`}
                    >
                      {slice}
                    </mark>
                  );
                }

                if (seg.primary) {
                  const primary = seg.primary;
                  const inlineClasses =
                    primary.tone === "confirmed"
                      ? "cursor-pointer rounded-sm border-b-2 border-emerald-400 bg-emerald-50/90 text-emerald-950 transition-colors hover:bg-emerald-100"
                      : "cursor-pointer rounded-sm border-b-2 border-amber-400 bg-amber-50/90 text-amber-950 transition-colors hover:bg-amber-100";

                  return (
                    <span
                      key={key}
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        onSelectSourceQuote(
                          primary.cardId,
                          primary.span,
                          primary.tone
                        )
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectSourceQuote(
                            primary.cardId,
                            primary.span,
                            primary.tone
                          );
                        }
                      }}
                      title={`Jump to: ${primary.label}`}
                      className={inlineClasses}
                    >
                      {slice}
                    </span>
                  );
                }

                return <span key={key}>{slice}</span>;
              })}
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                Paste client emails, WhatsApp/Slack threads, or meeting notes.
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={onPasteFromClipboard}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
                >
                  <ClipboardPaste className="h-3 w-3 text-indigo-600" />
                  Paste from Clipboard
                </button>
                <button
                  type="button"
                  disabled={isAnalyzing || rawText.length === 0}
                  onClick={onClearInput}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
                >
                  <Eraser className="h-3 w-3" />
                  Clear
                </button>
              </div>
            </div>

            <textarea
              value={rawText}
              onChange={(e) => onChangeRawText(e.target.value)}
              placeholder="Paste raw client messages or discovery call notes here—or click a sample preset in the top bar..."
              className="min-h-[320px] w-full flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 font-mono text-xs leading-relaxed text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 lg:min-h-[380px] lg:resize-none"
            />
          </div>
        )}
      </div>

      {/* Footer CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
        <span
          className={`font-mono text-xs font-medium ${
            isOverLimit ? "text-rose-600" : "text-slate-500"
          }`}
        >
          {charCount.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()}
        </span>

        <button
          type="button"
          disabled={!canAnalyze}
          onClick={onAnalyze}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-indigo-300" />
              Analyzing &amp; Verifying...
            </>
          ) : (
            <>
              <ScanSearch className="h-4 w-4 text-emerald-400" />
              Extract &amp; Verify Brief
            </>
          )}
        </button>
      </div>
    </section>
  );
}

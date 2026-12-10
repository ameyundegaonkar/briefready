import { useEffect, useRef } from "react";
import {
  AlertCircle,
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

interface InputPaneProps {
  rawText: string;
  verifiedBrief: VerifiedBrief | null;
  viewMode: "edit" | "grounding";
  activeSpan: QuoteSpan | null;
  activeTone: HighlightTone;
  isAnalyzing: boolean;
  error: string | null;
  onChangeRawText: (value: string) => void;
  onChangeViewMode: (mode: "edit" | "grounding") => void;
  onClearHighlight: () => void;
  onAnalyze: () => void;
}

export function InputPane({
  rawText,
  verifiedBrief,
  viewMode,
  activeSpan,
  activeTone,
  isAnalyzing,
  error,
  onChangeRawText,
  onChangeViewMode,
  onClearHighlight,
  onAnalyze,
}: InputPaneProps) {
  const markRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (viewMode === "grounding" && activeSpan && markRef.current) {
      markRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [viewMode, activeSpan]);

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

  const markStyle =
    activeTone === "confirmed"
      ? "rounded bg-emerald-200/90 px-0.5 text-emerald-950 ring-2 ring-emerald-400"
      : "rounded bg-amber-200/90 px-0.5 text-amber-950 ring-2 ring-amber-400";

  return (
    <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">
            Raw Client Request
          </h2>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => onChangeViewMode("edit")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              viewMode === "edit"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <PencilLine className="h-3.5 w-3.5" />
            Edit Input
          </button>
          <button
            type="button"
            disabled={!verifiedBrief}
            onClick={() => onChangeViewMode("grounding")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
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
          Raw text was modified after extraction. Click{" "}
          <span className="font-semibold">Extract & Verify Brief</span> to
          re-verify quotes.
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

      <div className="flex flex-1 flex-col overflow-hidden p-4">
        {viewMode === "grounding" && verifiedBrief ? (
          <div className="flex flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2 text-xs">
              {hasValidSpan && activeSpan ? (
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      activeTone === "confirmed"
                        ? "bg-emerald-500"
                        : "bg-amber-500"
                    }`}
                  />
                  <span className="font-medium text-slate-700">
                    Highlighting chars {activeSpan.start}–{activeSpan.end}
                  </span>
                </div>
              ) : (
                <span className="text-slate-500">
                  Click any quote card on the right to highlight its exact
                  source span.
                </span>
              )}

              {hasValidSpan && (
                <button
                  type="button"
                  onClick={onClearHighlight}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  <X className="h-3 w-3" />
                  Clear
                </button>
              )}
            </div>

            <div className="min-h-[300px] flex-1 overflow-y-auto whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed text-slate-800 lg:min-h-0">
              {hasValidSpan && activeSpan ? (
                <>
                  <span>{sourceText.slice(0, activeSpan.start)}</span>
                  <mark ref={markRef} className={markStyle}>
                    {sourceText.slice(activeSpan.start, activeSpan.end)}
                  </mark>
                  <span>{sourceText.slice(activeSpan.end)}</span>
                </>
              ) : (
                sourceText
              )}
            </div>
          </div>
        ) : (
          <textarea
            value={rawText}
            onChange={(e) => onChangeRawText(e.target.value)}
            placeholder="Paste messy client emails, WhatsApp/Slack messages, or raw discovery call notes here—or pick a sample preset above..."
            className="min-h-[320px] w-full flex-1 resize-y rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 font-mono text-xs leading-relaxed text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 lg:min-h-[380px] lg:resize-none"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
        <span
          className={`text-xs font-medium ${
            isOverLimit ? "text-rose-600" : "text-slate-500"
          }`}
        >
          {charCount.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()} chars
        </span>

        <button
          type="button"
          disabled={!canAnalyze}
          onClick={onAnalyze}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing & Verifying...
            </>
          ) : (
            <>
              <ScanSearch className="h-4 w-4 text-emerald-400" />
              Extract & Verify Brief
            </>
          )}
        </button>
      </div>
    </section>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  ClipboardPaste,
  Eraser,
  FileText,
  FileUp,
  Highlighter,
  Info,
  Loader2,
  PencilLine,
  ScanSearch,
  Scissors,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { normalizeLineEndings, parseBriefFile } from "../lib/fileParsers";
import { MAX_BRIEF_CHARS } from "../lib/inputGuard";
import { SAMPLE_PRESETS, type SamplePreset } from "../lib/presets";
import type { QuoteSpan, SourceOrigin, VerifiedBrief } from "../types/brief";

export const MAX_INPUT_CHARS = MAX_BRIEF_CHARS;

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
  replyText: string | null;
  verifiedBrief: VerifiedBrief | null;
  viewMode: "edit" | "grounding";
  activeSourceOrigin: SourceOrigin;
  activeSpan: QuoteSpan | null;
  activeTone: HighlightTone;
  activeHighlightTick: number;
  isAnalyzing: boolean;
  error: string | null;
  preflightNotice: string | null;
  onChangeRawText: (value: string) => void;
  onChangeViewMode: (mode: "edit" | "grounding") => void;
  onChangeSourceOrigin: (origin: SourceOrigin) => void;
  onClearHighlight: () => void;
  onSelectSourceQuote: (
    cardId: string,
    span: QuoteSpan,
    tone: HighlightTone,
    origin: SourceOrigin
  ) => void;
  onSelectPreset: (preset: SamplePreset) => void;
  onPasteFromClipboard: () => void;
  onClearInput: () => void;
  onTrimToLimit: () => void;
  onDismissPreflightNotice: () => void;
  onNotify: (message: string, tone?: "success" | "info" | "error") => void;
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
  replyText,
  verifiedBrief,
  viewMode,
  activeSourceOrigin,
  activeSpan,
  activeTone,
  activeHighlightTick,
  isAnalyzing,
  error,
  preflightNotice,
  onChangeRawText,
  onChangeViewMode,
  onChangeSourceOrigin,
  onClearHighlight,
  onSelectSourceQuote,
  onSelectPreset,
  onPasteFromClipboard,
  onClearInput,
  onTrimToLimit,
  onDismissPreflightNotice,
  onNotify,
  onAnalyze,
}: InputPaneProps) {
  const activeMarkRef = useRef<HTMLElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const sampleMenuRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const focusTextareaOnEditRef = useRef(false);

  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [isSampleMenuOpen, setIsSampleMenuOpen] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSampleMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        sampleMenuRef.current &&
        !sampleMenuRef.current.contains(e.target as Node)
      ) {
        setIsSampleMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsSampleMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isSampleMenuOpen]);

  useEffect(() => {
    if (viewMode === "grounding" && activeSpan && activeMarkRef.current) {
      activeMarkRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [viewMode, activeSpan, activeHighlightTick, activeSourceOrigin]);

  useEffect(() => {
    if (viewMode === "edit" && focusTextareaOnEditRef.current) {
      focusTextareaOnEditRef.current = false;
      textareaRef.current?.focus();
    }
  }, [viewMode]);

  useEffect(() => {
    if (verifiedBrief) {
      setNoticeDismissed(false);
    }
  }, [verifiedBrief]);

  const handleDoubleClickToEdit = () => {
    focusTextareaOnEditRef.current = true;
    onChangeViewMode("edit");
  };

  const handleFileUpload = async (file: File) => {
    setFileError(null);
    setIsParsingFile(true);
    try {
      const parsed = await parseBriefFile(file);
      onChangeRawText(parsed.text);
      onChangeViewMode("edit");
      setUploadedFileName(parsed.fileName);
      onNotify(`Loaded ${parsed.fileName} (${parsed.fileType.toUpperCase()})`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to read uploaded file.";
      setFileError(msg);
    } finally {
      setIsParsingFile(false);
    }
  };

  const charCount = rawText.length;
  const wordCount = rawText.trim() ? rawText.trim().split(/\s+/).length : 0;
  const isOverLimit = charCount > MAX_INPUT_CHARS;
  const isEmpty = rawText.trim().length === 0;
  const canAnalyze = !isAnalyzing && !isParsingFile && !isEmpty && !isOverLimit;

  const isViewingReply =
    activeSourceOrigin === "reply" && replyText !== null && replyText.length > 0;
  const sourceText = isViewingReply
    ? replyText
    : (verifiedBrief?.rawText ?? rawText);
  const isSourceStale =
    !isViewingReply &&
    verifiedBrief !== null &&
    rawText !== verifiedBrief.rawText;

  const hasValidSpan =
    activeSpan !== null &&
    activeSpan.start >= 0 &&
    activeSpan.end <= sourceText.length &&
    activeSpan.start < activeSpan.end;

  const groundedItems = useMemo<GroundedSpanItem[]>(() => {
    if (!verifiedBrief) return [];
    const len = sourceText.length;
    const list: GroundedSpanItem[] = [];

    for (const req of verifiedBrief.requirements) {
      const reqOrigin: SourceOrigin = req.sourceOrigin ?? "initial";
      if (reqOrigin !== activeSourceOrigin) continue;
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
      const delivOrigin: SourceOrigin = deliv.sourceOrigin ?? "initial";
      if (delivOrigin !== activeSourceOrigin) continue;
      if (
        deliv.quoteSpan &&
        deliv.quoteSpan.start >= 0 &&
        deliv.quoteSpan.end <= len &&
        deliv.quoteSpan.start < deliv.quoteSpan.end
      ) {
        list.push({
          cardId: `deliv-${deliv.id}`,
          span: deliv.quoteSpan,
          tone: deliv.isQuoteVerified ? "confirmed" : "unclear",
          label: deliv.item,
        });
      }
    }

    return list;
  }, [verifiedBrief, sourceText, activeSourceOrigin]);

  const verifiedQuotesCount = useMemo(() => {
    if (!verifiedBrief) return 0;
    const reqCount = verifiedBrief.requirements.filter(
      (r) => r.quoteSpan !== null
    ).length;
    const delivCount = verifiedBrief.deliverables.filter(
      (d) => d.quoteSpan !== null
    ).length;
    return reqCount + delivCount;
  }, [verifiedBrief]);

  const segments = useMemo(
    () => buildSourceSegments(sourceText, groundedItems, activeSpan),
    [sourceText, groundedItems, activeSpan]
  );

  let attachedActiveRef = false;

  return (
    <section
      data-tour="left-pane"
      className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white shadow-sm lg:sticky lg:top-[80px] lg:max-h-[calc(100vh-6rem)]"
    >
      {/* Top Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">
            Client Brief Input
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Editor and source grounding mode"
          data-tour="grounding-toggle"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-100/90 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "edit"}
            onClick={() => onChangeViewMode("edit")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
              viewMode === "edit"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <PencilLine className="h-3.5 w-3.5" />
            Edit Brief Text
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "grounding" && verifiedBrief !== null}
            disabled={!verifiedBrief}
            onClick={() => onChangeViewMode("grounding")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
              viewMode === "grounding" && verifiedBrief
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Highlighter className="h-3.5 w-3.5 text-emerald-600" />
            <span>Source Grounding</span>
            {verifiedBrief && (
              <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
                {verifiedQuotesCount} verified quotes
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Document Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-4 py-2">
        <span className="text-[11px] font-medium text-slate-500">
          {uploadedFileName
            ? `Loaded: ${uploadedFileName}`
            : isEmpty
              ? "Paste text, drop .txt/.eml/.pdf, or pick a starter card"
              : "Client source text ready for extraction"}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={isAnalyzing || isParsingFile}
            onClick={onPasteFromClipboard}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
          >
            <ClipboardPaste className="h-3 w-3 text-indigo-600" />
            Paste
          </button>
          <button
            type="button"
            disabled={isAnalyzing || rawText.length === 0}
            onClick={() => {
              setUploadedFileName(null);
              setFileError(null);
              onClearInput();
            }}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
          >
            <Eraser className="h-3 w-3" />
            Clear
          </button>

          {!isEmpty && (
            <div ref={sampleMenuRef} className="relative">
              <button
                type="button"
                disabled={isAnalyzing}
                aria-expanded={isSampleMenuOpen}
                aria-haspopup="menu"
                onClick={() => setIsSampleMenuOpen((open) => !open)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 disabled:opacity-40"
              >
                <Sparkles className="h-3 w-3 text-indigo-600" />
                Load Sample
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>

              {isSampleMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-20 mt-1.5 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
                >
                  {SAMPLE_PRESETS.map((preset) => {
                    const isActive = rawText === preset.rawText;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setUploadedFileName(null);
                          setFileError(null);
                          onSelectPreset(preset);
                          setIsSampleMenuOpen(false);
                        }}
                        className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                          isActive
                            ? "bg-indigo-50/80 text-indigo-950"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold">
                            {preset.label}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {preset.sourceType}
                          </div>
                        </div>
                        {isActive && (
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {isSourceStale && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
          Brief text edited after extraction. Re-run{" "}
          <span className="font-semibold">Extract &amp; Verify Brief</span> to
          refresh character spans.
        </div>
      )}

      {(error || fileError) && (
        <div
          role="alert"
          className="mx-4 mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{fileError ?? error}</span>
        </div>
      )}

      {preflightNotice && (
        <div
          role="status"
          className="mx-4 mt-3 flex items-start justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{preflightNotice}</span>
          </div>
          <button
            type="button"
            onClick={onDismissPreflightNotice}
            aria-label="Dismiss input notice"
            className="rounded p-0.5 text-amber-600 hover:bg-amber-100 hover:text-amber-900"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Document Surface */}
      <div className="flex flex-1 flex-col gap-2.5 overflow-hidden p-4">
        {/* Multi-Format File Dropzone (Edit Mode) */}
        {viewMode === "edit" && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingOver(true);
            }}
            onDragLeave={() => setIsDraggingOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingOver(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFileUpload(file);
            }}
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed px-3 py-2 text-xs transition-colors ${
              isDraggingOver
                ? "border-indigo-500 bg-indigo-50/70"
                : "border-slate-300 bg-slate-50/60 hover:border-slate-400"
            }`}
          >
            <div className="flex items-center gap-2 text-[11px] text-slate-600">
              {isParsingFile ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
              ) : (
                <FileUp className="h-3.5 w-3.5 text-indigo-600" />
              )}
              <span>
                {isParsingFile
                  ? "Extracting text from file..."
                  : "Drop .txt, .eml, or .pdf brief here"}
              </span>
            </div>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.eml,.pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileUpload(file);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                disabled={isAnalyzing || isParsingFile}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <Upload className="h-3 w-3 text-indigo-600" />
                Upload File
              </button>
            </div>
          </div>
        )}

        {viewMode === "grounding" && verifiedBrief ? (
          <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)]">
            {/* Source Document Switcher when Client Reply exists */}
            {replyText !== null && (
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1.5">
                <span className="text-[11px] font-medium text-slate-500">
                  Source Document:
                </span>
                <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => onChangeSourceOrigin("initial")}
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                      activeSourceOrigin === "initial"
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Original Brief
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSourceOrigin("reply")}
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                      activeSourceOrigin === "reply"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Client Reply (v2)
                  </button>
                </div>
              </div>
            )}

            {/* Dismissible subtle Source Grounding notice */}
            {!noticeDismissed && (
              <div className="flex items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50/60 px-3 py-1.5 text-[11px] text-indigo-900">
                <div className="flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  <span>
                    Showing verified quotes highlighted in source.{" "}
                    <strong className="font-semibold">Double-click text</strong>{" "}
                    or switch to{" "}
                    <button
                      type="button"
                      onClick={handleDoubleClickToEdit}
                      className="font-semibold underline decoration-indigo-300 underline-offset-2 hover:text-indigo-700"
                    >
                      Edit Brief Text
                    </button>{" "}
                    to make changes.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setNoticeDismissed(true)}
                  aria-label="Dismiss notice"
                  className="rounded p-0.5 text-indigo-500 hover:bg-indigo-100 hover:text-indigo-800"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Span Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/60 px-3 py-1.5 text-xs">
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
                  <span>Click any highlight to jump to its card:</span>
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Confirmed
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    Unclear
                  </span>
                </div>
              )}

              {hasValidSpan && (
                <button
                  type="button"
                  onClick={onClearHighlight}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-slate-200/70 hover:text-slate-800"
                >
                  <X className="h-3 w-3" />
                  Clear highlight
                </button>
              )}
            </div>

            {/* Interactive Source Grounding Canvas (Double-click returns to Edit) */}
            <div
              onDoubleClick={handleDoubleClickToEdit}
              title="Double-click anywhere to return to Edit Brief Text"
              className="min-h-[300px] flex-1 cursor-text overflow-y-auto whitespace-pre-wrap break-words p-4 font-mono text-xs leading-relaxed text-slate-800 lg:min-h-0"
            >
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
                            seg.primary.tone,
                            activeSourceOrigin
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
                          primary.tone,
                          activeSourceOrigin
                        )
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectSourceQuote(
                            primary.cardId,
                            primary.span,
                            primary.tone,
                            activeSourceOrigin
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
          <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/15">
            <textarea
              ref={textareaRef}
              value={rawText}
              onChange={(e) =>
                onChangeRawText(normalizeLineEndings(e.target.value))
              }
              placeholder="Paste raw client emails, WhatsApp/Slack messages, or discovery call notes here—or pick one of the starter briefs below..."
              className="min-h-[220px] w-full flex-1 resize-y bg-white p-4 font-mono text-xs leading-relaxed text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:outline-none lg:min-h-[260px] lg:resize-none"
            />

            {/* Empty-Canvas Starter Cards */}
            {isEmpty && (
              <div className="border-t border-slate-100 bg-slate-50/70 p-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Quick-Start Client Brief Examples
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {SAMPLE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => {
                        setUploadedFileName(null);
                        setFileError(null);
                        onSelectPreset(preset);
                      }}
                      className="group flex flex-col items-start rounded-lg border border-slate-200 bg-white p-2.5 text-left transition-all hover:border-indigo-300 hover:bg-indigo-50/30 hover:shadow-xs"
                    >
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 group-hover:bg-indigo-100 group-hover:text-indigo-700">
                        {preset.sourceType}
                      </span>
                      <span className="mt-1.5 text-xs font-semibold text-slate-900">
                        {preset.label}
                      </span>
                      <span className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500">
                        {preset.description}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Document Footer Bar & Primary CTA */}
      <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px]">
          <span
            className={`font-mono font-medium ${
              isOverLimit ? "text-rose-600" : "text-slate-600"
            }`}
          >
            {charCount.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()} chars
          </span>

          {isOverLimit && (
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onTrimToLimit}
              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 transition-colors hover:bg-rose-100"
            >
              <Scissors className="h-3 w-3" />
              Trim to {MAX_INPUT_CHARS.toLocaleString()} chars
            </button>
          )}

          <span className="text-slate-300">•</span>
          <span className="font-mono text-slate-500">
            {wordCount.toLocaleString()} {wordCount === 1 ? "word" : "words"}
          </span>
          <span className="hidden text-slate-300 sm:inline">•</span>
          <span className="hidden items-center gap-1.5 text-slate-500 sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Deterministic Offset Check Active
          </span>
        </div>

        <button
          type="button"
          data-tour="analyze-cta"
          disabled={!canAnalyze}
          onClick={onAnalyze}
          title={
            isOverLimit
              ? `Trim input to ${MAX_INPUT_CHARS.toLocaleString()} characters or fewer before extracting`
              : isEmpty
                ? "Paste client notes or select a sample brief first"
                : undefined
          }
          className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 sm:ml-auto sm:w-auto"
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

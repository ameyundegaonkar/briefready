import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
  Eraser,
  FileUp,
  Highlighter,
  Loader2,
  PencilLine,
  Scissors,
  ScanSearch,
  Upload,
  X,
} from "lucide-react";
import { normalizeLineEndings, parseBriefFile } from "../lib/fileParsers";
import { MAX_BRIEF_CHARS } from "../lib/inputGuard";
import { WORKSPACE_SCENARIOS, type SamplePreset } from "../lib/presets";
import type { QuoteSpan, SourceOrigin, VerifiedBrief } from "../types/brief";

export const MAX_INPUT_CHARS = MAX_BRIEF_CHARS;

export type HighlightTone = "confirmed" | "unclear";

const SCENARIO_DISPLAY_LABELS: Record<string, string> = {
  "b2b-saas-mvp": "1. B2B SaaS MVP",
  "hinglish-mobile-app": "2. FitPulse App",
  "multi-stakeholder-thread": "3. Kaveri Launch",
  "dental-website": "4. Dental Website",
  "ops-sync-bot": "5. Ops Sync Bot",
};

const INLINE_STAGES = [
  "1. Reading message",
  "2. Checking exact quotes",
  "3. Finding missing details",
] as const;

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
  samplePulseTick?: number;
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
  samplePulseTick = 0,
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const focusTextareaOnEditRef = useRef(false);

  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [inlineStageIndex, setInlineStageIndex] = useState(0);
  const [isAnalyzePulsing, setIsAnalyzePulsing] = useState(false);

  useEffect(() => {
    if (samplePulseTick === 0) return;
    setIsAnalyzePulsing(true);
    const timer = window.setTimeout(() => {
      setIsAnalyzePulsing(false);
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [samplePulseTick]);

  useEffect(() => {
    if (!isAnalyzing) {
      setInlineStageIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setInlineStageIndex((prev) =>
        prev < INLINE_STAGES.length - 1 ? prev + 1 : prev
      );
    }, 900);
    return () => window.clearInterval(timer);
  }, [isAnalyzing]);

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

  const handleReturnToEdit = () => {
    focusTextareaOnEditRef.current = true;
    onChangeViewMode("edit");
  };

  const handleFileUpload = async (file: File) => {
    if (isAnalyzing) return;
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
      onDragOver={(e) => {
        e.preventDefault();
        if (!isAnalyzing) setIsDraggingOver(true);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        if (isAnalyzing) return;
        const file = e.dataTransfer.files?.[0];
        if (file) void handleFileUpload(file);
      }}
      className={`flex flex-col rounded-xl border bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-colors lg:sticky lg:top-[76px] lg:min-h-[620px] lg:max-h-[calc(100vh-5.75rem)] ${
        isDraggingOver ? "border-[#0F172A] ring-1 ring-[#0F172A]" : "border-[#DCE1E7]"
      }`}
    >
      {/* Card Header + Sample Scenarios + File Dropzone */}
      <div className="space-y-3 border-b border-[#DCE1E7] px-4 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-[#0F172A]">
              Client Message or Notes
            </h2>
            {uploadedFileName && (
              <span className="max-w-[140px] truncate rounded border border-[#DCE1E7] bg-[#F4F6F9] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#334155]">
                {uploadedFileName}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={isAnalyzing || isParsingFile}
              onClick={onPasteFromClipboard}
              title="Paste raw client text from clipboard"
              className="inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F172A] transition-colors hover:bg-[#F4F6F9] disabled:opacity-45"
            >
              <ClipboardPaste className="h-3 w-3 text-[#334155]" />
              <span>Paste</span>
            </button>

            <button
              type="button"
              disabled={isAnalyzing || rawText.length === 0}
              onClick={() => {
                setUploadedFileName(null);
                setFileError(null);
                onClearInput();
              }}
              title="Clear current brief and start fresh"
              className="inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#334155] transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Eraser className="h-3 w-3" />
              <span>Clear / Start Over</span>
            </button>

            {verifiedBrief && (
              <div
                role="tablist"
                aria-label="Edit or view message quotes"
                className="inline-flex rounded-full border border-[#DCE1E7] bg-[#F4F6F9] p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === "edit"}
                  onClick={() => onChangeViewMode("edit")}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    viewMode === "edit"
                      ? "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
                      : "text-[#334155] hover:text-[#0F172A]"
                  }`}
                >
                  <PencilLine className="h-3 w-3" />
                  Edit
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === "grounding"}
                  onClick={() => onChangeViewMode("grounding")}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    viewMode === "grounding"
                      ? "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
                      : "text-[#334155] hover:text-[#0F172A]"
                  }`}
                >
                  <Highlighter className="h-3 w-3 text-emerald-600" />
                  <span>Message Quotes</span>
                  <span className="font-mono text-[10px] tabular-nums text-emerald-700">
                    {verifiedQuotesCount}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sample Buttons Bar (5 scenarios — fills text box only) */}
        <div className="space-y-3">
          <div data-tour="samples" className="space-y-1.5 rounded-lg">
            <p className="text-[11px] font-semibold text-[#334155]">
              Try a sample message:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {WORKSPACE_SCENARIOS.map((preset) => {
                const isActive = rawText === preset.rawText;
                const displayLabel =
                  SCENARIO_DISPLAY_LABELS[preset.id] ?? preset.label;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isAnalyzing || isParsingFile}
                    onClick={() => {
                      if (isAnalyzing || isParsingFile) return;
                      setUploadedFileName(null);
                      setFileError(null);
                      onSelectPreset(preset);
                    }}
                    title={preset.description}
                    className={`rounded-lg border px-2.5 py-1 text-left text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                      isActive
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-[#DCE1E7] bg-[#F4F6F9] text-[#0F172A] hover:border-slate-400 hover:bg-white"
                    }`}
                  >
                    {displayLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Explicit File Upload Dropzone */}
          <div
            data-tour="dropzone"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-slate-400 bg-[#F4F6F9] px-3 py-2"
          >
            <div className="flex min-w-0 items-start gap-2">
              {isParsingFile ? (
                <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-[#0F172A]" />
              ) : (
                <FileUp className="mt-0.5 h-4 w-4 shrink-0 text-[#334155]" />
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#0F172A]">
                  Upload a Message or Brief (.txt, .eml, or .pdf)
                </p>
                <p className="text-[11px] text-[#334155]">
                  {isParsingFile
                    ? "Reading text from your file..."
                    : "Drag & drop an email, chat export, or PDF here—or click Browse File."}
                </p>
              </div>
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
                title="Browse for a .txt, .eml, or .pdf file"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-white px-3 py-1 text-[11px] font-semibold text-[#0F172A] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Upload className="h-3 w-3 text-[#334155]" />
                <span>Browse File</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {isSourceStale && (
        <div className="border-b border-amber-200/80 bg-[#FFFBEB] px-4 py-2 text-xs text-[#D97706]">
          You edited the message. Click{" "}
          <span className="font-semibold">Extract Project Brief</span> to
          update the details.
        </div>
      )}

      {(error || fileError) && (
        <div
          role="alert"
          className="mx-4 mt-3 flex items-start gap-2 rounded-lg border border-rose-200/80 bg-[#FFF1F2] p-3 text-xs text-[#E11D48]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{fileError ?? error}</span>
        </div>
      )}

      {preflightNotice && (
        <div
          role="status"
          className="mx-4 mt-3 flex items-start justify-between gap-2 rounded-lg border border-amber-200/80 bg-[#FFFBEB] p-3 text-xs text-[#D97706]"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{preflightNotice}</span>
          </div>
          <button
            type="button"
            onClick={onDismissPreflightNotice}
            aria-label="Dismiss input notice"
            className="rounded p-0.5 hover:bg-amber-100/70"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Distraction-Free Document Canvas */}
      <div className="flex flex-1 flex-col overflow-hidden p-4">
        {viewMode === "grounding" && verifiedBrief ? (
          <div className="flex flex-1 flex-col overflow-hidden rounded-lg border border-[#E6E5E0] bg-[#FAF9F6]/50">
            {/* Switch between Original Brief & Reply when synced */}
            {replyText !== null && (
              <div className="flex items-center justify-between gap-2 border-b border-[#E6E5E0] bg-white px-3 py-1.5">
                <span className="text-[11px] font-medium text-[#64748B]">
                  Document
                </span>
                <div className="inline-flex rounded-full border border-[#E6E5E0] bg-[#FAF9F6] p-0.5">
                  <button
                    type="button"
                    onClick={() => onChangeSourceOrigin("initial")}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      activeSourceOrigin === "initial"
                        ? "bg-[#18181B] text-white"
                        : "text-[#64748B] hover:text-[#18181B]"
                    }`}
                  >
                    Original Brief
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSourceOrigin("reply")}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      activeSourceOrigin === "reply"
                        ? "bg-[#18181B] text-white"
                        : "text-[#64748B] hover:text-[#18181B]"
                    }`}
                  >
                    Client Reply
                  </button>
                </div>
              </div>
            )}

            {/* Span Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E5E0] bg-white px-3 py-1.5 text-[11px]">
              {hasValidSpan && activeSpan ? (
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      activeTone === "confirmed"
                        ? "bg-[#059669]"
                        : "bg-[#D97706]"
                    }`}
                  />
                  <span className="font-mono font-medium tabular-nums text-[#18181B]">
                    chars {activeSpan.start}–{activeSpan.end}
                  </span>
                </div>
              ) : (
                <span className="text-[#64748B]">
                  Click any highlight to jump to its card · double-click text to
                  edit
                </span>
              )}

              {hasValidSpan && (
                <button
                  type="button"
                  onClick={onClearHighlight}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#64748B] hover:bg-[#FAF9F6] hover:text-[#18181B]"
                >
                  <X className="h-3 w-3" />
                  Clear
                </button>
              )}
            </div>

            {/* Google-Docs-Style Inline Quote Highlighting */}
            <div
              onDoubleClick={handleReturnToEdit}
              title="Double-click to edit source text"
              className="min-h-[300px] flex-1 cursor-text overflow-y-auto whitespace-pre-wrap break-words bg-white p-4 text-[13px] leading-relaxed text-[#18181B] lg:min-h-[340px]"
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
                      ? "animate-quote-pulse rounded-xs bg-[#ECFDF5] px-0.5 text-[#18181B] ring-1 ring-[#059669]"
                      : "animate-quote-pulse rounded-xs bg-[#FFFBEB] px-0.5 text-[#18181B] ring-1 ring-[#D97706]";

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
                      ? "cursor-pointer rounded-xs border-b border-[#059669]/50 bg-[#ECFDF5] text-[#18181B] transition-colors hover:bg-emerald-100/80"
                      : "cursor-pointer rounded-xs border-b border-[#D97706]/50 bg-[#FFFBEB] text-[#18181B] transition-colors hover:bg-amber-100/80";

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
          <textarea
            ref={textareaRef}
            value={rawText}
            disabled={isAnalyzing}
            onChange={(e) =>
              onChangeRawText(normalizeLineEndings(e.target.value))
            }
            placeholder="Paste a client email, WhatsApp/Slack thread, or call notes here—or try one of the sample messages above..."
            className="min-h-[300px] w-full flex-1 resize-y rounded-lg border border-[#CBD5E1] bg-white p-4 text-[13px] leading-relaxed text-[#0F172A] placeholder:text-slate-500 focus:border-[#0F172A] focus:outline-none disabled:bg-[#F4F6F9] disabled:text-slate-600 lg:min-h-[380px] lg:resize-none"
          />
        )}
      </div>

      {/* Calm Footer + Inline 3-Step Status Indicator + Pill CTA */}
      <div className="space-y-2.5 border-t border-[#E6E5E0] bg-[#FAF9F6]/70 px-4 py-3">
        {isAnalyzing && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E6E5E0] bg-white px-3 py-2 text-[11px]"
          >
            {INLINE_STAGES.map((stageLabel, idx) => {
              const isDone = idx < inlineStageIndex;
              const isCurrent = idx === inlineStageIndex;
              return (
                <span
                  key={stageLabel}
                  className={`inline-flex items-center gap-1.5 ${
                    isDone
                      ? "font-medium text-[#059669]"
                      : isCurrent
                        ? "font-semibold text-[#18181B]"
                        : "text-[#64748B]/60"
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="h-3 w-3 text-[#059669]" />
                  ) : isCurrent ? (
                    <Loader2 className="h-3 w-3 animate-spin text-[#18181B]" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />
                  )}
                  <span>{stageLabel}</span>
                </span>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span
              className={`font-mono tabular-nums ${
                isOverLimit ? "font-semibold text-[#E11D48]" : "text-[#3F3F46]"
              }`}
            >
              {charCount.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()}{" "}
              chars
            </span>
            <span className="text-[#D4D3CE]">·</span>
            <span className="font-mono tabular-nums text-[#3F3F46]">
              {wordCount.toLocaleString()} {wordCount === 1 ? "word" : "words"}
            </span>
            <span className="text-[#D4D3CE]">·</span>
            <span className="font-mono text-[10px] text-[#52525B]">
              .txt · .eml · .pdf
            </span>

            {isOverLimit && (
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onTrimToLimit}
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-[#FFF1F2] px-2 py-0.5 text-[11px] font-medium text-[#E11D48] hover:bg-rose-100/70"
              >
                <Scissors className="h-3 w-3" />
                Trim to limit
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          data-tour="analyze-btn"
          disabled={!canAnalyze}
          onClick={onAnalyze}
          title="Organize this message into a clear project brief backed by exact quotes"
          className={`inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white transition-all hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 ${
            isAnalyzePulsing && canAnalyze
              ? "animate-pulse ring-2 ring-emerald-500 ring-offset-2 ring-offset-white"
              : ""
          }`}
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Extracting Project Brief...
            </>
          ) : (
            <>
              <ScanSearch className="h-4 w-4" />
              Extract Project Brief
            </>
          )}
        </button>

        <p className="text-center text-[10px] font-medium text-[#334155]">
          Backed by exact quotes · Reply updates · Client approval link
        </p>
      </div>
    </section>
  );
}

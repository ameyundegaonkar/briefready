import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
  Eraser,
  FileUp,
  Highlighter,
  Layers,
  Loader2,
  PencilLine,
  Plus,
  Scissors,
  ScanSearch,
  Upload,
  X,
} from "lucide-react";
import {
  inferSourceTypeFromFile,
  normalizeLineEndings,
  parseBriefFile,
  parseBriefFiles,
} from "../lib/fileParsers";
import { MAX_BRIEF_CHARS } from "../lib/inputGuard";
import {
  MULTI_DOC_CONFLICT_PRESET,
  WORKSPACE_SCENARIOS,
  type SamplePreset,
} from "../lib/presets";
import {
  DISCOVERY_SOURCE_TYPE_LABELS,
  type DiscoverySource,
  type DiscoverySourceType,
  type QuoteSpan,
  type SourceOrigin,
  type VerifiedBrief,
} from "../types/brief";
import { getSourceBadgeStyle, SourceBadge } from "./SourceBadge";

export const MAX_INPUT_CHARS = MAX_BRIEF_CHARS;
export const MAX_MULTI_SOURCE_CHARS = 30000;

export type HighlightTone = "confirmed" | "unclear";

const SCENARIO_DISPLAY_LABELS: Record<string, string> = {
  "b2b-saas-mvp": "1. B2B SaaS MVP",
  "hinglish-mobile-app": "2. FitPulse App",
  "multi-stakeholder-thread": "3. Kaveri Launch",
  "dental-website": "4. Dental Website",
  "ops-sync-bot": "5. Ops Sync Bot",
};

const INLINE_STAGES = [
  "Parsing sources…",
  "Extracting scope…",
  "Checking cross-doc conflicts…",
  "Verifying exact quotes…",
] as const;

const SOURCE_TYPES: readonly DiscoverySourceType[] = [
  "email",
  "transcript",
  "spec",
  "note",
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
  sources: DiscoverySource[];
  activeSourceId: string | null;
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
  onChangeSources: (nextSources: DiscoverySource[]) => void;
  onSelectActiveSourceId: (sourceId: string | null) => void;
  onChangeViewMode: (mode: "edit" | "grounding") => void;
  onChangeSourceOrigin: (origin: SourceOrigin) => void;
  onClearHighlight: () => void;
  onSelectSourceQuote: (
    cardId: string,
    span: QuoteSpan,
    tone: HighlightTone,
    origin: SourceOrigin,
    sourceId?: string
  ) => void;
  onSelectPreset: (preset: SamplePreset) => void;
  onSelectMultiDocPreset: () => void;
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

function createSourceId(prefix = "src"): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function deduplicateSourceLabel(
  existingLabels: Set<string>,
  rawLabel: string
): string {
  if (!existingLabels.has(rawLabel)) {
    existingLabels.add(rawLabel);
    return rawLabel;
  }
  const dotIdx = rawLabel.lastIndexOf(".");
  const stem = dotIdx > 0 ? rawLabel.slice(0, dotIdx) : rawLabel;
  const ext = dotIdx > 0 ? rawLabel.slice(dotIdx) : "";
  let counter = 2;
  let candidate = `${stem} (${counter})${ext}`;
  while (existingLabels.has(candidate)) {
    counter++;
    candidate = `${stem} (${counter})${ext}`;
  }
  existingLabels.add(candidate);
  return candidate;
}

export function InputPane({
  rawText,
  replyText,
  sources,
  activeSourceId,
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
  onChangeSources,
  onSelectActiveSourceId,
  onChangeViewMode,
  onChangeSourceOrigin,
  onClearHighlight,
  onSelectSourceQuote,
  onSelectPreset,
  onSelectMultiDocPreset,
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

  // Add text block composer (used when queuing multiple pasted snippets)
  const [isAddingTextSource, setIsAddingTextSource] = useState(false);
  const [newSourceLabel, setNewSourceLabel] = useState("");
  const [newSourceType, setNewSourceType] =
    useState<DiscoverySourceType>("note");
  const [newSourceText, setNewSourceText] = useState("");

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
    }, 650);
    return () => window.clearInterval(timer);
  }, [isAnalyzing]);

  useEffect(() => {
    if (viewMode === "grounding" && activeSpan && activeMarkRef.current) {
      activeMarkRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [
    viewMode,
    activeSpan,
    activeHighlightTick,
    activeSourceOrigin,
    activeSourceId,
  ]);

  useEffect(() => {
    if (viewMode === "edit" && focusTextareaOnEditRef.current) {
      focusTextareaOnEditRef.current = false;
      textareaRef.current?.focus();
    }
  }, [viewMode]);

  const isMultiSourceQueue = sources.length > 0;
  const selectedQueuedSource = useMemo(() => {
    if (sources.length === 0) return null;
    return (
      sources.find((s) => s.sourceId === activeSourceId) ?? sources[0] ?? null
    );
  }, [sources, activeSourceId]);

  const isMultiDocSampleActive = useMemo(() => {
    if (sources.length !== MULTI_DOC_CONFLICT_PRESET.sources.length) {
      return false;
    }
    return MULTI_DOC_CONFLICT_PRESET.sources.every(
      (p, idx) => sources[idx]?.text === p.text
    );
  }, [sources]);

  const handleReturnToEdit = () => {
    focusTextareaOnEditRef.current = true;
    onChangeViewMode("edit");
  };

  const handleFilesUpload = async (files: File[]) => {
    if (isAnalyzing || files.length === 0) return;
    setFileError(null);
    setIsParsingFile(true);

    try {
      // Single-file fast path when queue is empty and editor is blank (100% single-file compatible)
      if (
        files.length === 1 &&
        sources.length === 0 &&
        rawText.trim().length === 0
      ) {
        const parsed = await parseBriefFile(files[0]);
        const safeText =
          parsed.text.length > MAX_BRIEF_CHARS * 4
            ? parsed.text.slice(0, MAX_BRIEF_CHARS)
            : parsed.text;
        onChangeRawText(safeText);
        onChangeViewMode("edit");
        setUploadedFileName(parsed.fileName);
        onNotify(
          safeText.length < parsed.text.length
            ? `Loaded first ${MAX_BRIEF_CHARS.toLocaleString()} chars of ${parsed.fileName} (${parsed.fileType.toUpperCase()})`
            : `Loaded ${parsed.fileName} (${parsed.fileType.toUpperCase()})`,
          safeText.length < parsed.text.length ? "info" : "success"
        );
        return;
      }

      const { parsed, errors } = await parseBriefFiles(files);
      if (errors.length > 0) {
        setFileError(
          errors.map((e) => `${e.fileName}: ${e.message}`).join(" | ")
        );
      }
      if (parsed.length === 0) {
        return;
      }

      const nextQueue: DiscoverySource[] = [...sources];
      // Promote existing single-doc text into Source #1 before appending
      if (nextQueue.length === 0 && rawText.trim().length > 0) {
        const existingLabel = uploadedFileName || "Client Message";
        const extType = uploadedFileName?.toLowerCase().endsWith(".eml")
          ? "eml"
          : uploadedFileName?.toLowerCase().endsWith(".pdf")
            ? "pdf"
            : "txt";
        nextQueue.push({
          sourceId: createSourceId("src"),
          label: existingLabel,
          sourceType: inferSourceTypeFromFile(extType, existingLabel, rawText),
          orderIndex: 0,
          createdAt: new Date().toISOString(),
          text: normalizeLineEndings(rawText),
        });
      }

      const existingLabels = new Set(nextQueue.map((s) => s.label));
      const existingSignatures = new Set(
        nextQueue.map((s) => `${s.label}::${s.text.trim()}`)
      );

      let lastAddedId: string | null = null;
      let addedCount = 0;
      let skippedDuplicates = 0;

      for (const item of parsed) {
        const sig = `${item.fileName}::${item.text.trim()}`;
        if (existingSignatures.has(sig)) {
          skippedDuplicates++;
          continue;
        }
        existingSignatures.add(sig);
        const safeLabel = deduplicateSourceLabel(existingLabels, item.fileName);
        const id = createSourceId("src");
        nextQueue.push({
          sourceId: id,
          label: safeLabel,
          sourceType: item.inferredSourceType,
          orderIndex: nextQueue.length,
          createdAt: new Date().toISOString(),
          text: item.text,
        });
        lastAddedId = id;
        addedCount++;
      }

      if (addedCount === 0) {
        if (skippedDuplicates > 0) {
          onNotify("Skipped duplicate file already in queue", "info");
        }
        return;
      }

      onChangeSources(nextQueue);
      if (lastAddedId) {
        onSelectActiveSourceId(lastAddedId);
      }
      setUploadedFileName(null);
      onChangeViewMode("edit");
      onNotify(
        skippedDuplicates > 0
          ? `Added ${addedCount} ${addedCount === 1 ? "source" : "sources"} (${skippedDuplicates} duplicate skipped)`
          : `Added ${addedCount} ${
              addedCount === 1 ? "source" : "sources"
            } to discovery queue`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to read uploaded file.";
      setFileError(msg);
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleOpenAddTextSource = () => {
    setIsAddingTextSource((prev) => !prev);
    if (!newSourceLabel) {
      setNewSourceLabel(`Client Note ${sources.length + (rawText.trim() && sources.length === 0 ? 2 : 1)}`);
    }
  };

  const handleConfirmAddTextSource = () => {
    const trimmedText = normalizeLineEndings(newSourceText).trim();
    if (!trimmedText) return;

    const nextQueue: DiscoverySource[] = [...sources];
    if (nextQueue.length === 0 && rawText.trim().length > 0) {
      const existingLabel = uploadedFileName || "Client Message";
      nextQueue.push({
        sourceId: createSourceId("src"),
        label: existingLabel,
        sourceType: inferSourceTypeFromFile("txt", existingLabel, rawText),
        orderIndex: 0,
        createdAt: new Date().toISOString(),
        text: normalizeLineEndings(rawText),
      });
    }

    const newId = createSourceId("src");
    nextQueue.push({
      sourceId: newId,
      label: newSourceLabel.trim() || `Client Note ${nextQueue.length + 1}`,
      sourceType: newSourceType,
      orderIndex: nextQueue.length,
      createdAt: new Date().toISOString(),
      text: normalizeLineEndings(newSourceText),
    });

    onChangeSources(nextQueue);
    onSelectActiveSourceId(newId);
    setUploadedFileName(null);
    setNewSourceText("");
    setNewSourceLabel("");
    setIsAddingTextSource(false);
    onNotify(`Added "${nextQueue[nextQueue.length - 1].label}" to queue`);
  };

  const handleRemoveQueuedSource = (sourceId: string) => {
    const remaining = sources
      .filter((s) => s.sourceId !== sourceId)
      .map((s, idx) => ({ ...s, orderIndex: idx }));
    onChangeSources(remaining);
    if (remaining.length === 0) {
      onSelectActiveSourceId(null);
      onChangeRawText("");
    } else if (activeSourceId === sourceId) {
      onSelectActiveSourceId(remaining[0].sourceId);
    }
  };

  const handleUpdateQueuedSourceType = (
    sourceId: string,
    nextType: DiscoverySourceType
  ) => {
    onChangeSources(
      sources.map((s) =>
        s.sourceId === sourceId ? { ...s, sourceType: nextType } : s
      )
    );
  };

  const handleUpdateQueuedSourceText = (sourceId: string, nextText: string) => {
    onChangeSources(
      sources.map((s) =>
        s.sourceId === sourceId ? { ...s, text: nextText } : s
      )
    );
  };

  const totalQueueChars = sources.reduce((sum, s) => sum + s.text.length, 0);
  const charCount = isMultiSourceQueue ? totalQueueChars : rawText.length;
  const activeMaxChars = isMultiSourceQueue
    ? MAX_MULTI_SOURCE_CHARS
    : MAX_INPUT_CHARS;
  const wordCount = isMultiSourceQueue
    ? sources
        .map((s) => s.text)
        .join(" ")
        .trim()
        .split(/\s+/)
        .filter(Boolean).length
    : rawText.trim()
      ? rawText.trim().split(/\s+/).length
      : 0;

  const isOverLimit = charCount > activeMaxChars;
  const isEmpty = isMultiSourceQueue
    ? sources.every((s) => s.text.trim().length === 0)
    : rawText.trim().length === 0;
  const canAnalyze = !isAnalyzing && !isParsingFile && !isEmpty && !isOverLimit;

  // Resolve which document text is shown in Grounding view
  const verifiedSources = verifiedBrief?.sources ?? [];
  const hasMultipleVerifiedSources = verifiedSources.length > 1;
  const isViewingReply =
    activeSourceOrigin === "reply" && replyText !== null && replyText.length > 0;

  const activeVerifiedSource: DiscoverySource | null = useMemo(() => {
    if (isViewingReply) return null;
    if (verifiedSources.length > 0) {
      return (
        verifiedSources.find((s) => s.sourceId === activeSourceId) ??
        verifiedSources[0] ??
        null
      );
    }
    return null;
  }, [isViewingReply, verifiedSources, activeSourceId]);

  const sourceText = isViewingReply
    ? replyText
    : activeVerifiedSource
      ? activeVerifiedSource.text
      : selectedQueuedSource
        ? selectedQueuedSource.text
        : (verifiedBrief?.rawText ?? rawText);

  const isSourceStale =
    !isViewingReply &&
    !isMultiSourceQueue &&
    verifiedBrief !== null &&
    !(verifiedBrief.sources && verifiedBrief.sources.length > 1) &&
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
    const currentSourceId = activeVerifiedSource?.sourceId;

    for (const req of verifiedBrief.requirements) {
      const reqOrigin: SourceOrigin = req.sourceOrigin ?? "initial";
      if (reqOrigin !== activeSourceOrigin) continue;
      if (
        !isViewingReply &&
        currentSourceId &&
        req.sourceId &&
        req.sourceId !== currentSourceId
      ) {
        continue;
      }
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
        !isViewingReply &&
        currentSourceId &&
        deliv.sourceId &&
        deliv.sourceId !== currentSourceId
      ) {
        continue;
      }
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

    for (const assump of verifiedBrief.assumptions ?? []) {
      const assumpOrigin: SourceOrigin = assump.sourceOrigin ?? "initial";
      if (assumpOrigin !== activeSourceOrigin) continue;
      if (
        !isViewingReply &&
        currentSourceId &&
        assump.sourceId &&
        assump.sourceId !== currentSourceId
      ) {
        continue;
      }
      if (
        assump.quoteSpan &&
        assump.quoteSpan.start >= 0 &&
        assump.quoteSpan.end <= len &&
        assump.quoteSpan.start < assump.quoteSpan.end
      ) {
        list.push({
          cardId: `assump-${assump.id}`,
          span: assump.quoteSpan,
          tone: assump.isQuoteVerified ? "confirmed" : "unclear",
          label: assump.statement,
        });
      }
    }

    return list;
  }, [
    verifiedBrief,
    sourceText,
    activeSourceOrigin,
    activeVerifiedSource,
    isViewingReply,
  ]);

  const verifiedQuotesCount = useMemo(() => {
    if (!verifiedBrief) return 0;
    const reqCount = verifiedBrief.requirements.filter(
      (r) => r.quoteSpan !== null
    ).length;
    const delivCount = verifiedBrief.deliverables.filter(
      (d) => d.quoteSpan !== null
    ).length;
    const assumpCount = (verifiedBrief.assumptions ?? []).filter(
      (a) => a.quoteSpan !== null
    ).length;
    return reqCount + delivCount + assumpCount;
  }, [verifiedBrief]);

  const segments = useMemo(
    () => buildSourceSegments(sourceText, groundedItems, activeSpan),
    [sourceText, groundedItems, activeSpan]
  );

  let attachedActiveRef = false;
  const activeEditorValue = selectedQueuedSource
    ? selectedQueuedSource.text
    : rawText;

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
        const droppedFiles = Array.from(e.dataTransfer.files ?? []);
        if (droppedFiles.length > 0) void handleFilesUpload(droppedFiles);
      }}
      className={`flex flex-col rounded-xl border bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-colors lg:sticky lg:top-[76px] lg:min-h-[620px] lg:max-h-[calc(100vh-5.75rem)] ${
        isDraggingOver ? "border-[#0F172A] ring-1 ring-[#0F172A]" : "border-[#DCE1E7]"
      }`}
    >
      {/* Card Header + Sample Scenarios + File Dropzone */}
      <div className="space-y-3 border-b border-[#DCE1E7] px-4 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              <h2 className="whitespace-nowrap text-sm font-semibold tracking-tight text-[#0F172A]">
                {isMultiSourceQueue
                  ? "Discovery Sources"
                  : "Client Message or Notes"}
              </h2>
              {isMultiSourceQueue ? (
                <span className="shrink-0 whitespace-nowrap rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0F172A]">
                  {sources.length} queued
                </span>
              ) : (
                uploadedFileName && (
                  <span className="max-w-[140px] truncate rounded border border-[#DCE1E7] bg-[#F4F6F9] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#334155]">
                    {uploadedFileName}
                  </span>
                )
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-[#64748B]">
              Upload or paste emails, transcripts, and specs to extract
              requirements.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!isMultiSourceQueue && (
              <button
                type="button"
                data-tour="multi-doc-sample"
                disabled={isAnalyzing || isParsingFile}
                onClick={onPasteFromClipboard}
                title="Paste raw client text from clipboard"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#DCE1E7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F172A] transition-all duration-150 hover:bg-[#F4F6F9] disabled:opacity-45"
              >
                <ClipboardPaste className="h-3 w-3 text-[#334155]" />
                <span>Paste</span>
              </button>
            )}

            <button
              type="button"
              disabled={isAnalyzing || isParsingFile}
              onClick={handleOpenAddTextSource}
              title="Add another pasted text note, email, or transcript into the multi-source queue"
              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all duration-150 disabled:opacity-45 ${
                isAddingTextSource
                  ? "border-[#0F172A] bg-[#0F172A] text-white"
                  : "border-[#DCE1E7] bg-white text-[#0F172A] hover:bg-[#F4F6F9]"
              }`}
            >
              <Plus className="h-3 w-3" />
              <span>Add Source</span>
            </button>

            <button
              type="button"
              disabled={isAnalyzing || (rawText.length === 0 && !isMultiSourceQueue)}
              onClick={() => {
                setUploadedFileName(null);
                setFileError(null);
                setIsAddingTextSource(false);
                onClearInput();
              }}
              title="Clear current brief and start fresh"
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#DCE1E7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#334155] transition-all duration-150 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Eraser className="h-3 w-3" />
              <span>Clear</span>
            </button>

            {verifiedBrief && (
              <div
                role="tablist"
                aria-label="Edit or view message quotes"
                className="inline-flex shrink-0 rounded-full border border-[#DCE1E7] bg-[#F4F6F9] p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === "edit"}
                  onClick={() => onChangeViewMode("edit")}
                  className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-all duration-150 ${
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
                  className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-all duration-150 ${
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

        {/* Sample Buttons Bar (5 single-doc + 1 Multi-Doc Conflict Sample) */}
        <div className="space-y-2.5">
          <div data-tour="samples" className="space-y-1.5 rounded-lg">
            <p className="text-[11px] font-semibold text-[#334155]">
              Try a sample message:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {WORKSPACE_SCENARIOS.map((preset) => {
                const isActive =
                  !isMultiSourceQueue && rawText === preset.rawText;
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
                      setIsAddingTextSource(false);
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

              <button
                type="button"
                data-tour="multi-doc-sample"
                disabled={isAnalyzing || isParsingFile}
                onClick={() => {
                  if (isAnalyzing || isParsingFile) return;
                  setUploadedFileName(null);
                  setFileError(null);
                  setIsAddingTextSource(false);
                  onSelectMultiDocPreset();
                }}
                title={MULTI_DOC_CONFLICT_PRESET.description}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-left text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  isMultiDocSampleActive
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-rose-200 bg-rose-50 text-rose-800 hover:border-rose-300 hover:bg-rose-100/70"
                }`}
              >
                <Layers className="h-3 w-3 shrink-0" />
                <span>Load Multi-Doc Conflict Sample</span>
              </button>
            </div>
          </div>

          {/* Multi-File Dropzone */}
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
                  Upload Discovery Files (.txt, .eml, or .pdf)
                </p>
                <p className="text-[11px] text-[#334155]">
                  {isParsingFile
                    ? "Reading text from your files..."
                    : "Drop one or multiple files at once (emails, transcripts, specs)."}
                </p>
              </div>
            </div>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".txt,.eml,.pdf"
                className="hidden"
                onChange={(e) => {
                  const picked = Array.from(e.target.files ?? []);
                  if (picked.length > 0) void handleFilesUpload(picked);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                data-tour="multi-doc-sample"
                disabled={isAnalyzing || isParsingFile}
                onClick={() => fileInputRef.current?.click()}
                title="Browse one or multiple .txt, .eml, or .pdf files"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-white px-3 py-1 text-[11px] font-semibold text-[#0F172A] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Upload className="h-3 w-3 text-[#334155]" />
                <span>Browse Files</span>
              </button>
            </div>
          </div>

          {/* Inline Add Pasted Text Source Form */}
          {isAddingTextSource && (
            <div className="space-y-2 rounded-lg border border-[#DCE1E7] bg-[#F8FAFC] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#0F172A]">
                  Add Pasted Text Source to Queue
                </span>
                <button
                  type="button"
                  onClick={() => setIsAddingTextSource(false)}
                  aria-label="Close add source form"
                  className="rounded p-0.5 text-[#64748B] hover:bg-white hover:text-[#0F172A]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newSourceLabel}
                  onChange={(e) => setNewSourceLabel(e.target.value)}
                  placeholder="Label (e.g., Founder Call Notes)"
                  className="min-w-[160px] flex-1 rounded-md border border-[#DCE1E7] bg-white px-2.5 py-1 text-xs text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
                />
                <select
                  aria-label="New source type"
                  value={newSourceType}
                  onChange={(e) =>
                    setNewSourceType(e.target.value as DiscoverySourceType)
                  }
                  className="rounded-md border border-[#DCE1E7] bg-white px-2 py-1 text-xs font-medium text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
                >
                  {SOURCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {DISCOVERY_SOURCE_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={3}
                value={newSourceText}
                onChange={(e) => setNewSourceText(e.target.value)}
                placeholder="Paste email snippet, Slack message, or call notes..."
                className="w-full rounded-md border border-[#DCE1E7] bg-white p-2 text-xs text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsAddingTextSource(false)}
                  className="rounded-full border border-[#DCE1E7] bg-white px-3 py-1 text-[11px] font-medium text-[#334155] hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={newSourceText.trim().length === 0}
                  onClick={handleConfirmAddTextSource}
                  className="rounded-full bg-[#0F172A] px-3 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                >
                  Add to Queue
                </button>
              </div>
            </div>
          )}

          {/* Source Queue List (when 1+ sources are queued) */}
          {isMultiSourceQueue && viewMode === "edit" && (
            <div className="space-y-1.5 rounded-lg border border-[#DCE1E7] bg-[#F8FAFC] p-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold text-[#334155]">
                  Source Queue ({sources.length}) — click to inspect or edit
                </span>
                <span className="font-mono text-[10px] text-[#64748B]">
                  Order preserved
                </span>
              </div>
              <div className="max-h-[150px] space-y-1 overflow-y-auto pr-0.5">
                {sources.map((src, idx) => {
                  const isSelected =
                    selectedQueuedSource?.sourceId === src.sourceId;
                  return (
                    <div
                      key={src.sourceId}
                      onClick={() => onSelectActiveSourceId(src.sourceId)}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                        isSelected
                          ? "border-[#0F172A] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)]"
                          : "border-[#DCE1E7] bg-white/70 hover:bg-white"
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <span className="font-mono text-[10px] font-semibold text-[#64748B]">
                          #{idx + 1}
                        </span>
                        <select
                          aria-label={`Source type for ${src.label}`}
                          value={src.sourceType}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            handleUpdateQueuedSourceType(
                              src.sourceId,
                              e.target.value as DiscoverySourceType
                            )
                          }
                          className={`cursor-pointer rounded border px-1.5 py-0.5 text-[10px] font-semibold focus:outline-none ${getSourceBadgeStyle(
                            src.sourceType
                          )}`}
                        >
                          {SOURCE_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {DISCOVERY_SOURCE_TYPE_LABELS[t]}
                            </option>
                          ))}
                        </select>
                        <span className="truncate font-medium text-[#0F172A]">
                          {src.label}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-[10px] tabular-nums text-[#64748B]">
                          {src.text.length.toLocaleString()} chars
                        </span>
                        <button
                          type="button"
                          disabled={isAnalyzing}
                          aria-label={`Remove ${src.label}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveQueuedSource(src.sourceId);
                          }}
                          className="rounded p-0.5 text-[#64748B] hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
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
          <div
            data-tour="source-grounding"
            className="flex flex-1 flex-col overflow-hidden rounded-lg border border-[#E6E5E0] bg-[#FAF9F6]/50"
          >
            {/* Document Switcher (Multi-Source tabs + Client Reply tab) */}
            {(hasMultipleVerifiedSources || replyText !== null) && (
              <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E6E5E0] bg-white px-3 py-2">
                {(hasMultipleVerifiedSources
                  ? verifiedSources
                  : [
                      {
                        sourceId: "src-primary",
                        label: "Original Brief",
                        sourceType: "note" as DiscoverySourceType,
                      },
                    ]
                ).map((doc) => {
                  const isActiveDoc =
                    activeSourceOrigin === "initial" &&
                    (!hasMultipleVerifiedSources ||
                      activeVerifiedSource?.sourceId === doc.sourceId);
                  return (
                    <button
                      key={doc.sourceId}
                      type="button"
                      onClick={() => {
                        onChangeSourceOrigin("initial");
                        if (hasMultipleVerifiedSources) {
                          onSelectActiveSourceId(doc.sourceId);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                        isActiveDoc
                          ? "border-[#0F172A] bg-[#0F172A] text-white"
                          : "border-[#DCE1E7] bg-[#F4F6F9] text-[#334155] hover:bg-white"
                      }`}
                    >
                      {hasMultipleVerifiedSources && (
                        <SourceBadge
                          sourceType={doc.sourceType}
                          compact
                        />
                      )}
                      <span className="max-w-[160px] truncate">
                        {doc.label}
                      </span>
                    </button>
                  );
                })}

                {replyText !== null && (
                  <button
                    type="button"
                    onClick={() => onChangeSourceOrigin("reply")}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      activeSourceOrigin === "reply"
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-[#DCE1E7] bg-[#F4F6F9] text-[#334155] hover:bg-white"
                    }`}
                  >
                    Client Reply
                  </button>
                )}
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
                  {activeVerifiedSource && (
                    <SourceBadge
                      sourceType={activeVerifiedSource.sourceType}
                      sourceName={activeVerifiedSource.label}
                      showFileName
                      compact
                    />
                  )}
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
              className="min-h-[260px] flex-1 cursor-text overflow-y-auto whitespace-pre-wrap break-words bg-white p-4 text-[13px] leading-relaxed text-[#18181B] lg:min-h-[300px]"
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
                            activeSourceOrigin,
                            activeVerifiedSource?.sourceId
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
                          activeSourceOrigin,
                          activeVerifiedSource?.sourceId
                        )
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectSourceQuote(
                            primary.cardId,
                            primary.span,
                            primary.tone,
                            activeSourceOrigin,
                            activeVerifiedSource?.sourceId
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
          <div className="flex flex-1 flex-col overflow-hidden">
            {selectedQueuedSource && (
              <div className="mb-1.5 flex items-center justify-between px-0.5 text-[11px] text-[#334155]">
                <div className="flex items-center gap-1.5">
                  <span>Editing:</span>
                  <SourceBadge
                    sourceType={selectedQueuedSource.sourceType}
                    sourceName={selectedQueuedSource.label}
                    showFileName
                    compact
                  />
                </div>
                <span className="font-mono text-[10px] text-[#64748B]">
                  chars 0–{selectedQueuedSource.text.length}
                </span>
              </div>
            )}
            <textarea
              ref={textareaRef}
              value={activeEditorValue}
              disabled={isAnalyzing}
              onChange={(e) => {
                const nextVal = normalizeLineEndings(e.target.value);
                if (selectedQueuedSource) {
                  handleUpdateQueuedSourceText(
                    selectedQueuedSource.sourceId,
                    nextVal
                  );
                } else {
                  onChangeRawText(nextVal);
                }
              }}
              placeholder="Paste a client email, WhatsApp/Slack thread, or call notes here—or try one of the sample messages above..."
              className="min-h-[260px] w-full flex-1 resize-y rounded-lg border border-[#CBD5E1] bg-white p-4 text-[13px] leading-relaxed text-[#0F172A] placeholder:text-slate-500 focus:border-[#0F172A] focus:outline-none disabled:bg-[#F4F6F9] disabled:text-slate-600 lg:min-h-[300px] lg:resize-none"
            />
          </div>
        )}
      </div>

      {/* Footer + Inline 3-Step Status Indicator + Pill CTA */}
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
            {isMultiSourceQueue && (
              <>
                <span className="font-mono font-medium text-[#0F172A]">
                  {sources.length} sources
                </span>
                <span className="text-[#D4D3CE]">·</span>
              </>
            )}
            <span
              className={`font-mono tabular-nums ${
                isOverLimit ? "font-semibold text-[#E11D48]" : "text-[#3F3F46]"
              }`}
            >
              {charCount.toLocaleString()} / {activeMaxChars.toLocaleString()}{" "}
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
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-[#FFF1F2] px-2 py-0.5 text-[11px] font-medium text-[#E11D48] hover:bg-rose-100/70 disabled:opacity-45"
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
          title="Organize all sources into a clear project brief backed by exact quotes"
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
          Backed by exact quotes · Cross-doc conflict guard · Client approval
          link
        </p>
      </div>
    </section>
  );
}

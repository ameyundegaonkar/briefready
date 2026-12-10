import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Send,
} from "lucide-react";
import { Header } from "./components/Header";
import { InputPane, type HighlightTone } from "./components/InputPane";
import { BucketSection } from "./components/BucketSection";
import { MissingSlotsSection } from "./components/MissingSlotsSection";
import { DeliverablesChecklist } from "./components/DeliverablesChecklist";
import { QuestionsPanel } from "./components/QuestionsPanel";
import { DashboardSkeleton } from "./components/DashboardSkeleton";
import { EmptyStateBlueprint } from "./components/EmptyStateBlueprint";
import { ExportModal } from "./components/ExportModal";
import { PrintableBrief } from "./components/PrintableBrief";
import { ProductTour } from "./components/ProductTour";
import {
  ToastContainer,
  type ToastMessage,
} from "./components/ToastContainer";
import { findQuoteSpan, verifyBrief } from "./lib/verifier";
import { checkInputPreflight, MAX_BRIEF_CHARS } from "./lib/inputGuard";
import { getBriefReadinessMetrics } from "./lib/summaryFormatter";
import type { SamplePreset } from "./lib/presets";
import {
  CORE_SLOTS,
  REQUIREMENT_SLOTS,
  type CoreSlot,
  type DeliverableItem,
  type QuoteSpan,
  type RawExtractionResponse,
  type VerifiedBrief,
  type VerifiedRequirement,
} from "./types/brief";

const STORAGE_KEY = "briefready_workspace_v1";
const TOUR_STORAGE_KEY = "briefready_tour_seen";

function hasSeenTour(): boolean {
  try {
    return window.localStorage.getItem(TOUR_STORAGE_KEY) === "true";
  } catch {
    return true;
  }
}

type FilterTab = "all" | "confirmed" | "unclear" | "missing";

interface PersistedWorkspace {
  rawText: string;
  verifiedBrief: VerifiedBrief | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidQuoteSpan(value: unknown): boolean {
  if (value === null) return true;
  return (
    isRecord(value) &&
    typeof value.start === "number" &&
    typeof value.end === "number" &&
    Number.isFinite(value.start) &&
    Number.isFinite(value.end)
  );
}

function isValidVerifiedBrief(value: unknown): value is VerifiedBrief {
  if (!isRecord(value)) return false;
  if (
    typeof value.projectTitle !== "string" ||
    typeof value.rawText !== "string" ||
    typeof value.analyzedAt !== "string" ||
    !Array.isArray(value.requirements) ||
    !Array.isArray(value.deliverables) ||
    !Array.isArray(value.missingSlots) ||
    !isRecord(value.detectedSlots)
  ) {
    return false;
  }

  for (const req of value.requirements) {
    if (
      !isRecord(req) ||
      typeof req.id !== "string" ||
      typeof req.slot !== "string" ||
      !(REQUIREMENT_SLOTS as readonly string[]).includes(req.slot) ||
      typeof req.statement !== "string" ||
      (req.status !== "confirmed" && req.status !== "unclear") ||
      typeof req.exactQuote !== "string" ||
      !isValidQuoteSpan(req.quoteSpan) ||
      typeof req.verificationBadge !== "string" ||
      typeof req.clarifyingQuestion !== "string"
    ) {
      return false;
    }
  }

  for (const deliv of value.deliverables) {
    if (
      !isRecord(deliv) ||
      typeof deliv.id !== "string" ||
      typeof deliv.item !== "string" ||
      typeof deliv.exactQuote !== "string" ||
      !isValidQuoteSpan(deliv.quoteSpan) ||
      typeof deliv.isQuoteVerified !== "boolean" ||
      typeof deliv.verificationBadge !== "string" ||
      typeof deliv.checked !== "boolean"
    ) {
      return false;
    }
  }

  for (const slotItem of value.missingSlots) {
    if (
      !isRecord(slotItem) ||
      typeof slotItem.slot !== "string" ||
      !(CORE_SLOTS as readonly string[]).includes(slotItem.slot) ||
      typeof slotItem.label !== "string" ||
      slotItem.status !== "To be confirmed" ||
      typeof slotItem.isResolved !== "boolean" ||
      typeof slotItem.question !== "string"
    ) {
      return false;
    }
  }

  for (const slot of CORE_SLOTS) {
    const det = value.detectedSlots[slot];
    if (
      !isRecord(det) ||
      typeof det.exactQuote !== "string" ||
      !isValidQuoteSpan(det.quoteSpan) ||
      typeof det.verified !== "boolean"
    ) {
      return false;
    }
  }

  if (value.customQuestions !== undefined) {
    if (!Array.isArray(value.customQuestions)) return false;
    for (const cq of value.customQuestions) {
      if (
        !isRecord(cq) ||
        typeof cq.id !== "string" ||
        typeof cq.question !== "string"
      ) {
        return false;
      }
    }
  }

  return true;
}

function loadPersistedWorkspace(): PersistedWorkspace {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { rawText: "", verifiedBrief: null };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      window.localStorage.removeItem(STORAGE_KEY);
      return { rawText: "", verifiedBrief: null };
    }

    const rawText = typeof parsed.rawText === "string" ? parsed.rawText : "";
    let verifiedBrief: VerifiedBrief | null = null;
    if (parsed.verifiedBrief !== null && parsed.verifiedBrief !== undefined) {
      if (isValidVerifiedBrief(parsed.verifiedBrief)) {
        verifiedBrief = parsed.verifiedBrief;
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
        return { rawText: "", verifiedBrief: null };
      }
    }

    return { rawText, verifiedBrief };
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors.
    }
    return { rawText: "", verifiedBrief: null };
  }
}

function isCoreSlot(slot: string): slot is CoreSlot {
  return (CORE_SLOTS as readonly string[]).includes(slot);
}

function buildRiskBannerText(
  openMissingCount: number,
  unclearCount: number
): string {
  if (openMissingCount === 0 && unclearCount === 0) {
    return "All 7 core pillars verified — brief is ready for client sign-off";
  }

  const parts: string[] = [];
  if (openMissingCount > 0) {
    parts.push(
      `${openMissingCount} core ${
        openMissingCount === 1 ? "pillar" : "pillars"
      } unconfirmed`
    );
  }
  if (unclearCount > 0) {
    parts.push(
      `${unclearCount} ambiguous ${unclearCount === 1 ? "item" : "items"}`
    );
  }

  return `${parts.join(" and ")} need client sign-off before kickoff`;
}

export default function App() {
  const [initial] = useState<PersistedWorkspace>(() => loadPersistedWorkspace());
  const [rawText, setRawText] = useState<string>(initial.rawText);
  const [verifiedBrief, setVerifiedBrief] = useState<VerifiedBrief | null>(
    initial.verifiedBrief
  );
  const [viewMode, setViewMode] = useState<"edit" | "grounding">(
    initial.verifiedBrief ? "grounding" : "edit"
  );
  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");
  const [activeSpan, setActiveSpan] = useState<QuoteSpan | null>(null);
  const [activeTone, setActiveTone] = useState<HighlightTone>("confirmed");
  const [activeHighlightTick, setActiveHighlightTick] = useState(0);
  const [focusedCardId, setFocusedCardId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preflightNotice, setPreflightNotice] = useState<string | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(() => !hasSeenTour());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const handleCloseTour = useCallback(() => {
    setIsTourOpen(false);
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, "true");
    } catch {
      // Ignore storage errors cleanly.
    }
  }, []);

  const addToast = useCallback(
    (message: string, tone: ToastMessage["tone"] = "success") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2800);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedWorkspace = { rawText, verifiedBrief };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors cleanly.
    }
  }, [rawText, verifiedBrief]);

  useEffect(() => {
    if (!focusedCardId) return;
    const timer = window.setTimeout(() => {
      setFocusedCardId(null);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [focusedCardId]);

  const handleSelectPreset = (preset: SamplePreset) => {
    setRawText(preset.rawText);
    setVerifiedBrief(null);
    setActiveSpan(null);
    setFocusedCardId(null);
    setActiveFilter("all");
    setViewMode("edit");
    setError(null);
    setPreflightNotice(null);
    addToast(`Loaded "${preset.label}" sample`, "info");
  };

  const handleReset = () => {
    setRawText("");
    setVerifiedBrief(null);
    setActiveSpan(null);
    setFocusedCardId(null);
    setActiveFilter("all");
    setViewMode("edit");
    setError(null);
    setPreflightNotice(null);
    setIsExportOpen(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors cleanly.
    }
    addToast("Workspace reset", "info");
  };

  const handleChangeRawText = (value: string) => {
    setRawText(value);
    if (preflightNotice) setPreflightNotice(null);
    if (error) setError(null);
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        addToast("Clipboard is empty", "info");
        return;
      }
      setRawText(text);
      setError(null);
      setPreflightNotice(null);
      addToast("Pasted from clipboard");
    } catch {
      addToast("Clipboard access denied — use Cmd/Ctrl+V", "error");
    }
  };

  const handleClearInput = () => {
    setRawText("");
    setError(null);
    setPreflightNotice(null);
  };

  const handleTrimToLimit = () => {
    setRawText((prev) => prev.slice(0, MAX_BRIEF_CHARS));
    setError(null);
    setPreflightNotice(null);
    addToast(`Trimmed to ${MAX_BRIEF_CHARS.toLocaleString()} characters`, "info");
  };

  const handleAnalyze = async () => {
    setError(null);
    setPreflightNotice(null);

    const preflight = checkInputPreflight(rawText);
    if (!preflight.ok) {
      if (preflight.reason !== "empty") {
        setPreflightNotice(preflight.message);
      }
      return;
    }

    setIsAnalyzing(true);
    setActiveSpan(null);
    setFocusedCardId(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText }),
      });

      const contentType = response.headers.get("content-type") ?? "";
      let payload: unknown = null;
      if (contentType.includes("application/json")) {
        payload = await response.json();
      } else {
        const textBody = await response.text();
        throw new Error(
          response.ok
            ? "Unexpected non-JSON response from /api/analyze."
            : textBody || `Request failed with status ${response.status}.`
        );
      }

      if (!response.ok) {
        const errMessage =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof (payload as { error?: unknown }).error === "string"
            ? (payload as { error: string }).error
            : `Extraction failed (HTTP ${response.status}).`;
        throw new Error(errMessage);
      }

      const verified = verifyBrief(rawText, payload as RawExtractionResponse);
      setVerifiedBrief(verified);
      setActiveFilter("all");
      setViewMode("grounding");
      addToast("Brief extracted & verified");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to analyze brief. Please try again.";
      setError(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleHighlight = (span: QuoteSpan, tone: HighlightTone) => {
    setActiveSpan(span);
    setActiveTone(tone);
    setActiveHighlightTick((prev) => prev + 1);
    setViewMode("grounding");
  };

  const handleSelectSourceQuote = (
    cardId: string,
    span: QuoteSpan,
    tone: HighlightTone
  ) => {
    setActiveSpan(span);
    setActiveTone(tone);
    setActiveHighlightTick((prev) => prev + 1);

    if (activeFilter !== "all") {
      const targetTab: FilterTab =
        tone === "unclear" ? "unclear" : "confirmed";
      if (activeFilter !== targetTab) {
        setActiveFilter(targetTab);
      }
    }

    setFocusedCardId(cardId);
    window.setTimeout(() => {
      const el = document.getElementById(`card-${cardId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 50);
  };

  const handleUpdateRequirement = (
    id: string,
    patch: Partial<
      Pick<VerifiedRequirement, "statement" | "slot" | "clarifyingQuestion">
    >
  ) => {
    setVerifiedBrief((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        requirements: prev.requirements.map((req) =>
          req.id === id ? { ...req, ...patch } : req
        ),
      };
    });
  };

  const handleToggleRequirementStatus = (
    id: string,
    nextStatus: "confirmed" | "unclear"
  ) => {
    setVerifiedBrief((prev) => {
      if (!prev) return prev;

      const target = prev.requirements.find((r) => r.id === id);
      if (!target) return prev;

      const updatedRequirements = prev.requirements.map((req) => {
        if (req.id !== id) return req;
        if (nextStatus === "confirmed") {
          return {
            ...req,
            status: "confirmed" as const,
            verificationBadge: req.quoteSpan
              ? `Approved · chars ${req.quoteSpan.start}–${req.quoteSpan.end}`
              : "Manually confirmed",
          };
        }
        return {
          ...req,
          status: "unclear" as const,
          verificationBadge: "Moved to Unclear for review",
          clarifyingQuestion:
            req.clarifyingQuestion.trim().length > 0
              ? req.clarifyingQuestion
              : `Please clarify or confirm "${req.statement}" with the client.`,
        };
      });

      let updatedMissingSlots = prev.missingSlots;
      if (isCoreSlot(target.slot)) {
        const slotKey = target.slot;
        if (
          nextStatus === "confirmed" &&
          prev.detectedSlots[slotKey]?.verified
        ) {
          updatedMissingSlots = prev.missingSlots.map((m) =>
            m.slot === slotKey && !m.isResolved
              ? { ...m, isResolved: true, userAnswer: target.statement }
              : m
          );
        } else if (nextStatus === "unclear") {
          const stillHasConfirmed = updatedRequirements.some(
            (r) => r.slot === slotKey && r.status === "confirmed"
          );
          if (!stillHasConfirmed) {
            updatedMissingSlots = prev.missingSlots.map((m) =>
              m.slot === slotKey && m.userAnswer === target.statement
                ? { ...m, isResolved: false }
                : m
            );
          }
        }
      }

      return {
        ...prev,
        requirements: updatedRequirements,
        missingSlots: updatedMissingSlots,
      };
    });

    addToast(
      nextStatus === "confirmed"
        ? "Requirement confirmed"
        : "Moved to Unclear items",
      nextStatus === "confirmed" ? "success" : "info"
    );
  };

  const handleDeleteRequirement = (id: string) => {
    setVerifiedBrief((prev) => {
      if (!prev) return prev;
      const target = prev.requirements.find((r) => r.id === id);
      if (
        target?.quoteSpan &&
        activeSpan &&
        target.quoteSpan.start === activeSpan.start &&
        target.quoteSpan.end === activeSpan.end
      ) {
        setActiveSpan(null);
      }
      return {
        ...prev,
        requirements: prev.requirements.filter((r) => r.id !== id),
      };
    });
    addToast("Item removed", "info");
  };

  const handleResolveSlot = (slot: CoreSlot, answer: string) => {
    setVerifiedBrief((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        missingSlots: prev.missingSlots.map((m) =>
          m.slot === slot
            ? { ...m, isResolved: true, userAnswer: answer }
            : m
        ),
      };
    });
    addToast("Pillar confirmed");
  };

  const handleReopenSlot = (slot: CoreSlot) => {
    setVerifiedBrief((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        missingSlots: prev.missingSlots.map((m) =>
          m.slot === slot ? { ...m, isResolved: false } : m
        ),
      };
    });
    addToast("Pillar reopened for review", "info");
  };

  const handleToggleDeliverable = (id: string) => {
    setVerifiedBrief((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        deliverables: prev.deliverables.map((d) =>
          d.id === id ? { ...d, checked: !d.checked } : d
        ),
      };
    });
  };

  const handleEditDeliverable = (id: string, itemText: string) => {
    setVerifiedBrief((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        deliverables: prev.deliverables.map((d) =>
          d.id === id ? { ...d, item: itemText } : d
        ),
      };
    });
  };

  const handleDeleteDeliverable = (id: string) => {
    setVerifiedBrief((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        deliverables: prev.deliverables.filter((d) => d.id !== id),
      };
    });
    addToast("Deliverable removed", "info");
  };

  const handleAddDeliverable = (itemText: string) => {
    setVerifiedBrief((prev) => {
      if (!prev) return prev;
      const span = findQuoteSpan(prev.rawText, itemText);
      const newDeliverable: DeliverableItem = {
        id: `deliv-${Date.now()}`,
        item: itemText,
        exactQuote: span ? prev.rawText.slice(span.start, span.end) : "",
        quoteSpan: span,
        isQuoteVerified: span !== null,
        verificationBadge: span
          ? `Quote verified · chars ${span.start}–${span.end}`
          : "Needs confirmation",
        checked: true,
      };
      return {
        ...prev,
        deliverables: [...prev.deliverables, newDeliverable],
      };
    });
    addToast("Deliverable added");
  };

  const handleUpdateQuestion = (target: {
    unclearIds: string[];
    missingSlots: CoreSlot[];
    customId?: string;
    question: string;
  }) => {
    setVerifiedBrief((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        requirements: prev.requirements.map((req) =>
          target.unclearIds.includes(req.id)
            ? { ...req, clarifyingQuestion: target.question }
            : req
        ),
        missingSlots: prev.missingSlots.map((m) =>
          target.missingSlots.includes(m.slot)
            ? { ...m, question: target.question }
            : m
        ),
        customQuestions: (prev.customQuestions ?? []).map((q) =>
          q.id === target.customId ? { ...q, question: target.question } : q
        ),
      };
    });
  };

  const handleAddCustomQuestion = (question: string) => {
    setVerifiedBrief((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        customQuestions: [
          ...(prev.customQuestions ?? []),
          { id: `custom-${Date.now()}`, question },
        ],
      };
    });
    addToast("Custom question added");
  };

  const handleDeleteCustomQuestion = (id: string) => {
    setVerifiedBrief((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        customQuestions: (prev.customQuestions ?? []).filter(
          (q) => q.id !== id
        ),
      };
    });
  };

  const confirmedItems = verifiedBrief
    ? verifiedBrief.requirements.filter((r) => r.status === "confirmed")
    : [];
  const unclearItems = verifiedBrief
    ? verifiedBrief.requirements.filter((r) => r.status === "unclear")
    : [];
  const openMissingCount = verifiedBrief
    ? verifiedBrief.missingSlots.filter((m) => !m.isResolved).length
    : 0;

  const isBriefReady =
    verifiedBrief !== null &&
    openMissingCount === 0 &&
    unclearItems.length === 0;
  const briefMetrics = verifiedBrief
    ? getBriefReadinessMetrics(verifiedBrief)
    : null;

  const confirmedTabCount =
    confirmedItems.length + (verifiedBrief?.deliverables.length ?? 0);
  const allTabCount =
    confirmedTabCount + unclearItems.length + openMissingCount;

  const hasZeroExtractedClaims =
    verifiedBrief !== null &&
    verifiedBrief.requirements.length === 0 &&
    verifiedBrief.deliverables.length === 0;

  return (
    <>
      <div className="min-h-screen overflow-x-hidden bg-[#F8FAFC] text-slate-900 print:hidden">
        <Header
          rawText={rawText}
          verifiedBrief={verifiedBrief}
          isAnalyzing={isAnalyzing}
          onReset={handleReset}
          onOpenExport={() => setIsExportOpen(true)}
          onOpenTour={() => setIsTourOpen(true)}
        />

        <main className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            <InputPane
              rawText={rawText}
              verifiedBrief={verifiedBrief}
              viewMode={viewMode}
              activeSpan={activeSpan}
              activeTone={activeTone}
              activeHighlightTick={activeHighlightTick}
              isAnalyzing={isAnalyzing}
              error={error}
              preflightNotice={preflightNotice}
              onChangeRawText={handleChangeRawText}
              onChangeViewMode={setViewMode}
              onClearHighlight={() => setActiveSpan(null)}
              onSelectSourceQuote={handleSelectSourceQuote}
              onSelectPreset={handleSelectPreset}
              onPasteFromClipboard={handlePasteFromClipboard}
              onClearInput={handleClearInput}
              onTrimToLimit={handleTrimToLimit}
              onDismissPreflightNotice={() => setPreflightNotice(null)}
              onAnalyze={handleAnalyze}
            />
          </div>

          <div className="min-w-0 space-y-5 lg:col-span-7">
            {isAnalyzing ? (
              <DashboardSkeleton />
            ) : !verifiedBrief ? (
              <EmptyStateBlueprint />
            ) : (
              <>
                {/* Dynamic Scope Risk Banner */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3.5 shadow-sm ${
                    isBriefReady
                      ? "border-emerald-200 bg-emerald-50/80"
                      : "border-amber-200 bg-amber-50/70"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {isBriefReady ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    )}
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">
                        {verifiedBrief.projectTitle}
                      </h2>
                      <p
                        className={`mt-0.5 text-xs font-medium ${
                          isBriefReady ? "text-emerald-800" : "text-amber-900"
                        }`}
                      >
                        {buildRiskBannerText(
                          openMissingCount,
                          unclearItems.length
                        )}
                      </p>
                      {briefMetrics && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-md border border-slate-200/80 bg-white/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                            Scope Readiness: {briefMetrics.readinessPercent}%
                          </span>
                          <span className="inline-flex items-center rounded-md border border-slate-200/80 bg-white/90 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                            {briefMetrics.rawWordCount.toLocaleString()} raw{" "}
                            {briefMetrics.rawWordCount === 1 ? "word" : "words"}{" "}
                            → {briefMetrics.verifiedQuotesCount} verified{" "}
                            {briefMetrics.verifiedQuotesCount === 1
                              ? "quote"
                              : "quotes"}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsExportOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Export &amp; Follow-Up
                  </button>
                </div>

                {/* Zero Extractable Claims Empty-Result State */}
                {hasZeroExtractedClaims && (
                  <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 shadow-xs">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <div>
                      <p className="text-xs font-semibold text-amber-950">
                        No project scope items found in this message—all 7
                        pillars remain locked as To be confirmed
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-amber-800">
                        Switch to{" "}
                        <button
                          type="button"
                          onClick={() => setViewMode("edit")}
                          className="font-semibold underline decoration-amber-400 underline-offset-2 hover:text-amber-950"
                        >
                          Edit Brief Text
                        </button>{" "}
                        to paste project requirements, or resolve any pillar
                        manually below.
                      </p>
                    </div>
                  </div>
                )}

                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="tablist"
                    aria-label="Filter scope sections"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeFilter === "all"}
                      onClick={() => setActiveFilter("all")}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        activeFilter === "all"
                          ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      All
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                          activeFilter === "all"
                            ? "bg-slate-700 text-slate-100"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {allTabCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeFilter === "confirmed"}
                      onClick={() => setActiveFilter("confirmed")}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        activeFilter === "confirmed"
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/50"
                      }`}
                    >
                      <CheckCircle2
                        className={`h-3.5 w-3.5 ${
                          activeFilter === "confirmed"
                            ? "text-white"
                            : "text-emerald-600"
                        }`}
                      />
                      Confirmed
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                          activeFilter === "confirmed"
                            ? "bg-emerald-700 text-white"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {confirmedTabCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeFilter === "unclear"}
                      onClick={() => setActiveFilter("unclear")}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        activeFilter === "unclear"
                          ? "border-amber-600 bg-amber-600 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:border-amber-200 hover:bg-amber-50/50"
                      }`}
                    >
                      <AlertTriangle
                        className={`h-3.5 w-3.5 ${
                          activeFilter === "unclear"
                            ? "text-white"
                            : "text-amber-600"
                        }`}
                      />
                      Unclear
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                          activeFilter === "unclear"
                            ? "bg-amber-700 text-white"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {unclearItems.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeFilter === "missing"}
                      onClick={() => setActiveFilter("missing")}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        activeFilter === "missing"
                          ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/50"
                      }`}
                    >
                      <Lock
                        className={`h-3.5 w-3.5 ${
                          activeFilter === "missing"
                            ? "text-white"
                            : "text-indigo-600"
                        }`}
                      />
                      Missing Pillars
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                          activeFilter === "missing"
                            ? "bg-indigo-700 text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {openMissingCount}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Filtered Sections */}
                {(activeFilter === "all" || activeFilter === "confirmed") && (
                  <>
                    <BucketSection
                      variant="confirmed"
                      items={confirmedItems}
                      activeSpan={activeSpan}
                      focusedCardId={focusedCardId}
                      onHighlight={handleHighlight}
                      onUpdate={handleUpdateRequirement}
                      onToggleStatus={handleToggleRequirementStatus}
                      onDelete={handleDeleteRequirement}
                    />

                    <DeliverablesChecklist
                      deliverables={verifiedBrief.deliverables}
                      activeSpan={activeSpan}
                      focusedCardId={focusedCardId}
                      onHighlight={handleHighlight}
                      onToggleCheck={handleToggleDeliverable}
                      onEdit={handleEditDeliverable}
                      onDelete={handleDeleteDeliverable}
                      onAdd={handleAddDeliverable}
                    />
                  </>
                )}

                {(activeFilter === "all" || activeFilter === "unclear") && (
                  <BucketSection
                    variant="unclear"
                    items={unclearItems}
                    activeSpan={activeSpan}
                    focusedCardId={focusedCardId}
                    onHighlight={handleHighlight}
                    onUpdate={handleUpdateRequirement}
                    onToggleStatus={handleToggleRequirementStatus}
                    onDelete={handleDeleteRequirement}
                  />
                )}

                {(activeFilter === "all" || activeFilter === "missing") && (
                  <MissingSlotsSection
                    missingSlots={verifiedBrief.missingSlots}
                    onResolveSlot={handleResolveSlot}
                    onReopenSlot={handleReopenSlot}
                  />
                )}

                {(activeFilter === "all" || activeFilter === "unclear") && (
                  <QuestionsPanel
                    brief={verifiedBrief}
                    onUpdateQuestion={handleUpdateQuestion}
                    onAddCustomQuestion={handleAddCustomQuestion}
                    onDeleteCustomQuestion={handleDeleteCustomQuestion}
                  />
                )}
              </>
            )}
          </div>
        </main>

        {verifiedBrief && (
          <ExportModal
            isOpen={isExportOpen}
            brief={verifiedBrief}
            onClose={() => setIsExportOpen(false)}
            onNotify={addToast}
          />
        )}

        <ProductTour isOpen={isTourOpen} onClose={handleCloseTour} />

        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>

      {/* Dedicated clean print layout for window.print() */}
      {verifiedBrief && (
        <div className="hidden print:block">
          <PrintableBrief brief={verifiedBrief} />
        </div>
      )}
    </>
  );
}

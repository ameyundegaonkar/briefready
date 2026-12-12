import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  GitCompareArrows,
  Link2,
  Lock,
  MessageSquareText,
  Radar,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Header } from "./components/Header";
import { DemoGuideStrip } from "./components/DemoGuideStrip";
import { SAMPLE_PRESETS } from "./lib/presets";
import { InputPane, type HighlightTone } from "./components/InputPane";
import { BucketSection } from "./components/BucketSection";
import { MissingSlotsSection } from "./components/MissingSlotsSection";
import { DomainChecksSection } from "./components/DomainChecksSection";
import { DeliverablesChecklist } from "./components/DeliverablesChecklist";
import { QuestionsPanel } from "./components/QuestionsPanel";
import { DashboardSkeleton } from "./components/DashboardSkeleton";
import { EmptyStateBlueprint } from "./components/EmptyStateBlueprint";
import { ExportModal, type ExportTab } from "./components/ExportModal";
import { ClientReplyModal } from "./components/ClientReplyModal";
import { DiffView } from "./components/DiffView";
import { SignOffView } from "./components/SignOffView";
import { PrintableBrief } from "./components/PrintableBrief";
import { ProductTour } from "./components/ProductTour";
import {
  ToastContainer,
  type ToastMessage,
} from "./components/ToastContainer";
import { findQuoteSpan, verifyBrief } from "./lib/verifier";
import { checkInputPreflight, MAX_BRIEF_CHARS } from "./lib/inputGuard";
import {
  getCachedSampleExtraction,
  getCachedSampleReplyExtraction,
} from "./lib/sampleCache";
import { evaluateDomainChecks } from "./lib/projectProfiles";
import { syncClientReply } from "./lib/replySync";
import { buildQuestionsList } from "./lib/questions";
import { getBriefReadinessMetrics } from "./lib/summaryFormatter";
import { analyzeScopeRisks } from "./lib/riskRadar";
import {
  buildSignOffUrl,
  decodeSignOffHash,
  hasSignOffHash,
} from "./lib/signoffCodec";
import type { SamplePreset } from "./lib/presets";
import {
  CORE_SLOT_LABELS,
  CORE_SLOTS,
  PROJECT_TYPES,
  REQUIREMENT_SLOTS,
  type BriefDelta,
  type CoreSlot,
  type DeliverableItem,
  type ProjectType,
  type QuoteSpan,
  type RawExtractionResponse,
  type SourceOrigin,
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
type BriefVersionView = "v1" | "v2" | "diff";

interface PersistedWorkspace {
  rawText: string;
  v1Brief: VerifiedBrief | null;
  v2Brief: VerifiedBrief | null;
  briefDelta: BriefDelta | null;
  activeBriefView: BriefVersionView;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidQuoteSpan(value: unknown): boolean {
  if (value === null || value === undefined) return true;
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

  return true;
}

function loadPersistedWorkspace(): PersistedWorkspace {
  const empty: PersistedWorkspace = {
    rawText: "",
    v1Brief: null,
    v2Brief: null,
    briefDelta: null,
    activeBriefView: "v1",
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      window.localStorage.removeItem(STORAGE_KEY);
      return empty;
    }

    const rawText = typeof parsed.rawText === "string" ? parsed.rawText : "";

    // Backwards-compatible migration from v1 single-brief key (`verifiedBrief`)
    const candidateV1 = parsed.v1Brief ?? parsed.verifiedBrief;
    let v1Brief: VerifiedBrief | null = null;
    if (candidateV1 !== null && candidateV1 !== undefined) {
      if (isValidVerifiedBrief(candidateV1)) {
        v1Brief = candidateV1;
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
        return empty;
      }
    }

    const v2Brief =
      parsed.v2Brief && isValidVerifiedBrief(parsed.v2Brief)
        ? parsed.v2Brief
        : null;
    const briefDelta =
      isRecord(parsed.briefDelta) &&
      typeof parsed.briefDelta.replyText === "string" &&
      Array.isArray(parsed.briefDelta.newlyAnswered) &&
      Array.isArray(parsed.briefDelta.updatedScope) &&
      Array.isArray(parsed.briefDelta.stillUnanswered)
        ? (parsed.briefDelta as unknown as BriefDelta)
        : null;

    const rawView = parsed.activeBriefView;
    const activeBriefView: BriefVersionView =
      (rawView === "v2" || rawView === "diff") && v2Brief && briefDelta
        ? rawView
        : "v1";

    return { rawText, v1Brief, v2Brief, briefDelta, activeBriefView };
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors.
    }
    return empty;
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
  const [currentHash, setCurrentHash] = useState<string>(
    () => window.location.hash
  );
  const [initial] = useState<PersistedWorkspace>(() => loadPersistedWorkspace());
  const [rawText, setRawText] = useState<string>(initial.rawText);
  const [v1Brief, setV1Brief] = useState<VerifiedBrief | null>(initial.v1Brief);
  const [v2Brief, setV2Brief] = useState<VerifiedBrief | null>(initial.v2Brief);
  const [briefDelta, setBriefDelta] = useState<BriefDelta | null>(
    initial.briefDelta
  );
  const [activeBriefView, setActiveBriefView] = useState<BriefVersionView>(
    initial.activeBriefView
  );
  const [viewMode, setViewMode] = useState<"edit" | "grounding">(
    initial.v1Brief ? "grounding" : "edit"
  );
  const [activeSourceOrigin, setActiveSourceOrigin] =
    useState<SourceOrigin>("initial");
  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");
  const [activeSpan, setActiveSpan] = useState<QuoteSpan | null>(null);
  const [activeTone, setActiveTone] = useState<HighlightTone>("confirmed");
  const [activeHighlightTick, setActiveHighlightTick] = useState(0);
  const [focusedCardId, setFocusedCardId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSyncingReply, setIsSyncingReply] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [preflightNotice, setPreflightNotice] = useState<string | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [exportInitialTab, setExportInitialTab] =
    useState<ExportTab>("markdown");
  const [isReplyModalOpen, setIsReplyModalOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(
    () => !hasSignOffHash(window.location.hash) && !hasSeenTour()
  );
  const [showDemoGuide, setShowDemoGuide] = useState(true);
  const [mobilePane, setMobilePane] = useState<"input" | "brief">("input");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const onHashChange = () => {
      setCurrentHash(window.location.hash);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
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

  const handleCloseTour = useCallback(() => {
    setIsTourOpen(false);
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, "true");
    } catch {
      // Ignore storage errors cleanly.
    }
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedWorkspace = {
        rawText,
        v1Brief,
        v2Brief,
        briefDelta,
        activeBriefView,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors cleanly.
    }
  }, [rawText, v1Brief, v2Brief, briefDelta, activeBriefView]);

  useEffect(() => {
    if (!focusedCardId) return;
    const timer = window.setTimeout(() => {
      setFocusedCardId(null);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [focusedCardId]);

  const activeBrief: VerifiedBrief | null =
    activeBriefView === "v1" || !v2Brief ? v1Brief : v2Brief;

  const updateActiveBrief = useCallback(
    (updater: (prev: VerifiedBrief) => VerifiedBrief) => {
      if (activeBriefView === "v1" || !v2Brief) {
        setV1Brief((prev) => (prev ? updater(prev) : prev));
      } else {
        setV2Brief((prev) => (prev ? updater(prev) : prev));
      }
    },
    [activeBriefView, v2Brief]
  );

  const handleSelectPreset = (preset: SamplePreset) => {
    setRawText(preset.rawText);
    setV1Brief(null);
    setV2Brief(null);
    setBriefDelta(null);
    setActiveBriefView("v1");
    setActiveSourceOrigin("initial");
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
    setV1Brief(null);
    setV2Brief(null);
    setBriefDelta(null);
    setActiveBriefView("v1");
    setActiveSourceOrigin("initial");
    setActiveSpan(null);
    setFocusedCardId(null);
    setActiveFilter("all");
    setViewMode("edit");
    setError(null);
    setReplyError(null);
    setPreflightNotice(null);
    setIsExportOpen(false);
    setIsReplyModalOpen(false);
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
      setRawText(text.replace(/\r\n?/g, "\n"));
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

    // Use client-side sample cache when analyzing a built-in preset
    const cachedSample = getCachedSampleExtraction(rawText);
    if (cachedSample) {
      const verified = verifyBrief(rawText, cachedSample);
      setV1Brief(verified);
      setV2Brief(null);
      setBriefDelta(null);
      setActiveBriefView("v1");
      setActiveSourceOrigin("initial");
      setActiveFilter("all");
      setActiveSpan(null);
      setViewMode("grounding");
      setMobilePane("brief");
      addToast("Brief extracted & verified (cached sample)");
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
      setV1Brief(verified);
      setV2Brief(null);
      setBriefDelta(null);
      setActiveBriefView("v1");
      setActiveSourceOrigin("initial");
      setActiveFilter("all");
      setViewMode("grounding");
      setMobilePane("brief");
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

  const handleSubmitClientReply = async (replyText: string) => {
    if (!v1Brief) return;
    setReplyError(null);

    const cachedReply = getCachedSampleReplyExtraction(replyText);
    if (cachedReply) {
      const synced = syncClientReply(v1Brief, replyText, cachedReply);
      setV2Brief(synced.v2Brief);
      setBriefDelta(synced.delta);
      setActiveBriefView("diff");
      setActiveSourceOrigin("reply");
      setActiveSpan(null);
      setViewMode("grounding");
      setMobilePane("brief");
      setIsReplyModalOpen(false);
      addToast("Client reply verified & v2 brief synced (sample reply)");
      return;
    }

    setIsSyncingReply(true);

    try {
      const openQuestions = buildQuestionsList(v1Brief)
        .filter((q) => q.enabled)
        .map((q) => ({
          slot: q.missingSlots[0] ?? "other",
          label: q.label,
          question: q.question,
        }));
      const existingConfirmed = v1Brief.requirements
        .filter((r) => r.status === "confirmed")
        .map((r) => ({ slot: r.slot, statement: r.statement }));

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: replyText,
          replyContext: {
            projectTitle: v1Brief.projectTitle,
            projectType: v1Brief.projectType ?? "General Software",
            openQuestions,
            existingConfirmed,
          },
        }),
      });

      const contentType = response.headers.get("content-type") ?? "";
      let payload: unknown = null;
      if (contentType.includes("application/json")) {
        payload = await response.json();
      } else {
        throw new Error(`Reply extraction failed (HTTP ${response.status}).`);
      }

      if (!response.ok) {
        const errMessage =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof (payload as { error?: unknown }).error === "string"
            ? (payload as { error: string }).error
            : `Reply extraction failed (HTTP ${response.status}).`;
        throw new Error(errMessage);
      }

      const synced = syncClientReply(
        v1Brief,
        replyText,
        payload as RawExtractionResponse
      );
      setV2Brief(synced.v2Brief);
      setBriefDelta(synced.delta);
      setActiveBriefView("diff");
      setActiveSourceOrigin("reply");
      setActiveSpan(null);
      setViewMode("grounding");
      setMobilePane("brief");
      setIsReplyModalOpen(false);
      addToast("Client reply verified & v2 brief synced");
    } catch (err) {
      setReplyError(
        err instanceof Error ? err.message : "Failed to verify client reply."
      );
    } finally {
      setIsSyncingReply(false);
    }
  };

  const handleHighlight = (
    span: QuoteSpan,
    tone: HighlightTone,
    origin: SourceOrigin = "initial"
  ) => {
    setActiveSourceOrigin(origin);
    setActiveSpan(span);
    setActiveTone(tone);
    setActiveHighlightTick((prev) => prev + 1);
    setViewMode("grounding");
    setMobilePane("input");
  };

  const handleSelectSourceQuote = (
    cardId: string,
    span: QuoteSpan,
    tone: HighlightTone,
    origin: SourceOrigin
  ) => {
    setActiveSourceOrigin(origin);
    setActiveSpan(span);
    setActiveTone(tone);
    setActiveHighlightTick((prev) => prev + 1);

    if (activeBriefView === "diff") {
      setActiveBriefView("v2");
    }

    if (activeFilter !== "all") {
      const targetTab: FilterTab =
        tone === "unclear" ? "unclear" : "confirmed";
      if (activeFilter !== targetTab) {
        setActiveFilter(targetTab);
      }
    }

    setFocusedCardId(cardId);
    setMobilePane("brief");
    window.setTimeout(() => {
      const el = document.getElementById(`card-${cardId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 60);
  };

  const handleChangeProjectType = (nextType: ProjectType) => {
    updateActiveBrief((prev) => ({
      ...prev,
      projectType: nextType,
      projectTypeOverridden: true,
      domainChecks: evaluateDomainChecks(
        prev.rawText,
        nextType,
        prev.requirements,
        prev.domainChecks
      ),
    }));
    addToast(`Project profile set to ${nextType}`, "info");
  };

  const handleUpdateRequirement = (
    id: string,
    patch: Partial<
      Pick<VerifiedRequirement, "statement" | "slot" | "clarifyingQuestion">
    >
  ) => {
    updateActiveBrief((prev) => ({
      ...prev,
      requirements: prev.requirements.map((req) =>
        req.id === id ? { ...req, ...patch } : req
      ),
    }));
  };

  const handleToggleRequirementStatus = (
    id: string,
    nextStatus: "confirmed" | "unclear"
  ) => {
    updateActiveBrief((prev) => {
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
    updateActiveBrief((prev) => {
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
    updateActiveBrief((prev) => ({
      ...prev,
      missingSlots: prev.missingSlots.map((m) =>
        m.slot === slot ? { ...m, isResolved: true, userAnswer: answer } : m
      ),
    }));
    addToast("Pillar confirmed");
  };

  const handleReopenSlot = (slot: CoreSlot) => {
    updateActiveBrief((prev) => ({
      ...prev,
      missingSlots: prev.missingSlots.map((m) =>
        m.slot === slot ? { ...m, isResolved: false } : m
      ),
    }));
    addToast("Pillar reopened for review", "info");
  };

  const handleResolveDomainCheck = (id: string, answer: string) => {
    updateActiveBrief((prev) => ({
      ...prev,
      domainChecks: (prev.domainChecks ?? []).map((dc) =>
        dc.id === id ? { ...dc, isResolved: true, userAnswer: answer } : dc
      ),
    }));
    addToast("Profile check confirmed");
  };

  const handleReopenDomainCheck = (id: string) => {
    updateActiveBrief((prev) => ({
      ...prev,
      domainChecks: (prev.domainChecks ?? []).map((dc) =>
        dc.id === id ? { ...dc, isResolved: false } : dc
      ),
    }));
  };

  const handleToggleDeliverable = (id: string) => {
    updateActiveBrief((prev) => ({
      ...prev,
      deliverables: prev.deliverables.map((d) =>
        d.id === id ? { ...d, checked: !d.checked } : d
      ),
    }));
  };

  const handleEditDeliverable = (id: string, itemText: string) => {
    updateActiveBrief((prev) => ({
      ...prev,
      deliverables: prev.deliverables.map((d) =>
        d.id === id ? { ...d, item: itemText } : d
      ),
    }));
  };

  const handleDeleteDeliverable = (id: string) => {
    updateActiveBrief((prev) => ({
      ...prev,
      deliverables: prev.deliverables.filter((d) => d.id !== id),
    }));
    addToast("Deliverable removed", "info");
  };

  const handleAddDeliverable = (itemText: string) => {
    updateActiveBrief((prev) => {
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
        sourceOrigin: "initial",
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
    domainCheckId?: string;
    customId?: string;
    question: string;
  }) => {
    updateActiveBrief((prev) => ({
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
      domainChecks: (prev.domainChecks ?? []).map((dc) =>
        dc.id === target.domainCheckId
          ? { ...dc, question: target.question }
          : dc
      ),
      customQuestions: (prev.customQuestions ?? []).map((q) =>
        q.id === target.customId ? { ...q, question: target.question } : q
      ),
    }));
  };

  const handleToggleQuestion = (key: string) => {
    updateActiveBrief((prev) => {
      const current = prev.questionConfig ?? { disabledKeys: [], order: [] };
      const disabledSet = new Set(current.disabledKeys);
      if (disabledSet.has(key)) {
        disabledSet.delete(key);
      } else {
        disabledSet.add(key);
      }
      return {
        ...prev,
        questionConfig: {
          ...current,
          disabledKeys: Array.from(disabledSet),
        },
      };
    });
  };

  const handleMoveQuestion = (
    key: string,
    direction: "up" | "down",
    orderedKeys: string[]
  ) => {
    const idx = orderedKeys.indexOf(key);
    if (idx === -1) return;
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= orderedKeys.length) return;

    const nextOrder = [...orderedKeys];
    [nextOrder[idx], nextOrder[swapIdx]] = [nextOrder[swapIdx], nextOrder[idx]];

    updateActiveBrief((prev) => {
      const current = prev.questionConfig ?? { disabledKeys: [], order: [] };
      return {
        ...prev,
        questionConfig: {
          ...current,
          order: nextOrder,
        },
      };
    });
  };

  const handleAddCustomQuestion = (question: string) => {
    updateActiveBrief((prev) => ({
      ...prev,
      customQuestions: [
        ...(prev.customQuestions ?? []),
        { id: `custom-${Date.now()}`, question },
      ],
    }));
    addToast("Custom question added");
  };

  const handleDeleteCustomQuestion = (id: string) => {
    updateActiveBrief((prev) => ({
      ...prev,
      customQuestions: (prev.customQuestions ?? []).filter((q) => q.id !== id),
    }));
  };

  // Read-only Shareable Client Sign-Off Route
  if (hasSignOffHash(currentHash)) {
    const decoded = decodeSignOffHash(currentHash);
    return (
      <SignOffView
        payload={decoded}
        onExit={() => {
          window.history.replaceState(
            null,
            "",
            `${window.location.pathname}${window.location.search}`
          );
          setCurrentHash("");
        }}
      />
    );
  }

  const confirmedItems = activeBrief
    ? activeBrief.requirements.filter((r) => r.status === "confirmed")
    : [];
  const unclearItems = activeBrief
    ? activeBrief.requirements.filter((r) => r.status === "unclear")
    : [];
  const openMissingCount = activeBrief
    ? activeBrief.missingSlots.filter((m) => !m.isResolved).length
    : 0;
  const openDomainCount = activeBrief
    ? (activeBrief.domainChecks ?? []).filter(
        (dc) => !dc.isCovered && !dc.isResolved
      ).length
    : 0;

  const isBriefReady =
    activeBrief !== null &&
    openMissingCount === 0 &&
    unclearItems.length === 0;
  const briefMetrics = activeBrief
    ? getBriefReadinessMetrics(activeBrief)
    : null;

  const confirmedTabCount =
    confirmedItems.length + (activeBrief?.deliverables.length ?? 0);
  const allTabCount =
    confirmedTabCount + unclearItems.length + openMissingCount + openDomainCount;

  const hasZeroExtractedClaims =
    activeBrief !== null &&
    activeBrief.requirements.length === 0 &&
    activeBrief.deliverables.length === 0;

  const criticalBlockingLabels: string[] = [];
  if (activeBrief) {
    const blockingSet = new Set<string>();
    const criticalSlots = new Set<CoreSlot>([
      "budget",
      "timeline",
      "deliverables",
    ]);

    for (const m of activeBrief.missingSlots) {
      if (!m.isResolved && criticalSlots.has(m.slot)) {
        blockingSet.add(m.label);
      }
    }
    for (const r of activeBrief.requirements) {
      const isConflict = r.verificationBadge.startsWith("Conflict detected");
      const isCriticalUnclear =
        r.status === "unclear" &&
        r.slot !== "other" &&
        criticalSlots.has(r.slot);
      if (isConflict || isCriticalUnclear) {
        const label =
          r.slot === "other" ? "Additional Scope" : CORE_SLOT_LABELS[r.slot];
        blockingSet.add(label);
      }
    }
    criticalBlockingLabels.push(...blockingSet);
  }
  const criticalDecisionsNeeded = criticalBlockingLabels.length;

  const handleOpenExport = (tab: ExportTab = "markdown") => {
    setExportInitialTab(tab);
    setIsExportOpen(true);
  };

  const handleCopyQuickSignOffLink = async () => {
    if (!activeBrief) return;
    const url = buildSignOffUrl(activeBrief);
    try {
      await navigator.clipboard.writeText(url);
      addToast("Shareable sign-off link copied");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      addToast("Shareable sign-off link copied");
    }
  };

  const handleOpenQuickSignOffTab = () => {
    if (!activeBrief) return;
    const signOffUrl = buildSignOffUrl(activeBrief);
    window.open(signOffUrl, "_blank", "noopener,noreferrer");
  };

  const handleOpenReplyModal = () => {
    setReplyError(null);
    setIsReplyModalOpen(true);
  };

  const handleChangeBriefView = (nextView: BriefVersionView) => {
    setActiveBriefView(nextView);
    setActiveSpan(null);
    if (nextView === "v1") {
      setActiveSourceOrigin("initial");
    } else if (nextView === "diff") {
      setActiveSourceOrigin("reply");
    }
    setMobilePane("brief");
  };

  const handleDemoStep1 = () => {
    setMobilePane("input");
    if (rawText.trim().length > 0 && !isAnalyzing) {
      void handleAnalyze();
      return;
    }
    if (SAMPLE_PRESETS[0]) {
      handleSelectPreset(SAMPLE_PRESETS[0]);
      setViewMode("edit");
    }
  };

  const scopeRisks = activeBrief ? analyzeScopeRisks(activeBrief) : [];

  return (
    <>
      <div className="min-h-screen overflow-x-hidden bg-[#F8FAFC] text-[#0F172A] print:hidden">
        <Header
          rawText={rawText}
          verifiedBrief={activeBrief}
          hasV2={Boolean(v2Brief && briefDelta)}
          activeBriefView={activeBriefView}
          isAnalyzing={isAnalyzing}
          onChangeBriefView={handleChangeBriefView}
          onOpenReplyModal={handleOpenReplyModal}
          onOpenSignOff={handleOpenQuickSignOffTab}
          onReset={handleReset}
          onOpenExport={() => handleOpenExport("markdown")}
          onOpenTour={() => setIsTourOpen(true)}
        />

        {showDemoGuide && (
          <DemoGuideStrip
            hasBrief={Boolean(v1Brief)}
            hasSyncedReply={Boolean(v2Brief && briefDelta)}
            isReadyForSignOff={Boolean(
              activeBrief && criticalDecisionsNeeded === 0
            )}
            onStep1={handleDemoStep1}
            onStep2={handleOpenReplyModal}
            onStep3={handleOpenQuickSignOffTab}
            onDismiss={() => setShowDemoGuide(false)}
          />
        )}

        {/* Mobile / Tablet Pane Switcher (<1024px) */}
        <div className="mx-auto max-w-[1600px] px-4 pt-3 sm:px-6 lg:hidden">
          <div className="grid grid-cols-2 rounded-lg border border-[#E2E8F0] bg-white p-1">
            <button
              type="button"
              onClick={() => setMobilePane("input")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                mobilePane === "input"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:text-[#0F172A]"
              }`}
            >
              Client Input
            </button>
            <button
              type="button"
              onClick={() => setMobilePane("brief")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                mobilePane === "brief"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:text-[#0F172A]"
              }`}
            >
              <span>Verified Brief</span>
              {activeBrief && (
                <span
                  className={`rounded px-1.5 py-0.2 font-mono text-[10px] tabular-nums ${
                    mobilePane === "brief"
                      ? "bg-blue-500 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {7 - openMissingCount}/7
                </span>
              )}
            </button>
          </div>
        </div>

        <main className="mx-auto grid max-w-[1600px] grid-cols-1 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,45%)_minmax(0,55%)]">
          <div
            className={`min-w-0 ${
              mobilePane === "input" ? "block" : "hidden lg:block"
            }`}
          >
            <InputPane
              rawText={rawText}
              replyText={briefDelta?.replyText ?? null}
              verifiedBrief={activeBrief}
              viewMode={viewMode}
              activeSourceOrigin={activeSourceOrigin}
              activeSpan={activeSpan}
              activeTone={activeTone}
              activeHighlightTick={activeHighlightTick}
              isAnalyzing={isAnalyzing}
              error={error}
              preflightNotice={preflightNotice}
              onChangeRawText={handleChangeRawText}
              onChangeViewMode={setViewMode}
              onChangeSourceOrigin={(origin) => {
                setActiveSourceOrigin(origin);
                setActiveSpan(null);
              }}
              onClearHighlight={() => setActiveSpan(null)}
              onSelectSourceQuote={handleSelectSourceQuote}
              onSelectPreset={handleSelectPreset}
              onPasteFromClipboard={handlePasteFromClipboard}
              onClearInput={handleClearInput}
              onTrimToLimit={handleTrimToLimit}
              onDismissPreflightNotice={() => setPreflightNotice(null)}
              onNotify={addToast}
              onAnalyze={handleAnalyze}
            />
          </div>

          <div
            className={`min-w-0 space-y-4 ${
              mobilePane === "brief" ? "block" : "hidden lg:block"
            }`}
          >
            {isAnalyzing ? (
              <DashboardSkeleton />
            ) : !activeBrief ? (
              <EmptyStateBlueprint />
            ) : (
              <>
                {/* Kickoff Readiness Gate Banner */}
                {criticalDecisionsNeeded > 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50/70 px-4 py-3">
                    <div className="flex items-start gap-2.5">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <div>
                        <p className="text-xs font-semibold text-rose-950">
                          Kickoff Blocked —{" "}
                          <span className="font-mono tabular-nums">
                            {criticalDecisionsNeeded}
                          </span>{" "}
                          Critical{" "}
                          {criticalDecisionsNeeded === 1
                            ? "Decision"
                            : "Decisions"}{" "}
                          Needed
                        </p>
                        <p className="mt-0.5 text-[11px] text-rose-800">
                          Unresolved:{" "}
                          <span className="font-medium">
                            {criticalBlockingLabels.join(", ")}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleOpenReplyModal}
                        className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-800 transition-colors hover:bg-rose-50"
                      >
                        <GitCompareArrows className="h-3.5 w-3.5" />
                        Client Reply Re-Sync
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenExport("followup")}
                        className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-rose-700"
                      >
                        <MessageSquareText className="h-3.5 w-3.5" />
                        Export Questions
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <p className="text-xs font-semibold text-emerald-950">
                          Ready for Kickoff — Scope Verified
                        </p>
                        <p className="mt-0.5 text-[11px] text-emerald-800">
                          Budget, Timeline, and Core Deliverables are grounded
                          with zero conflicts.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleOpenQuickSignOffTab}
                        className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-white px-3 py-1.5 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open Sign-Off
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyQuickSignOffLink}
                        className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700"
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        Copy Sign-Off Link
                      </button>
                    </div>
                  </div>
                )}

                {/* Deterministic Scope Risk & Red-Flag Radar */}
                <div className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-3">
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <Radar className="h-3.5 w-3.5 text-blue-600" />
                    Scope Risk &amp; Red-Flag Radar
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {scopeRisks.map((risk) => {
                      const badgeClasses =
                        risk.severity === "high"
                          ? "border-rose-200 bg-rose-50/60 text-rose-950"
                          : risk.severity === "medium"
                            ? "border-amber-200 bg-amber-50/60 text-amber-950"
                            : "border-emerald-200 bg-emerald-50/60 text-emerald-950";
                      const dotClasses =
                        risk.severity === "high"
                          ? "bg-rose-500"
                          : risk.severity === "medium"
                            ? "bg-amber-500"
                            : "bg-emerald-500";
                      return (
                        <div
                          key={risk.id}
                          className={`rounded-md border px-3 py-2 ${badgeClasses}`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-medium">
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClasses}`}
                            />
                            <span>{risk.title}</span>
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-slate-600">
                            {risk.mitigation}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic Scope Summary Card */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white px-4 py-3.5">
                  <div className="flex items-start gap-2.5">
                    {isBriefReady ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold tracking-tight text-[#0F172A]">
                          {activeBrief.projectTitle}
                        </h2>

                        {/* Project Type Auto-Detected Badge + Override */}
                        <label className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          <span className="text-slate-500">Type:</span>
                          <select
                            aria-label="Project Type"
                            value={
                              activeBrief.projectType ?? "General Software"
                            }
                            onChange={(e) =>
                              handleChangeProjectType(
                                e.target.value as ProjectType
                              )
                            }
                            className="cursor-pointer bg-transparent font-medium text-[#0F172A] focus:outline-none"
                          >
                            {PROJECT_TYPES.map((type) => (
                              <option key={type} value={type}>
                                {type}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <p
                        className={`mt-0.5 text-xs font-medium ${
                          isBriefReady ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        {buildRiskBannerText(
                          openMissingCount,
                          unclearItems.length
                        )}
                      </p>

                      {briefMetrics && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#0F172A]">
                            Scope Readiness: {briefMetrics.readinessPercent}%
                          </span>
                          <span className="inline-flex items-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-slate-600">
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

                  {/* Unified Right-Pane Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenReplyModal}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0F172A]"
                    >
                      <GitCompareArrows className="h-3.5 w-3.5 text-blue-600" />
                      Sync Client Reply
                    </button>
                    {criticalDecisionsNeeded > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handleOpenQuickSignOffTab}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0F172A]"
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-blue-600" />
                          Open Sign-Off
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyQuickSignOffLink}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0F172A]"
                        >
                          <Link2 className="h-3.5 w-3.5 text-slate-500" />
                          Copy Sign-Off Link
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Mobile/Tablet v1 | v2 | Diff Switcher (Desktop lives in Header) */}
                {v2Brief && briefDelta && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 md:hidden">
                    <span className="text-xs font-medium text-slate-600">
                      Brief Version:
                    </span>
                    <div
                      role="tablist"
                      aria-label="Mobile brief version switcher"
                      className="inline-flex rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-0.5"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeBriefView === "v1"}
                        onClick={() => handleChangeBriefView("v1")}
                        className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                          activeBriefView === "v1"
                            ? "bg-white text-[#0F172A] shadow-2xs"
                            : "text-slate-600 hover:text-[#0F172A]"
                        }`}
                      >
                        v1 Brief
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeBriefView === "v2"}
                        onClick={() => handleChangeBriefView("v2")}
                        className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                          activeBriefView === "v2"
                            ? "bg-white text-[#0F172A] shadow-2xs"
                            : "text-slate-600 hover:text-[#0F172A]"
                        }`}
                      >
                        v2 Updated
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeBriefView === "diff"}
                        onClick={() => handleChangeBriefView("diff")}
                        className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                          activeBriefView === "diff"
                            ? "bg-blue-600 text-white"
                            : "text-slate-600 hover:text-[#0F172A]"
                        }`}
                      >
                        <GitCompareArrows className="h-3 w-3" />
                        v1 → v2 Diff
                      </button>
                    </div>
                  </div>
                )}

                {activeBriefView === "diff" && briefDelta ? (
                  <DiffView
                    delta={briefDelta}
                    onHighlightReply={(span, tone) =>
                      handleHighlight(span, tone, "reply")
                    }
                  />
                ) : (
                  <>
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
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            activeFilter === "all"
                              ? "border-[#0F172A] bg-[#0F172A] text-white"
                              : "border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          All
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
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
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            activeFilter === "confirmed"
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-[#E2E8F0] bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/50"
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
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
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
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            activeFilter === "unclear"
                              ? "border-amber-600 bg-amber-600 text-white"
                              : "border-[#E2E8F0] bg-white text-slate-700 hover:border-amber-200 hover:bg-amber-50/50"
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
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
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
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            activeFilter === "missing"
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-[#E2E8F0] bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50/50"
                          }`}
                        >
                          <Lock
                            className={`h-3.5 w-3.5 ${
                              activeFilter === "missing"
                                ? "text-white"
                                : "text-blue-600"
                            }`}
                          />
                          Missing Pillars
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                              activeFilter === "missing"
                                ? "bg-blue-700 text-white"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {openMissingCount}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Filtered Sections */}
                    {(activeFilter === "all" ||
                      activeFilter === "confirmed") && (
                      <>
                        <BucketSection
                          variant="confirmed"
                          items={confirmedItems}
                          activeSpan={activeSpan}
                          activeSourceOrigin={activeSourceOrigin}
                          focusedCardId={focusedCardId}
                          onHighlight={handleHighlight}
                          onUpdate={handleUpdateRequirement}
                          onToggleStatus={handleToggleRequirementStatus}
                          onDelete={handleDeleteRequirement}
                        />

                        <DeliverablesChecklist
                          deliverables={activeBrief.deliverables}
                          activeSpan={activeSpan}
                          activeSourceOrigin={activeSourceOrigin}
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
                        activeSourceOrigin={activeSourceOrigin}
                        focusedCardId={focusedCardId}
                        onHighlight={handleHighlight}
                        onUpdate={handleUpdateRequirement}
                        onToggleStatus={handleToggleRequirementStatus}
                        onDelete={handleDeleteRequirement}
                      />
                    )}

                    {(activeFilter === "all" || activeFilter === "missing") && (
                      <>
                        <MissingSlotsSection
                          missingSlots={activeBrief.missingSlots}
                          onResolveSlot={handleResolveSlot}
                          onReopenSlot={handleReopenSlot}
                        />

                        {(activeBrief.domainChecks ?? []).length > 0 && (
                          <DomainChecksSection
                            projectType={
                              activeBrief.projectType ?? "General Software"
                            }
                            domainChecks={activeBrief.domainChecks ?? []}
                            onHighlight={handleHighlight}
                            onResolveCheck={handleResolveDomainCheck}
                            onReopenCheck={handleReopenDomainCheck}
                          />
                        )}
                      </>
                    )}

                    {(activeFilter === "all" || activeFilter === "unclear") && (
                      <QuestionsPanel
                        brief={activeBrief}
                        onUpdateQuestion={handleUpdateQuestion}
                        onToggleQuestion={handleToggleQuestion}
                        onMoveQuestion={handleMoveQuestion}
                        onAddCustomQuestion={handleAddCustomQuestion}
                        onDeleteCustomQuestion={handleDeleteCustomQuestion}
                      />
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </main>

        {activeBrief && (
          <ExportModal
            isOpen={isExportOpen}
            brief={activeBrief}
            initialTab={exportInitialTab}
            onClose={() => setIsExportOpen(false)}
            onNotify={addToast}
          />
        )}

        {v1Brief && (
          <ClientReplyModal
            isOpen={isReplyModalOpen}
            v1Brief={v1Brief}
            isSyncing={isSyncingReply}
            error={replyError}
            onClose={() => setIsReplyModalOpen(false)}
            onSubmitReply={handleSubmitClientReply}
          />
        )}

        <ProductTour isOpen={isTourOpen} onClose={handleCloseTour} />

        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>

      {/* Dedicated clean print layout for window.print() */}
      {activeBrief && (
        <div className="hidden print:block">
          <PrintableBrief brief={activeBrief} />
        </div>
      )}
    </>
  );
}

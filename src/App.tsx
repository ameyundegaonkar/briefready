import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Header } from "./components/Header";
import { OutputToolbar, type BriefVersionView } from "./components/OutputToolbar";
import {
  MULTI_DOC_CONFLICT_PRESET,
  SAMPLE_PRESETS,
} from "./lib/presets";
import { InputPane, type HighlightTone } from "./components/InputPane";
import { BucketSection } from "./components/BucketSection";
import { MissingSlotsSection } from "./components/MissingSlotsSection";
import { DomainChecksSection } from "./components/DomainChecksSection";
import { DeliverablesChecklist } from "./components/DeliverablesChecklist";
import { CrossDocumentConflictsPanel } from "./components/CrossDocumentConflictsPanel";
import { AssumptionsSection } from "./components/AssumptionsSection";
import { FeasibilitySimulatorPanel } from "./components/FeasibilitySimulatorPanel";
import {
  ExecutionExportModal,
  type ExecutionTab,
} from "./components/ExecutionExportModal";
import { ScopeCreepShieldPanel } from "./components/ScopeCreepShieldPanel";
import { QuestionsPanel } from "./components/QuestionsPanel";
import { DashboardSkeleton } from "./components/DashboardSkeleton";
import { EmptyStateBlueprint } from "./components/EmptyStateBlueprint";
import { ExportModal, type ExportTab } from "./components/ExportModal";
import { ClientReplyModal } from "./components/ClientReplyModal";
import { DiffView } from "./components/DiffView";
import { SignOffView } from "./components/SignOffView";
import { PrintableBrief } from "./components/PrintableBrief";
import { SpotlightTour } from "./components/SpotlightTour";
import {
  ToastContainer,
  type ToastMessage,
} from "./components/ToastContainer";
import {
  findQuoteSpan,
  resolveCrossDocumentConflict,
  verifyBrief,
} from "./lib/verifier";
import { checkInputPreflight, MAX_BRIEF_CHARS } from "./lib/inputGuard";
import {
  getCachedMultiSourceExtraction,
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
  getBriefId,
  hasSignOffHash,
} from "./lib/signoffCodec";
import {
  buildAnalysisCacheKey,
  computeFastInputHash,
  getCachedClientBrief,
  getCachedRawReply,
  setCachedClientBrief,
  setCachedRawReply,
} from "./lib/responseCache";
import { fetchSignOffState } from "./lib/signoffSync";
import { buildExecutionCsv } from "./lib/executionExport";
import {
  sanitizeDiscoverySources,
  sanitizeVerifiedBrief,
} from "./lib/briefSanitizer";
import type { SamplePreset } from "./lib/presets";
import {
  CORE_SLOT_LABELS,
  CORE_SLOTS,
  type BriefDelta,
  type CoreSlot,
  type DeliverableItem,
  type DiscoverySource,
  type ModelAttemptError,
  type ProjectType,
  type QuoteSpan,
  type RawExtractionResponse,
  type SignOffSyncState,
  type SimulatorOverrides,
  type SourceOrigin,
  type VerifiedBrief,
  type VerifiedRequirement,
} from "./types/brief";

const STORAGE_KEY = "briefready_workspace_v3";
const TOUR_STORAGE_KEY = "briefready_tour_completed";

function hasCompletedTour(): boolean {
  try {
    return Boolean(window.localStorage.getItem(TOUR_STORAGE_KEY));
  } catch {
    return false;
  }
}

type FilterTab = "all" | "confirmed" | "unclear" | "missing";

interface PersistedWorkspace {
  rawText: string;
  sources?: DiscoverySource[];
  v1Brief: VerifiedBrief | null;
  v2Brief: VerifiedBrief | null;
  briefDelta: BriefDelta | null;
  activeBriefView: BriefVersionView;
  userCleared?: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function loadPersistedWorkspace(): PersistedWorkspace {
  const empty: PersistedWorkspace = {
    rawText: "",
    v1Brief: null,
    v2Brief: null,
    briefDelta: null,
    activeBriefView: "v1",
    userCleared: false,
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return empty;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      window.localStorage.removeItem(STORAGE_KEY);
      return empty;
    }

    const rawText = typeof parsed.rawText === "string" ? parsed.rawText : "";
    const sources = sanitizeDiscoverySources(parsed.sources);
    const userCleared = parsed.userCleared === true;

    const candidateV1 = parsed.v1Brief ?? parsed.verifiedBrief;
    let v1Brief: VerifiedBrief | null = null;
    if (candidateV1 !== null && candidateV1 !== undefined) {
      v1Brief = sanitizeVerifiedBrief(candidateV1);
      if (!v1Brief) {
        window.localStorage.removeItem(STORAGE_KEY);
        return empty;
      }
    }

    const v2Brief = parsed.v2Brief ? sanitizeVerifiedBrief(parsed.v2Brief) : null;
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
        : rawView === "simulator" && v1Brief
          ? "simulator"
          : "v1";

    return {
      rawText,
      sources,
      v1Brief,
      v2Brief,
      briefDelta,
      activeBriefView,
      userCleared,
    };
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
    return "All 7 key project details are confirmed — ready for client approval";
  }

  const parts: string[] = [];
  if (openMissingCount > 0) {
    parts.push(
      `${openMissingCount} key ${
        openMissingCount === 1 ? "detail" : "details"
      } missing`
    );
  }
  if (unclearCount > 0) {
    parts.push(
      `${unclearCount} ${
        unclearCount === 1 ? "item needs" : "items need"
      } clearer details`
    );
  }

  return `${parts.join(" and ")} before starting work`;
}

export default function App() {
  const [currentHash, setCurrentHash] = useState<string>(
    () => window.location.hash
  );
  const [initial] = useState<PersistedWorkspace>(() => loadPersistedWorkspace());
  const [rawText, setRawText] = useState<string>(initial.rawText);
  const [sources, setSources] = useState<DiscoverySource[]>(
    initial.sources ?? []
  );
  const [activeSourceId, setActiveSourceId] = useState<string | null>(
    () =>
      initial.sources?.[0]?.sourceId ??
      initial.v1Brief?.sources?.[0]?.sourceId ??
      null
  );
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
  const [isExecutionExportOpen, setIsExecutionExportOpen] = useState(false);
  const [executionInitialTab, setExecutionInitialTab] =
    useState<ExecutionTab>("csv");
  const [signOffState, setSignOffState] = useState<SignOffSyncState | null>(
    null
  );
  const [isRefreshingSignOff, setIsRefreshingSignOff] = useState(false);
  const [isReplyModalOpen, setIsReplyModalOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(
    () => !hasSignOffHash(window.location.hash) && !hasCompletedTour()
  );
  const [showAllRisks, setShowAllRisks] = useState(false);
  const [expandedRiskId, setExpandedRiskId] = useState<string | null>(null);
  const [showModelDiagnostics, setShowModelDiagnostics] = useState(false);
  const [samplePulseTick, setSamplePulseTick] = useState(0);
  const [userCleared, setUserCleared] = useState(
    Boolean(initial.userCleared)
  );
  const [mobilePane, setMobilePane] = useState<"input" | "brief">("input");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const isAnalyzingLockRef = useRef(false);
  const lastAnalyzeAtRef = useRef(0);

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

  useEffect(() => {
    try {
      const payload: PersistedWorkspace = {
        rawText,
        sources,
        v1Brief,
        v2Brief,
        briefDelta,
        activeBriefView,
        userCleared,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors cleanly.
    }
  }, [rawText, sources, v1Brief, v2Brief, briefDelta, activeBriefView, userCleared]);

  useEffect(() => {
    if (!focusedCardId) return;
    const timer = window.setTimeout(() => {
      setFocusedCardId(null);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [focusedCardId]);

  const activeBrief: VerifiedBrief | null =
    activeBriefView === "v1" || !v2Brief ? v1Brief : v2Brief;
  const activeBriefId = activeBrief ? getBriefId(activeBrief) : null;

  const refreshSignOffStatus = useCallback(
    async (manual = false) => {
      if (!activeBriefId) return;
      if (manual) setIsRefreshingSignOff(true);
      try {
        const { state } = await fetchSignOffState(activeBriefId);
        setSignOffState(state);
        if (manual) {
          addToast(
            state?.approved
              ? `Synced: Approved by ${state.approvedBy}`
              : "Checked approval status — awaiting client sign-off",
            state?.approved ? "success" : "info"
          );
        }
      } catch {
        if (manual) {
          addToast("Unable to reach sign-off sync — using local status", "info");
        }
      } finally {
        if (manual) setIsRefreshingSignOff(false);
      }
    },
    [activeBriefId, addToast]
  );

  useEffect(() => {
    if (!activeBriefId) {
      setSignOffState(null);
      return;
    }
    void refreshSignOffStatus(false);
    const interval = window.setInterval(() => {
      void refreshSignOffStatus(false);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [activeBriefId, refreshSignOffStatus]);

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
    if (isAnalyzingLockRef.current || isAnalyzing) {
      return;
    }

    setUserCleared(false);
    setSources([]);
    setActiveSourceId(null);
    setRawText(preset.rawText);
    setV1Brief(null);
    setV2Brief(null);
    setBriefDelta(null);
    setActiveBriefView("v1");
    setActiveSourceOrigin("initial");
    setActiveSpan(null);
    setFocusedCardId(null);
    setActiveFilter("all");
    setShowAllRisks(false);
    setExpandedRiskId(null);
    setError(null);
    setReplyError(null);
    setPreflightNotice(null);
    setViewMode("edit");
    setMobilePane("input");
    setSamplePulseTick((prev) => prev + 1);
    addToast(
      `Loaded "${preset.label}" — click Extract Project Brief when ready`,
      "info"
    );
  };

  const handleSelectMultiDocPreset = () => {
    if (isAnalyzingLockRef.current || isAnalyzing) {
      return;
    }

    const clonedSources: DiscoverySource[] = MULTI_DOC_CONFLICT_PRESET.sources.map(
      (src) => ({ ...src })
    );
    setUserCleared(false);
    setSources(clonedSources);
    setActiveSourceId(clonedSources[0]?.sourceId ?? null);
    setRawText(clonedSources.map((s) => s.text).join("\n\n"));
    setV1Brief(null);
    setV2Brief(null);
    setBriefDelta(null);
    setActiveBriefView("v1");
    setActiveSourceOrigin("initial");
    setActiveSpan(null);
    setFocusedCardId(null);
    setActiveFilter("all");
    setShowAllRisks(false);
    setExpandedRiskId(null);
    setError(null);
    setReplyError(null);
    setPreflightNotice(null);
    setViewMode("edit");
    setMobilePane("input");
    setSamplePulseTick((prev) => prev + 1);
    addToast(
      "Loaded 3 discovery sources with deliberate conflicts — click Extract Project Brief when ready",
      "info"
    );
  };

  const handleReset = () => {
    isAnalyzingLockRef.current = false;
    setIsAnalyzing(false);
    setUserCleared(true);
    setRawText("");
    setSources([]);
    setActiveSourceId(null);
    setV1Brief(null);
    setV2Brief(null);
    setBriefDelta(null);
    setSignOffState(null);
    setActiveBriefView("v1");
    setActiveSourceOrigin("initial");
    setActiveSpan(null);
    setFocusedCardId(null);
    setActiveFilter("all");
    setShowAllRisks(false);
    setExpandedRiskId(null);
    setShowModelDiagnostics(false);
    setViewMode("edit");
    setMobilePane("input");
    setError(null);
    setReplyError(null);
    setPreflightNotice(null);
    setIsExportOpen(false);
    setIsExecutionExportOpen(false);
    setIsReplyModalOpen(false);
    setIsTourOpen(false);
    addToast("Workspace cleared", "info");
  };

  const handleChangeRawText = (value: string) => {
    const MAX_SAFE_TEXTAREA_CHARS = 30_000;
    if (value.length > MAX_SAFE_TEXTAREA_CHARS) {
      setRawText(value.slice(0, MAX_SAFE_TEXTAREA_CHARS));
      setUserCleared(false);
      setPreflightNotice(
        `Very large input truncated cleanly to ${MAX_SAFE_TEXTAREA_CHARS.toLocaleString()} characters. Click "Trim to limit" to narrow to ${MAX_BRIEF_CHARS.toLocaleString()} characters before analyzing.`
      );
      if (error) setError(null);
      return;
    }
    setRawText(value);
    if (value.trim().length > 0) {
      setUserCleared(false);
    }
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
      const normalized = text.replace(/\r\n?/g, "\n");
      const MAX_SAFE_TEXTAREA_CHARS = 30_000;
      setUserCleared(false);
      if (normalized.length > MAX_SAFE_TEXTAREA_CHARS) {
        setRawText(normalized.slice(0, MAX_SAFE_TEXTAREA_CHARS));
        setPreflightNotice(
          `Very large clipboard paste truncated cleanly to ${MAX_SAFE_TEXTAREA_CHARS.toLocaleString()} characters. Click "Trim to limit" to narrow to ${MAX_BRIEF_CHARS.toLocaleString()} characters.`
        );
      } else {
        setRawText(normalized);
        setPreflightNotice(null);
      }
      setError(null);
      addToast("Pasted from clipboard");
    } catch {
      addToast("Clipboard access denied — use Cmd/Ctrl+V", "error");
    }
  };

  const handleClearInput = () => {
    setUserCleared(true);
    setRawText("");
    setSources([]);
    setActiveSourceId(null);
    setV1Brief(null);
    setV2Brief(null);
    setBriefDelta(null);
    setActiveBriefView("v1");
    setActiveSourceOrigin("initial");
    setActiveSpan(null);
    setFocusedCardId(null);
    setViewMode("edit");
    setError(null);
    setPreflightNotice(null);
    addToast("Cleared — ready for a new brief", "info");
  };

  const handleTrimToLimit = () => {
    if (sources.length > 0) {
      let remaining = 30_000;
      const trimmedSources = sources
        .map((src) => {
          if (remaining <= 0) return { ...src, text: "" };
          if (src.text.length <= remaining) {
            remaining -= src.text.length;
            return src;
          }
          const clipped = src.text.slice(0, remaining);
          remaining = 0;
          return { ...src, text: clipped };
        })
        .filter((src) => src.text.trim().length > 0);
      setSources(trimmedSources);
      setRawText(trimmedSources.map((s) => s.text).join("\n\n"));
      setError(null);
      setPreflightNotice(null);
      addToast("Trimmed multi-source queue to 30,000 characters", "info");
      return;
    }

    setRawText((prev) => prev.slice(0, MAX_BRIEF_CHARS));
    setError(null);
    setPreflightNotice(null);
    addToast(`Trimmed to ${MAX_BRIEF_CHARS.toLocaleString()} characters`, "info");
  };

  const handleAnalyze = async (overrides?: {
    rawText?: string;
    sources?: DiscoverySource[];
  }) => {
    const now = Date.now();
    if (
      isAnalyzingLockRef.current ||
      now - lastAnalyzeAtRef.current < 400
    ) {
      return;
    }

    setError(null);
    setPreflightNotice(null);

    const activeSourcesList = overrides?.sources ?? sources;
    const activeRawInput = overrides?.rawText ?? rawText;

    const isMultiSourceMode = activeSourcesList.length > 0;
    const effectiveRawText = isMultiSourceMode
      ? activeSourcesList.map((s) => s.text).join("\n\n")
      : activeRawInput;

    if (!isMultiSourceMode) {
      const preflight = checkInputPreflight(activeRawInput);
      if (!preflight.ok) {
        if (preflight.reason !== "empty") {
          setPreflightNotice(preflight.message);
        }
        return;
      }
    } else {
      const nonEmptySources = activeSourcesList.filter(
        (s) => s.text.trim().length > 0
      );
      if (nonEmptySources.length === 0) {
        setPreflightNotice("Add text or upload a file to at least one source.");
        return;
      }
      if (effectiveRawText.length < 20) {
        setPreflightNotice(
          "Not enough project details detected across your sources."
        );
        return;
      }
    }

    lastAnalyzeAtRef.current = now;
    isAnalyzingLockRef.current = true;
    setIsAnalyzing(true);
    setActiveSpan(null);
    setFocusedCardId(null);
    setShowAllRisks(false);
    setShowModelDiagnostics(false);

    const cacheKey = buildAnalysisCacheKey(
      effectiveRawText,
      isMultiSourceMode ? activeSourcesList : []
    );
    const cachedClientHit = getCachedClientBrief(cacheKey);
    if (cachedClientHit) {
      setV1Brief(cachedClientHit);
      setV2Brief(null);
      setBriefDelta(null);
      setActiveBriefView("v1");
      setActiveSourceOrigin("initial");
      if (cachedClientHit.sources && cachedClientHit.sources.length > 0) {
        setActiveSourceId(cachedClientHit.sources[0].sourceId);
      }
      setActiveFilter("all");
      setViewMode("grounding");
      setMobilePane("brief");
      isAnalyzingLockRef.current = false;
      setIsAnalyzing(false);
      addToast(
        cachedClientHit.isOfflineDemoFallback
          ? "Loaded Cached Snapshot (Demo Mode · ~0ms)"
          : `Loaded cached brief (~0ms)${
              cachedClientHit.modelUsed ? ` · ${cachedClientHit.modelUsed}` : ""
            }`,
        "info"
      );
      return;
    }

    const controller = new AbortController();
    const abortTimer = window.setTimeout(() => controller.abort(), 28_000);
    let capturedModelErrors: ModelAttemptError[] = [];

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(
          isMultiSourceMode
            ? { rawText: effectiveRawText, sources: activeSourcesList }
            : { rawText: activeRawInput }
        ),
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

      if (
        typeof payload === "object" &&
        payload !== null &&
        "modelErrors" in payload &&
        Array.isArray((payload as { modelErrors?: unknown }).modelErrors)
      ) {
        capturedModelErrors = (
          payload as { modelErrors: ModelAttemptError[] }
        ).modelErrors;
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

      const rawPayload = payload as RawExtractionResponse;
      const verified = verifyBrief(
        effectiveRawText,
        rawPayload,
        isMultiSourceMode ? { sources: activeSourcesList } : undefined
      );
      if (capturedModelErrors.length > 0) {
        verified.modelErrors = capturedModelErrors;
      }
      setCachedClientBrief(cacheKey, verified);
      setV1Brief(verified);
      setV2Brief(null);
      setBriefDelta(null);
      setActiveBriefView("v1");
      setActiveSourceOrigin("initial");
      if (verified.sources && verified.sources.length > 0) {
        setActiveSourceId(verified.sources[0].sourceId);
      }
      setActiveFilter("all");
      setViewMode("grounding");
      setMobilePane("brief");
      addToast(
        isMultiSourceMode
          ? `Extracted & verified across ${activeSourcesList.length} sources${
              verified.modelUsed ? ` (${verified.modelUsed})` : ""
            }`
          : `Brief extracted & verified${
              verified.modelUsed ? ` (${verified.modelUsed})` : ""
            }`
      );
    } catch (err) {
      // Demo Sample Fallback Safety Net if live Gemini attempts fail or offline
      const cachedMulti = isMultiSourceMode
        ? getCachedMultiSourceExtraction(activeSourcesList)
        : null;
      if (cachedMulti) {
        const verified = verifyBrief(effectiveRawText, cachedMulti, {
          sources: activeSourcesList,
          isOfflineDemoFallback: true,
        });
        if (capturedModelErrors.length > 0) {
          verified.modelErrors = capturedModelErrors;
        }
        setCachedClientBrief(cacheKey, verified);
        setV1Brief(verified);
        setV2Brief(null);
        setBriefDelta(null);
        setActiveBriefView("v1");
        setActiveSourceOrigin("initial");
        setActiveSourceId(
          verified.sources?.[0]?.sourceId ??
            activeSourcesList[0]?.sourceId ??
            null
        );
        setActiveFilter("all");
        setViewMode("grounding");
        setMobilePane("brief");
        addToast(
          "Loaded Cached Snapshot (Demo Mode · live AI unavailable)",
          "info"
        );
        return;
      }

      const cachedSample = !isMultiSourceMode
        ? getCachedSampleExtraction(activeRawInput)
        : null;
      if (cachedSample) {
        const verified = verifyBrief(activeRawInput, cachedSample, {
          isOfflineDemoFallback: true,
        });
        if (capturedModelErrors.length > 0) {
          verified.modelErrors = capturedModelErrors;
        }
        setCachedClientBrief(cacheKey, verified);
        setV1Brief(verified);
        setV2Brief(null);
        setBriefDelta(null);
        setActiveBriefView("v1");
        setActiveSourceOrigin("initial");
        setActiveFilter("all");
        setViewMode("grounding");
        setMobilePane("brief");
        addToast(
          "Loaded Cached Snapshot (Demo Mode · live AI unavailable)",
          "info"
        );
        return;
      }

      const message =
        err instanceof Error
          ? err.message
          : "Unable to analyze brief. Please try again.";
      setError(
        capturedModelErrors.length > 0
          ? `${message} (${capturedModelErrors
              .map((m) => `${m.model}: ${m.status ?? "err"}`)
              .join(" · ")})`
          : message
      );
    } finally {
      window.clearTimeout(abortTimer);
      isAnalyzingLockRef.current = false;
      setIsAnalyzing(false);
    }
  };

  const handleSubmitClientReply = async (replyText: string) => {
    if (!v1Brief) return;
    setReplyError(null);

    const replyCacheKey = `reply_${computeFastInputHash(
      `${getBriefId(v1Brief)}::${replyText.trim()}`
    )}`;
    const cachedRawReplyHit = getCachedRawReply(replyCacheKey);
    if (cachedRawReplyHit) {
      const synced = syncClientReply(v1Brief, replyText, cachedRawReplyHit);
      setV2Brief({
        ...synced.v2Brief,
        modelUsed: cachedRawReplyHit.modelUsed,
      });
      setBriefDelta(synced.delta);
      setActiveBriefView("diff");
      setActiveSourceOrigin("reply");
      setActiveSpan(null);
      setViewMode("grounding");
      setMobilePane("brief");
      setIsReplyModalOpen(false);
      addToast("Client reply synced from session cache (~0ms)", "info");
      return;
    }

    setIsSyncingReply(true);

    const controller = new AbortController();
    const abortTimer = window.setTimeout(() => controller.abort(), 28_000);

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
        signal: controller.signal,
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

      const rawReply = payload as RawExtractionResponse;
      setCachedRawReply(replyCacheKey, rawReply);
      const synced = syncClientReply(v1Brief, replyText, rawReply);
      setV2Brief({
        ...synced.v2Brief,
        modelUsed: rawReply.modelUsed,
        isOfflineDemoFallback: false,
      });
      setBriefDelta(synced.delta);
      setActiveBriefView("diff");
      setActiveSourceOrigin("reply");
      setActiveSpan(null);
      setViewMode("grounding");
      setMobilePane("brief");
      setIsReplyModalOpen(false);
      addToast(
        `Client reply verified & v2 brief synced${
          rawReply.modelUsed ? ` (${rawReply.modelUsed})` : ""
        }`
      );
    } catch (err) {
      const cachedReply = getCachedSampleReplyExtraction(replyText);
      if (cachedReply) {
        const synced = syncClientReply(v1Brief, replyText, cachedReply);
        setV2Brief({
          ...synced.v2Brief,
          isOfflineDemoFallback: true,
        });
        setBriefDelta(synced.delta);
        setActiveBriefView("diff");
        setActiveSourceOrigin("reply");
        setActiveSpan(null);
        setViewMode("grounding");
        setMobilePane("brief");
        setIsReplyModalOpen(false);
        addToast(
          "Client reply synced via Cached Snapshot (Demo Mode · live AI unavailable)",
          "info"
        );
        return;
      }

      setReplyError(
        err instanceof Error ? err.message : "Failed to verify client reply."
      );
    } finally {
      window.clearTimeout(abortTimer);
      setIsSyncingReply(false);
    }
  };

  const handleHighlight = (
    span: QuoteSpan,
    tone: HighlightTone,
    origin: SourceOrigin = "initial",
    sourceId?: string
  ) => {
    setActiveSourceOrigin(origin);
    if (sourceId) {
      setActiveSourceId(sourceId);
    }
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
    origin: SourceOrigin,
    sourceId?: string
  ) => {
    setActiveSourceOrigin(origin);
    if (sourceId) {
      setActiveSourceId(sourceId);
    }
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

  const handleChangeProjectTitle = (nextTitle: string) => {
    setV1Brief((prev) =>
      prev ? { ...prev, projectTitle: nextTitle } : prev
    );
    setV2Brief((prev) =>
      prev ? { ...prev, projectTitle: nextTitle } : prev
    );
    addToast("Project title updated", "info");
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

  const handleResolveCrossDocumentConflict = (
    conflictId: string,
    choice: "A" | "B"
  ) => {
    updateActiveBrief((prev) =>
      resolveCrossDocumentConflict(prev, conflictId, choice)
    );
    addToast(`Accepted Source ${choice} and updated brief`);
  };

  const handleUpdateSimulatorOverrides = (next: SimulatorOverrides) => {
    updateActiveBrief((prev) => ({
      ...prev,
      simulatorOverrides: next,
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
    ? activeBrief.requirements.filter(
        (r) => r.status === "confirmed" && !r.supersededByConflictId
      )
    : [];
  const unclearItems = activeBrief
    ? activeBrief.requirements.filter(
        (r) => r.status === "unclear" && !r.supersededByConflictId
      )
    : [];
  const unresolvedCrossConflicts = activeBrief
    ? (activeBrief.conflicts ?? []).filter(
        (c) => (c.resolutionStatus ?? "unresolved") === "unresolved"
      )
    : [];
  const openMissingCount = activeBrief
    ? activeBrief.missingSlots.filter((m) => !m.isResolved).length
    : 0;
  const openDomainCount = activeBrief
    ? (activeBrief.domainChecks ?? []).filter(
        (dc) => !dc.isCovered && !dc.isResolved
      ).length
    : 0;
  const isMultiSourceBrief = Boolean(
    activeBrief?.sources && activeBrief.sources.length > 1
  );

  const isBriefReady =
    activeBrief !== null &&
    openMissingCount === 0 &&
    unclearItems.length === 0 &&
    unresolvedCrossConflicts.length === 0;
  const isExecutionReady =
    activeBrief !== null &&
    (Boolean(signOffState?.approved) || isBriefReady);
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
    for (const c of unresolvedCrossConflicts) {
      blockingSet.add(c.topic);
    }
    for (const r of activeBrief.requirements) {
      if (r.supersededByConflictId) continue;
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

  const handleOpenExecutionExport = (tab: ExecutionTab = "csv") => {
    setExecutionInitialTab(tab);
    setIsExecutionExportOpen(true);
  };

  const handleQuickDownloadCsv = () => {
    if (!activeBrief) return;
    const csv = buildExecutionCsv(activeBrief);
    const slug =
      activeBrief.projectTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "briefready";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-linear-jira.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    addToast("Linear / Jira CSV downloaded");
  };

  const handleOpenExport = (tab: ExportTab = "markdown") => {
    setExportInitialTab(tab);
    setIsExportOpen(true);
  };

  const handleCopyQuickSignOffLink = async () => {
    if (!activeBrief) return;
    const url = buildSignOffUrl(activeBrief);
    try {
      await navigator.clipboard.writeText(url);
      addToast("Client approval link copied");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      addToast("Client approval link copied");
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

  const handleCloseTour = useCallback(() => {
    setIsTourOpen(false);
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, "true");
    } catch {
      // Ignore storage errors cleanly.
    }

    if (v1Brief || v2Brief) {
      setActiveBriefView("v1");
      setActiveFilter("all");
      setMobilePane("brief");
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
    document.documentElement.scrollTo({ top: 0, behavior: "smooth" });
    document
      .querySelectorAll<HTMLElement>(
        "[data-tour='source-grounding'], .overflow-y-auto"
      )
      .forEach((node) => {
        node.scrollTo({ top: 0, behavior: "smooth" });
      });

    window.setTimeout(() => {
      const topTarget =
        document.querySelector<HTMLElement>(
          "[data-tour='header-actions'] button, [data-tour='round3-demo'], [data-tour='samples'] button"
        ) ?? document.querySelector<HTMLElement>("header button");
      topTarget?.focus({ preventScroll: true });
    }, 120);
  }, [v1Brief, v2Brief]);

  const handleLoadMultiDocDemoForTour = useCallback(() => {
    const clonedSources: DiscoverySource[] = MULTI_DOC_CONFLICT_PRESET.sources.map(
      (src) => ({ ...src })
    );
    const combinedText = clonedSources.map((s) => s.text).join("\n\n");
    const cachedMulti = getCachedMultiSourceExtraction(clonedSources);
    setUserCleared(false);
    setSources(clonedSources);
    setActiveSourceId(clonedSources[0]?.sourceId ?? null);
    setRawText(combinedText);
    setError(null);
    setPreflightNotice(null);
    if (cachedMulti) {
      const verified = verifyBrief(combinedText, cachedMulti, {
        sources: clonedSources,
        isOfflineDemoFallback: true,
      });
      setCachedClientBrief(
        buildAnalysisCacheKey(combinedText, clonedSources),
        verified
      );
      setV1Brief(verified);
      setV2Brief(null);
      setBriefDelta(null);
      setActiveBriefView("v1");
      setActiveSourceOrigin("initial");
      setActiveFilter("all");
      setViewMode("grounding");
      setMobilePane("brief");
    }
  }, []);

  const handlePrepareTourStep = useCallback(
    (stepIdx: number) => {
      if (stepIdx === 0) {
        setMobilePane("input");
        return;
      }

      if (!activeBrief) {
        handleLoadMultiDocDemoForTour();
      } else if (
        (stepIdx === 1 || stepIdx === 2) &&
        !(activeBrief.sources && activeBrief.sources.length >= 2)
      ) {
        handleLoadMultiDocDemoForTour();
      }

      if (stepIdx === 1) {
        setActiveBriefView("v1");
        setViewMode("grounding");
        setActiveSourceOrigin("initial");
        setMobilePane("input");
        return;
      }
      if (stepIdx === 2) {
        setActiveBriefView("v1");
        setActiveFilter("all");
        setMobilePane("brief");
        return;
      }
      if (stepIdx === 3) {
        setActiveBriefView("simulator");
        setMobilePane("brief");
        return;
      }
      if (stepIdx === 4 || stepIdx === 5) {
        setMobilePane("brief");
        return;
      }
      if (stepIdx === 6) {
        setActiveBriefView("v1");
        setActiveFilter("all");
        setMobilePane("brief");
      }
    },
    [activeBrief, handleLoadMultiDocDemoForTour]
  );

  const handleEmptyStatePrimaryAction = () => {
    if (rawText.trim().length > 0) {
      void handleAnalyze();
      return;
    }
    const defaultPreset = SAMPLE_PRESETS[0];
    if (defaultPreset) {
      handleSelectPreset(defaultPreset);
    }
  };

  const handleTryFullRound3Demo = () => {
    if (isAnalyzingLockRef.current || isAnalyzing) {
      return;
    }
    const clonedSources: DiscoverySource[] =
      MULTI_DOC_CONFLICT_PRESET.sources.map((src) => ({ ...src }));
    const combinedText = clonedSources.map((s) => s.text).join("\n\n");

    setUserCleared(false);
    setSources(clonedSources);
    setActiveSourceId(clonedSources[0]?.sourceId ?? null);
    setRawText(combinedText);
    setV1Brief(null);
    setV2Brief(null);
    setBriefDelta(null);
    setActiveBriefView("v1");
    setActiveSourceOrigin("initial");
    setActiveSpan(null);
    setFocusedCardId(null);
    setActiveFilter("all");
    setShowAllRisks(false);
    setExpandedRiskId(null);
    setError(null);
    setReplyError(null);
    setPreflightNotice(null);

    void handleAnalyze({ rawText: combinedText, sources: clonedSources });
  };

  const scopeRisks = activeBrief ? analyzeScopeRisks(activeBrief) : [];
  const visibleRisks = showAllRisks ? scopeRisks : scopeRisks.slice(0, 2);
  const hiddenRiskCount = Math.max(0, scopeRisks.length - 2);
  const verifiedPillarsCount = activeBrief
    ? CORE_SLOTS.length - openMissingCount
    : 0;

  return (
    <>
      <div className="min-h-screen overflow-x-hidden bg-[#F4F6F9] text-[#0F172A] print:hidden">
        <Header
          hasActiveWorkspace={
            rawText.length > 0 || sources.length > 0 || Boolean(activeBrief)
          }
          isAnalyzing={isAnalyzing}
          onReset={handleReset}
          onOpenTour={() => setIsTourOpen(true)}
        />

        {/* Mobile / Tablet Pane Switcher (<1024px) */}
        <div className="mx-auto max-w-[1520px] px-4 pt-3 sm:px-6 lg:hidden">
          <div className="grid grid-cols-2 rounded-full border border-[#E6E5E0] bg-white p-1 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <button
              type="button"
              onClick={() => setMobilePane("input")}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                mobilePane === "input"
                  ? "bg-[#18181B] text-white"
                  : "text-[#64748B] hover:text-[#18181B]"
              }`}
            >
              Client Message
            </button>
            <button
              type="button"
              onClick={() => setMobilePane("brief")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                mobilePane === "brief"
                  ? "bg-[#18181B] text-white"
                  : "text-[#64748B] hover:text-[#18181B]"
              }`}
            >
              <span>Project Brief</span>
              {activeBrief && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    mobilePane === "brief"
                      ? "bg-white/20 text-white"
                      : "bg-[#FAF9F6] text-[#64748B]"
                  }`}
                >
                  {verifiedPillarsCount}/7
                </span>
              )}
            </button>
          </div>
        </div>

        <main className="mx-auto grid max-w-[1520px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,42%)_minmax(0,58%)]">
          <div
            className={`min-w-0 ${
              mobilePane === "input" ? "block" : "hidden lg:block"
            }`}
          >
            <InputPane
              rawText={rawText}
              replyText={briefDelta?.replyText ?? null}
              sources={sources}
              activeSourceId={activeSourceId}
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
              onChangeSources={(nextSources) => {
                setSources(nextSources);
                setActiveSpan(null);
                setFocusedCardId(null);
                if (nextSources.length > 0) {
                  setUserCleared(false);
                } else {
                  setActiveSourceId(null);
                  if (v1Brief?.sources && v1Brief.sources.length > 0) {
                    setV1Brief(null);
                    setV2Brief(null);
                    setBriefDelta(null);
                    setActiveBriefView("v1");
                    setShowModelDiagnostics(false);
                    setViewMode("edit");
                  }
                }
                setError(null);
                setPreflightNotice(null);
              }}
              onSelectActiveSourceId={setActiveSourceId}
              onChangeViewMode={setViewMode}
              onChangeSourceOrigin={(origin) => {
                setActiveSourceOrigin(origin);
                setActiveSpan(null);
              }}
              onClearHighlight={() => setActiveSpan(null)}
              onSelectSourceQuote={handleSelectSourceQuote}
              onSelectPreset={handleSelectPreset}
              onSelectMultiDocPreset={handleSelectMultiDocPreset}
              onPasteFromClipboard={handlePasteFromClipboard}
              onClearInput={handleClearInput}
              onTrimToLimit={handleTrimToLimit}
              onDismissPreflightNotice={() => setPreflightNotice(null)}
              onNotify={addToast}
              onAnalyze={() => void handleAnalyze()}
              samplePulseTick={samplePulseTick}
            />
          </div>

          <div
            data-tour="workspace"
            className={`min-w-0 space-y-3.5 ${
              mobilePane === "brief" ? "block" : "hidden lg:block"
            }`}
          >
            {isAnalyzing ? (
              <DashboardSkeleton />
            ) : !activeBrief ? (
              <EmptyStateBlueprint
                hasInputText={rawText.trim().length > 0}
                isAnalyzing={isAnalyzing}
                onPrimaryAction={handleEmptyStatePrimaryAction}
                onTryRound3Demo={handleTryFullRound3Demo}
                onOpenTour={() => setIsTourOpen(true)}
              />
            ) : (
              <>
                <OutputToolbar
                  brief={activeBrief}
                  hasV2={Boolean(v2Brief && briefDelta)}
                  activeBriefView={activeBriefView}
                  isAnalyzing={isAnalyzing}
                  signOffState={signOffState}
                  isRefreshingSignOff={isRefreshingSignOff}
                  onRefreshSignOff={() => void refreshSignOffStatus(true)}
                  isExecutionReady={isExecutionReady}
                  onQuickDownloadCsv={handleQuickDownloadCsv}
                  onOpenExecutionExport={() => handleOpenExecutionExport("github")}
                  onChangeTitle={handleChangeProjectTitle}
                  onChangeProjectType={handleChangeProjectType}
                  onChangeBriefView={handleChangeBriefView}
                  onOpenReplyModal={handleOpenReplyModal}
                  onOpenSignOff={handleOpenQuickSignOffTab}
                  onCopySignOffLink={handleCopyQuickSignOffLink}
                  onOpenExport={() => handleOpenExport("markdown")}
                />

                {activeBriefView === "diff" && briefDelta ? (
                  <DiffView
                    delta={briefDelta}
                    onHighlightReply={(span, tone) =>
                      handleHighlight(span, tone, "reply")
                    }
                  />
                ) : activeBriefView === "simulator" ? (
                  <FeasibilitySimulatorPanel
                    brief={activeBrief}
                    onUpdateOverrides={handleUpdateSimulatorOverrides}
                    onNotify={addToast}
                  />
                ) : (
                  <>
                    {(activeBrief.conflicts ?? []).length > 0 && (
                      <CrossDocumentConflictsPanel
                        conflicts={activeBrief.conflicts ?? []}
                        onHighlightClaim={handleHighlight}
                        onResolveConflict={handleResolveCrossDocumentConflict}
                      />
                    )}

                    {/* Executive Spec Card: Readiness Score + Status + Collapsible Alignment Notes */}
                    <section className="rounded-xl border border-[#DCE1E7] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <p className="text-xs text-[#334155]">
                          {buildRiskBannerText(
                            openMissingCount,
                            unclearItems.length
                          )}
                          {briefMetrics && (
                            <span className="ml-2 font-mono text-[11px] tabular-nums text-[#334155]">
                              ({briefMetrics.rawWordCount.toLocaleString()} words →{" "}
                              {briefMetrics.verifiedQuotesCount} exact quotes)
                            </span>
                          )}
                        </p>

                        <div className="flex flex-wrap items-center gap-2">
                          {activeBrief.isOfflineDemoFallback ? (
                            (activeBrief.modelErrors?.length ?? 0) > 0 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setShowModelDiagnostics((prev) => !prev)
                                }
                                title="Live AI was temporarily unavailable or rate-limited, so a pre-verified deterministic snapshot is shown. Click to view details."
                                className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 transition-colors hover:bg-amber-100/80"
                              >
                                <span>Cached Snapshot (Demo Mode)</span>
                                {showModelDiagnostics ? (
                                  <ChevronUp className="h-3 w-3" />
                                ) : (
                                  <ChevronDown className="h-3 w-3" />
                                )}
                              </button>
                            ) : (
                              <span
                                title="Live AI was temporarily unavailable or rate-limited, so a pre-verified deterministic snapshot is shown."
                                className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"
                              >
                                Cached Snapshot (Demo Mode)
                              </span>
                            )
                          ) : (
                            activeBrief.modelUsed && (
                              <span
                                title={
                                  (activeBrief.modelErrors?.length ?? 0) > 0
                                    ? `Extracted via ${activeBrief.modelUsed} after ${activeBrief.modelErrors!.length} fallback failure(s)`
                                    : `Extracted via ${activeBrief.modelUsed} and verified deterministically`
                                }
                                className="inline-flex items-center rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#334155]"
                              >
                                {activeBrief.modelUsed}
                              </span>
                            )
                          )}

                          <div
                            className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                              isBriefReady
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-[#DCE1E7] bg-[#F4F6F9] text-[#0F172A]"
                            }`}
                          >
                            <span>
                              {verifiedPillarsCount} of {CORE_SLOTS.length} Key
                              Details Confirmed
                            </span>
                          </div>
                        </div>
                      </div>

                      {showModelDiagnostics &&
                        (activeBrief.modelErrors?.length ?? 0) > 0 && (
                          <div className="mt-2.5 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900">
                            <p className="font-semibold">
                              Live Gemini Model Fallback Diagnostics:
                            </p>
                            <ul className="mt-1 space-y-0.5 font-mono text-[10px]">
                              {activeBrief.modelErrors!.map((entry, idx) => (
                                <li key={`${entry.model}-${idx}`}>
                                  {entry.model} · HTTP{" "}
                                  {entry.status ?? "network"} — {entry.error}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                      {/* Compact Readiness Status Line */}
                      <div
                        className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                          criticalDecisionsNeeded > 0
                            ? "border-amber-200 bg-[#FFFBEB]"
                            : "border-emerald-200 bg-emerald-50/75"
                        }`}
                      >
                        {criticalDecisionsNeeded > 0 ? (
                          <div className="flex items-center gap-2 text-amber-800">
                            <ShieldAlert className="h-4 w-4 shrink-0 text-[#D97706]" />
                            <span>
                              <strong className="font-semibold">
                                Waiting on{" "}
                                <span className="font-mono tabular-nums">
                                  {criticalDecisionsNeeded}
                                </span>{" "}
                                Essential{" "}
                                {criticalDecisionsNeeded === 1
                                  ? "Decision"
                                  : "Decisions"}
                              </strong>
                              <span className="ml-1.5 text-[#334155]">
                                ({criticalBlockingLabels.join(", ")})
                              </span>
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-emerald-700">
                            <ShieldCheck className="h-4 w-4 shrink-0" />
                            <span>
                              <strong className="font-semibold">
                                Ready to Start — All Key Details Confirmed
                              </strong>
                              <span className="ml-1.5 text-[#334155]">
                                Budget, timeline, and main deliverables are backed by
                                exact quotes.
                              </span>
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Scope Blockers & Alignment Pills (Inline expandable detail, zero floating tooltips) */}
                      {scopeRisks.length > 0 && (
                        <div className="mt-2.5 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {visibleRisks.map((risk) => {
                              const isExpanded = expandedRiskId === risk.id;
                              const pillClasses =
                                risk.severity === "high"
                                  ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100/70"
                                  : risk.severity === "medium"
                                    ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100/70"
                                    : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70";
                              const dotClasses =
                                risk.severity === "high"
                                  ? "bg-rose-600"
                                  : risk.severity === "medium"
                                    ? "bg-amber-600"
                                    : "bg-emerald-600";
                              return (
                                <button
                                  key={risk.id}
                                  type="button"
                                  aria-expanded={isExpanded}
                                  onClick={() =>
                                    setExpandedRiskId((prev) =>
                                      prev === risk.id ? null : risk.id
                                    )
                                  }
                                  className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${pillClasses}`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClasses}`}
                                  />
                                  <span className="truncate">{risk.title}</span>
                                  {isExpanded ? (
                                    <ChevronUp className="h-3 w-3 shrink-0 opacity-75" />
                                  ) : (
                                    <ChevronDown className="h-3 w-3 shrink-0 opacity-75" />
                                  )}
                                </button>
                              );
                            })}

                            {hiddenRiskCount > 0 && (
                              <button
                                type="button"
                                onClick={() => setShowAllRisks((prev) => !prev)}
                                className="inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2.5 py-1 text-[11px] font-medium text-[#334155] hover:text-[#0F172A]"
                              >
                                {showAllRisks ? (
                                  <>
                                    Show fewer
                                    <ChevronUp className="h-3 w-3" />
                                  </>
                                ) : (
                                  <>
                                    +{hiddenRiskCount} more{" "}
                                    {hiddenRiskCount === 1 ? "item" : "items"}
                                    <ChevronDown className="h-3 w-3" />
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          {expandedRiskId && (
                            <div className="rounded-lg border border-[#DCE1E7] bg-[#F4F6F9] px-3 py-2 text-[11px] leading-relaxed text-[#334155]">
                              {
                                scopeRisks.find((r) => r.id === expandedRiskId)
                                  ?.mitigation
                              }
                            </div>
                          )}
                        </div>
                      )}
                    </section>
                    {/* Zero Extractable Claims Empty-Result State */}
                    {hasZeroExtractedClaims && (
                      <div className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-[#FFFBEB] p-4">
                        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                        <div>
                          <p className="text-xs font-semibold text-[#18181B]">
                            No project details found in this message—all 7 key
                            details still need confirmation
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                            Switch to{" "}
                            <button
                              type="button"
                              onClick={() => setViewMode("edit")}
                              className="font-medium text-[#18181B] underline underline-offset-2"
                            >
                              Edit
                            </button>{" "}
                            to paste project requirements, or confirm any detail
                            manually below.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Minimalist Filter Tabs */}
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
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          activeFilter === "all"
                            ? "border-[#18181B] bg-[#18181B] text-white"
                            : "border-[#E6E5E0] bg-white text-[#64748B] hover:text-[#18181B]"
                        }`}
                      >
                        All
                        <span
                          className={`font-mono text-[10px] tabular-nums ${
                            activeFilter === "all"
                              ? "text-zinc-300"
                              : "text-[#64748B]"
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
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          activeFilter === "confirmed"
                            ? "border-[#059669] bg-[#059669] text-white"
                            : "border-[#E6E5E0] bg-white text-[#64748B] hover:border-emerald-200 hover:text-[#059669]"
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Confirmed
                        <span className="font-mono text-[10px] tabular-nums">
                          {confirmedTabCount}
                        </span>
                      </button>

                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeFilter === "unclear"}
                        onClick={() => setActiveFilter("unclear")}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          activeFilter === "unclear"
                            ? "border-[#D97706] bg-[#D97706] text-white"
                            : "border-[#E6E5E0] bg-white text-[#64748B] hover:border-amber-200 hover:text-[#D97706]"
                        }`}
                      >
                        <AlertTriangle className="h-3 w-3" />
                        Needs Clearer Details
                        <span className="font-mono text-[10px] tabular-nums">
                          {unclearItems.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeFilter === "missing"}
                        onClick={() => setActiveFilter("missing")}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          activeFilter === "missing"
                            ? "border-[#18181B] bg-[#18181B] text-white"
                            : "border-[#E6E5E0] bg-white text-[#64748B] hover:text-[#18181B]"
                        }`}
                      >
                        <Lock className="h-3 w-3" />
                        Missing Details
                        <span className="font-mono text-[10px] tabular-nums">
                          {openMissingCount}
                        </span>
                      </button>
                    </div>

                    {/* Filtered Sections */}
                    {(activeFilter === "all" ||
                      activeFilter === "confirmed") && (
                      <>
                        <BucketSection
                          variant="confirmed"
                          items={confirmedItems}
                          isMultiSource={isMultiSourceBrief}
                          activeSpan={activeSpan}
                          activeSourceOrigin={activeSourceOrigin}
                          activeSourceId={activeSourceId}
                          focusedCardId={focusedCardId}
                          onHighlight={handleHighlight}
                          onUpdate={handleUpdateRequirement}
                          onToggleStatus={handleToggleRequirementStatus}
                          onDelete={handleDeleteRequirement}
                        />

                        <DeliverablesChecklist
                          deliverables={activeBrief.deliverables}
                          isMultiSource={isMultiSourceBrief}
                          activeSpan={activeSpan}
                          activeSourceOrigin={activeSourceOrigin}
                          activeSourceId={activeSourceId}
                          focusedCardId={focusedCardId}
                          onHighlight={handleHighlight}
                          onToggleCheck={handleToggleDeliverable}
                          onEdit={handleEditDeliverable}
                          onDelete={handleDeleteDeliverable}
                          onAdd={handleAddDeliverable}
                        />

                        {(activeBrief.assumptions ?? []).length > 0 && (
                          <AssumptionsSection
                            assumptions={activeBrief.assumptions ?? []}
                            onHighlight={handleHighlight}
                          />
                        )}
                      </>
                    )}

                    {(activeFilter === "all" || activeFilter === "unclear") && (
                      <BucketSection
                        variant="unclear"
                        items={unclearItems}
                        isMultiSource={isMultiSourceBrief}
                        activeSpan={activeSpan}
                        activeSourceOrigin={activeSourceOrigin}
                        activeSourceId={activeSourceId}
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
                        onHighlight={handleHighlight}
                        onUpdateQuestion={handleUpdateQuestion}
                        onToggleQuestion={handleToggleQuestion}
                        onMoveQuestion={handleMoveQuestion}
                        onAddCustomQuestion={handleAddCustomQuestion}
                        onDeleteCustomQuestion={handleDeleteCustomQuestion}
                        onNotify={addToast}
                      />
                    )}

                    {(isExecutionReady || isTourOpen) && (
                      <div
                        id="scope-creep-shield"
                        data-tour="scope-shield"
                      >
                        {isExecutionReady ? (
                          <ScopeCreepShieldPanel
                            baselineBrief={v1Brief ?? activeBrief}
                            signOffState={signOffState}
                            onNotify={addToast}
                          />
                        ) : (
                          <section
                            aria-label="Mid-Sprint Scope-Creep Shield Preview"
                            className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Lock className="h-4 w-4 text-[#475569]" />
                                <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
                                  Mid-Sprint Scope-Creep Shield
                                </h3>
                                <span className="rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2 py-0.5 text-[10px] font-medium text-[#475569]">
                                  Unlocks on Approval / Scope Confirmation
                                </span>
                              </div>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                              Once scope is confirmed or client-approved, paste
                              mid-project client add-on requests here to detect
                              out-of-scope additions against your locked v1
                              baseline and generate a Phase 2 Change Request
                              reply.
                            </p>
                          </section>
                        )}
                      </div>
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

        {activeBrief && (
          <ExecutionExportModal
            isOpen={isExecutionExportOpen}
            brief={activeBrief}
            initialTab={executionInitialTab}
            onClose={() => setIsExecutionExportOpen(false)}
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

        <SpotlightTour
          isOpen={isTourOpen}
          isAnalyzing={isAnalyzing}
          hasActiveBrief={Boolean(activeBrief)}
          onClose={handleCloseTour}
          onPrepareStep={handlePrepareTourStep}
          onLoadMultiDocDemo={handleLoadMultiDocDemoForTour}
        />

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

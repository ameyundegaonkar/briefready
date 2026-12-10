import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Header } from "./components/Header";
import { InputPane, type HighlightTone } from "./components/InputPane";
import { BucketSection } from "./components/BucketSection";
import { MissingSlotsSection } from "./components/MissingSlotsSection";
import { DeliverablesChecklist } from "./components/DeliverablesChecklist";
import { QuestionsPanel } from "./components/QuestionsPanel";
import { SummaryExport } from "./components/SummaryExport";
import { findQuoteSpan, verifyBrief } from "./lib/verifier";
import type { SamplePreset } from "./lib/presets";
import {
  CORE_SLOTS,
  type CoreSlot,
  type DeliverableItem,
  type QuoteSpan,
  type RawExtractionResponse,
  type VerifiedBrief,
  type VerifiedRequirement,
} from "./types/brief";

const STORAGE_KEY = "briefready_workspace_v1";

interface PersistedWorkspace {
  rawText: string;
  verifiedBrief: VerifiedBrief | null;
}

function loadPersistedWorkspace(): PersistedWorkspace {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { rawText: "", verifiedBrief: null };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
    return {
      rawText: typeof parsed.rawText === "string" ? parsed.rawText : "",
      verifiedBrief:
        parsed.verifiedBrief && typeof parsed.verifiedBrief === "object"
          ? parsed.verifiedBrief
          : null,
    };
  } catch {
    return { rawText: "", verifiedBrief: null };
  }
}

function isCoreSlot(slot: string): slot is CoreSlot {
  return (CORE_SLOTS as readonly string[]).includes(slot);
}

export default function App() {
  const [initial] = useState<PersistedWorkspace>(() => loadPersistedWorkspace());
  const [rawText, setRawText] = useState<string>(initial.rawText);
  const [verifiedBrief, setVerifiedBrief] = useState<VerifiedBrief | null>(
    initial.verifiedBrief
  );
  const [viewMode, setViewMode] = useState<"edit" | "grounding">("edit");
  const [activeSpan, setActiveSpan] = useState<QuoteSpan | null>(null);
  const [activeTone, setActiveTone] = useState<HighlightTone>("confirmed");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedWorkspace = { rawText, verifiedBrief };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors cleanly.
    }
  }, [rawText, verifiedBrief]);

  const handleSelectPreset = (preset: SamplePreset) => {
    setRawText(preset.rawText);
    setVerifiedBrief(null);
    setActiveSpan(null);
    setViewMode("edit");
    setError(null);
  };

  const handleReset = () => {
    setRawText("");
    setVerifiedBrief(null);
    setActiveSpan(null);
    setViewMode("edit");
    setError(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors cleanly.
    }
  };

  const handleAnalyze = async () => {
    setError(null);
    setIsAnalyzing(true);
    setActiveSpan(null);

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
      setViewMode("edit");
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
    setViewMode("grounding");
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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        rawText={rawText}
        verifiedBrief={verifiedBrief}
        isAnalyzing={isAnalyzing}
        onSelectPreset={handleSelectPreset}
        onReset={handleReset}
      />

      <main className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <InputPane
            rawText={rawText}
            verifiedBrief={verifiedBrief}
            viewMode={viewMode}
            activeSpan={activeSpan}
            activeTone={activeTone}
            isAnalyzing={isAnalyzing}
            error={error}
            onChangeRawText={setRawText}
            onChangeViewMode={setViewMode}
            onClearHighlight={() => setActiveSpan(null)}
            onAnalyze={handleAnalyze}
          />
        </div>

        <div className="space-y-5 lg:col-span-7">
          {!verifiedBrief ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Deterministic Quote Verification Workspace
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Paste raw client messages on the left—or click one of the 3
                    sample presets in the top bar—then run{" "}
                    <span className="font-semibold text-slate-800">
                      Extract & Verify Brief
                    </span>
                    . Every extracted claim is audited against 5 verification
                    passes before entering your client-ready scope.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Verbatim Grounding
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-emerald-800">
                    Matches exact character spans back to the source text;
                    unmatched claims are automatically downgraded.
                  </p>
                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    Vague & Conflict Guard
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-amber-800">
                    Flags buzzwords (&ldquo;modern&rdquo;, &ldquo;ASAP&rdquo;),
                    unbounded scope (&ldquo;etc.&rdquo;), and conflicting
                    timelines or budgets.
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <Sparkles className="h-4 w-4 text-slate-700" />
                    7-Pillar Completeness
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    Enforces Goal, Deliverables, Users, Timeline, Budget,
                    Constraints, and Approval Owner before sign-off.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {verifiedBrief.projectTitle}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Review verified quotes, resolve open decisions, and export a
                    clean client confirmation summary.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    {confirmedItems.length} Confirmed
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    {unclearItems.length} Unclear
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    <Lock className="h-3.5 w-3.5 text-slate-600" />
                    {openMissingCount} Missing (&ldquo;To be confirmed&rdquo;)
                  </span>
                </div>
              </div>

              <BucketSection
                variant="confirmed"
                items={confirmedItems}
                activeSpan={activeSpan}
                onHighlight={handleHighlight}
                onUpdate={handleUpdateRequirement}
                onToggleStatus={handleToggleRequirementStatus}
                onDelete={handleDeleteRequirement}
              />

              <BucketSection
                variant="unclear"
                items={unclearItems}
                activeSpan={activeSpan}
                onHighlight={handleHighlight}
                onUpdate={handleUpdateRequirement}
                onToggleStatus={handleToggleRequirementStatus}
                onDelete={handleDeleteRequirement}
              />

              <MissingSlotsSection
                missingSlots={verifiedBrief.missingSlots}
                onResolveSlot={handleResolveSlot}
                onReopenSlot={handleReopenSlot}
              />

              <DeliverablesChecklist
                deliverables={verifiedBrief.deliverables}
                activeSpan={activeSpan}
                onHighlight={handleHighlight}
                onToggleCheck={handleToggleDeliverable}
                onEdit={handleEditDeliverable}
                onDelete={handleDeleteDeliverable}
                onAdd={handleAddDeliverable}
              />

              <QuestionsPanel
                brief={verifiedBrief}
                onUpdateQuestion={handleUpdateQuestion}
                onAddCustomQuestion={handleAddCustomQuestion}
                onDeleteCustomQuestion={handleDeleteCustomQuestion}
              />

              <SummaryExport brief={verifiedBrief} />
            </>
          )}
        </div>
      </main>
    </div>
  );
}

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Sparkles,
  X,
} from "lucide-react";

interface TourStep {
  target: string;
  fallbackTargets?: readonly string[];
  title: string;
  description: string;
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    target: "round3-demo",
    fallbackTargets: ["multi-doc-sample", "samples"],
    title: "Welcome & 1-Click Demo",
    description:
      "Click Try Full Round 3 Demo → (or Load Multi-Doc Conflict Sample if a brief is already open) to load 3 conflicting client files and run the entire verification workflow in one click.",
  },
  {
    target: "source-grounding",
    fallbackTargets: ["dropzone", "samples"],
    title: "Exact Quote Provenance",
    description:
      "Every confirmed detail, deliverable, assumption, and open question links directly to color-coded source quotes (chars X–Y) inside your [Email], [Transcript], and [PDF Spec] files.",
  },
  {
    target: "conflicts-panel",
    fallbackTargets: ["workspace"],
    title: "Cross-Document Conflict Resolver",
    description:
      "Flags contradictions across your discovery files on deadlines, budgets, payment gateways, or onboarding so you can click Accept Source A or Accept Source B before kickoff.",
  },
  {
    target: "simulator-meter",
    fallbackTargets: ["simulator-panel", "simulator-tab", "workspace"],
    title: "Feasibility & MVP Simulator",
    description:
      "Toggle deliverables between Phase 1 (MVP) and Phase 2 (Defer), adjust S/M/L sizing with instant 0ms math, expand 'How is this calculated?', and copy a Trade-Off Proposal email.",
  },
  {
    target: "signoff-sync-group",
    fallbackTargets: ["signoff-status", "header-actions"],
    title: "Live Client Sign-Off Sync",
    description:
      "Share a read-only #signoff= approval link via Copy Approval Link, monitor live Client Sign-Off status (persisted via Upstash Redis), or click Refresh Status anytime.",
  },
  {
    target: "execution-export",
    fallbackTargets: ["header-actions", "workspace"],
    title: "Execution Handoff Export",
    description:
      "Unlocks once scope is confirmed or client approves — exports RFC-4180 Linear/Jira CSV and ready-to-run GitHub Issues (CLI script or REST API) with exact quote provenance.",
  },
  {
    target: "scope-shield",
    fallbackTargets: ["workspace"],
    title: "Mid-Sprint Scope-Creep Shield",
    description:
      "Paste any mid-project client add-on request to compare against your locked v1 baseline, estimate extra dev-days, and generate a polite Phase 2 Change Request reply.",
  },
] as const;

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface SpotlightTourProps {
  isOpen: boolean;
  isAnalyzing: boolean;
  hasActiveBrief: boolean;
  onClose: () => void;
  onPrepareStep: (stepIndex: number) => void;
  onLoadMultiDocDemo: () => void;
}

export function SpotlightTour({
  isOpen,
  isAnalyzing,
  hasActiveBrief,
  onClose,
  onPrepareStep,
  onLoadMultiDocDemo,
}: SpotlightTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);
  const [popoverPos, setPopoverPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const [usingFallbackTarget, setUsingFallbackTarget] = useState(false);

  const currentStep = TOUR_STEPS[stepIndex];

  const findVisibleTarget = useCallback((): {
    el: HTMLElement | null;
    isFallback: boolean;
  } => {
    const candidates = [
      currentStep.target,
      ...(currentStep.fallbackTargets ?? []),
      "workspace",
    ];
    for (let i = 0; i < candidates.length; i++) {
      const el = document.querySelector<HTMLElement>(
        `[data-tour="${candidates[i]}"]`
      );
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          return { el, isFallback: i > 0 };
        }
      }
    }
    return { el: null, isFallback: false };
  }, [currentStep.target, currentStep.fallbackTargets]);

  const updateGeometry = useCallback(() => {
    if (!isOpen) return;

    const { el, isFallback } = findVisibleTarget();
    setUsingFallbackTarget(isFallback);

    if (!el) {
      setSpotlight(null);
      setPopoverPos(null);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      setSpotlight(null);
      setPopoverPos(null);
      return;
    }

    const pad = 6;
    const topSpot = Math.max(4, rect.top - pad);
    const leftSpot = Math.max(4, rect.left - pad);
    const widthSpot = Math.min(
      window.innerWidth - leftSpot - 4,
      rect.width + pad * 2
    );
    const heightSpot = Math.min(
      rect.height + pad * 2,
      Math.max(96, window.innerHeight - topSpot - 16)
    );

    setSpotlight({
      top: topSpot,
      left: leftSpot,
      width: widthSpot,
      height: heightSpot,
    });

    const cardWidth = Math.min(400, window.innerWidth - 24);
    const estimatedHeight = 270;
    const gap = 14;

    const spaceBelow = window.innerHeight - (topSpot + heightSpot);
    const spaceAbove = topSpot;
    const spaceRight = window.innerWidth - (leftSpot + widthSpot);
    const spaceLeft = leftSpot;

    let popTop: number;
    let popLeft: number;

    if (spaceBelow >= estimatedHeight + gap) {
      popTop = topSpot + heightSpot + gap;
      popLeft = leftSpot;
    } else if (spaceAbove >= estimatedHeight + gap) {
      popTop = Math.max(12, topSpot - estimatedHeight - gap);
      popLeft = leftSpot;
    } else if (spaceRight >= cardWidth + gap) {
      popTop = Math.max(
        16,
        Math.min(window.innerHeight - estimatedHeight - 16, topSpot)
      );
      popLeft = leftSpot + widthSpot + gap;
    } else if (spaceLeft >= cardWidth + gap) {
      popTop = Math.max(
        16,
        Math.min(window.innerHeight - estimatedHeight - 16, topSpot)
      );
      popLeft = leftSpot - cardWidth - gap;
    } else {
      popTop = Math.max(
        16,
        Math.min(window.innerHeight - estimatedHeight - 16, topSpot + 24)
      );
      popLeft = (window.innerWidth - cardWidth) / 2;
    }

    if (leftSpot + cardWidth > window.innerWidth - 16 && popLeft === leftSpot) {
      popLeft = leftSpot + widthSpot - cardWidth;
    }

    popLeft = Math.max(
      12,
      Math.min(window.innerWidth - cardWidth - 12, popLeft)
    );
    popTop = Math.max(
      12,
      Math.min(window.innerHeight - estimatedHeight - 12, popTop)
    );

    setPopoverPos({ top: popTop, left: popLeft, width: cardWidth });
  }, [isOpen, findVisibleTarget]);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    onPrepareStep(stepIndex);
  }, [isOpen, stepIndex, hasActiveBrief, onPrepareStep]);

  useLayoutEffect(() => {
    if (!isOpen) return;

    let rafId = 0;
    const settleTimer = window.setTimeout(() => {
      rafId = window.requestAnimationFrame(() => {
        const { el } = findVisibleTarget();
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        updateGeometry();
      });
    }, 150);

    const postScrollTimer = window.setTimeout(() => {
      updateGeometry();
    }, 360);

    window.addEventListener("resize", updateGeometry);
    window.addEventListener("scroll", updateGeometry, true);
    return () => {
      window.clearTimeout(settleTimer);
      window.clearTimeout(postScrollTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateGeometry);
      window.removeEventListener("scroll", updateGeometry, true);
    };
  }, [isOpen, stepIndex, hasActiveBrief, findVisibleTarget, updateGeometry]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight") {
        setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const progressPercent = ((stepIndex + 1) / TOUR_STEPS.length) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="BriefReady 7-step quick tour"
      className="fixed inset-0 z-50 print:hidden"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 transition-opacity duration-200 ${
          spotlight ? "bg-transparent" : "bg-slate-900/55 backdrop-blur-[1px]"
        }`}
      />

      {spotlight && (
        <div
          aria-hidden="true"
          style={{
            top: spotlight.top,
            left: spotlight.left,
            width: spotlight.width,
            height: spotlight.height,
            boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.55)",
          }}
          className="pointer-events-none fixed rounded-xl ring-2 ring-emerald-400 transition-all duration-200"
        />
      )}

      <div
        style={
          popoverPos
            ? {
                top: popoverPos.top,
                left: popoverPos.left,
                width: popoverPos.width,
              }
            : undefined
        }
        className={`fixed z-10 rounded-xl border border-[#DCE1E7] bg-white p-5 shadow-[0_20px_48px_rgba(15,23,42,0.22)] transition-all duration-200 ${
          popoverPos
            ? ""
            : "left-1/2 top-1/2 w-[min(400px,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-700">
            <Compass className="h-3.5 w-3.5" />
            Step {stepIndex + 1} of {TOUR_STEPS.length}
          </span>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2.5 py-1 text-[11px] font-semibold text-[#334155] transition-colors hover:bg-slate-200/70 hover:text-[#0F172A]"
          >
            <span>Skip Tour</span>
            <X className="h-3 w-3" />
          </button>
        </div>

        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#F4F6F9]">
          <div
            style={{ width: `${progressPercent}%` }}
            className="h-full rounded-full bg-[#0F172A] transition-all duration-200"
          />
        </div>

        <h3 className="mt-3.5 text-sm font-semibold tracking-tight text-[#0F172A]">
          {currentStep.title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#334155]">
          {currentStep.description}
        </p>

        {!hasActiveBrief && (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/75 p-2.5 text-[11px] text-amber-900">
            <p>
              {isFirst
                ? "Want to see all 7 tour stops highlighted live?"
                : "No brief extracted yet — load the 3-source conflict demo to spotlight this panel live."}
            </p>
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => {
                onLoadMultiDocDemo();
                if (isFirst) setStepIndex(1);
              }}
              className="mt-1.5 inline-flex items-center gap-1.5 font-semibold text-emerald-700 underline decoration-emerald-400 underline-offset-4 transition-colors hover:text-emerald-900 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Load &amp; Verify Multi-Doc Conflict Demo (~0ms)</span>
            </button>
          </div>
        )}

        {hasActiveBrief && usingFallbackTarget && stepIndex === 2 && (
          <p className="mt-2 text-[11px] italic text-[#64748B]">
            Tip: Load the Multi-Doc Conflict Sample in Step 1 to see live
            cross-document conflict cards here.
          </p>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-[#DCE1E7] pt-3">
          <div className="flex items-center gap-1.5">
            {TOUR_STEPS.map((s, idx) => (
              <button
                key={s.target}
                type="button"
                aria-label={`Go to step ${idx + 1}`}
                onClick={() => setStepIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-150 ${
                  idx === stepIndex
                    ? "w-4 bg-[#0F172A]"
                    : idx < stepIndex
                      ? "w-1.5 bg-emerald-500"
                      : "w-1.5 bg-slate-300"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] transition-colors hover:bg-[#F4F6F9] hover:text-[#0F172A]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onClose();
                } else {
                  setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              {isLast ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Get Started</span>
                </>
              ) : (
                <>
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

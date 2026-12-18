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
      "Load three conflicting client files and run the full verification workflow in one click so you can test every guardrail immediately.",
  },
  {
    target: "source-grounding",
    fallbackTargets: ["dropzone", "samples"],
    title: "Exact Quote Provenance",
    description:
      "Every confirmed requirement links directly back to your client's exact words so nothing is guessed or invented.",
  },
  {
    target: "conflicts-panel",
    fallbackTargets: ["workspace"],
    title: "Cross-Document Conflict Resolver",
    description:
      "Spot contradictions across emails, calls, and specs early and pick one governing source before kickoff.",
  },
  {
    target: "simulator-meter",
    fallbackTargets: ["simulator-panel", "simulator-tab", "workspace"],
    title: "Feasibility & MVP Simulator",
    description:
      "Stress-test deliverables against your target launch window so you can negotiate Phase 1 vs. Phase 2 scope with transparent effort math.",
  },
  {
    target: "signoff-sync-group",
    fallbackTargets: ["signoff-status", "header-actions"],
    title: "Live Client Sign-Off Sync",
    description:
      "Share a read-only approval link and watch your client's confirmation sync straight back into the workspace.",
  },
  {
    target: "execution-export",
    fallbackTargets: ["header-actions", "workspace"],
    title: "Execution Handoff Export",
    description:
      "Once scope is confirmed or approved, export quote-backed tickets directly to Linear/Jira CSV or GitHub Issues.",
  },
  {
    target: "scope-shield",
    fallbackTargets: ["workspace"],
    title: "Mid-Sprint Scope-Creep Shield",
    description:
      "Compare mid-project client add-ons against your locked baseline and draft a polite Phase 2 quote before losing margin.",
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
  const [isCardReady, setIsCardReady] = useState(true);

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

  const applyMeasurements = useCallback(
    (el: HTMLElement | null, isFallback: boolean) => {
      setUsingFallbackTarget(isFallback);

      if (!el) {
        setSpotlight(null);
        setPopoverPos(null);
        setIsCardReady(true);
        return;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        setSpotlight(null);
        setPopoverPos(null);
        setIsCardReady(true);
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
        Math.max(88, window.innerHeight - topSpot - 16)
      );

      setSpotlight({
        top: topSpot,
        left: leftSpot,
        width: widthSpot,
        height: heightSpot,
      });

      // Calm, predictable placement anchored cleanly near the active area
      const cardWidth = Math.min(392, window.innerWidth - 24);
      const estimatedHeight = 236;
      const gap = 14;

      const isLeftColumn =
        leftSpot + widthSpot / 2 < window.innerWidth * 0.46;
      const spaceBelow = window.innerHeight - (topSpot + heightSpot);
      const spaceAbove = topSpot;
      const spaceRight = window.innerWidth - (leftSpot + widthSpot);

      let popTop: number;
      let popLeft: number;

      if (isLeftColumn && spaceRight >= cardWidth + gap + 12) {
        popTop = Math.max(72, Math.min(window.innerHeight - estimatedHeight - 16, topSpot));
        popLeft = leftSpot + widthSpot + gap;
      } else if (spaceBelow >= estimatedHeight + gap) {
        popTop = topSpot + heightSpot + gap;
        popLeft = leftSpot;
      } else if (spaceAbove >= estimatedHeight + gap + 56) {
        popTop = topSpot - estimatedHeight - gap;
        popLeft = leftSpot;
      } else {
        // Steady lower-right dock when a tall section fills the viewport
        popTop = window.innerHeight - estimatedHeight - 18;
        popLeft = window.innerWidth - cardWidth - 18;
      }

      popLeft = Math.max(
        12,
        Math.min(window.innerWidth - cardWidth - 12, popLeft)
      );
      popTop = Math.max(
        16,
        Math.min(window.innerHeight - estimatedHeight - 16, popTop)
      );

      setPopoverPos({ top: popTop, left: popLeft, width: cardWidth });
      setIsCardReady(true);
    },
    []
  );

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
    setIsCardReady(false);

    let scrollSettleTimer = 0;
    const renderSettleTimer = window.setTimeout(() => {
      const { el, isFallback } = findVisibleTarget();
      if (!el) {
        applyMeasurements(null, false);
        return;
      }

      const rect = el.getBoundingClientRect();
      const comfortablyInView =
        rect.top >= 72 &&
        rect.bottom <= window.innerHeight - 28 &&
        rect.left >= 0 &&
        rect.right <= window.innerWidth;

      if (comfortablyInView) {
        applyMeasurements(el, isFallback);
      } else {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        scrollSettleTimer = window.setTimeout(() => {
          const settled = findVisibleTarget();
          applyMeasurements(settled.el, settled.isFallback);
        }, 320);
      }
    }, 120);

    const handleResize = () => {
      const current = findVisibleTarget();
      applyMeasurements(current.el, current.isFallback);
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.clearTimeout(renderSettleTimer);
      if (scrollSettleTimer) window.clearTimeout(scrollSettleTimer);
      window.removeEventListener("resize", handleResize);
    };
  }, [isOpen, stepIndex, hasActiveBrief, findVisibleTarget, applyMeasurements]);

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
          className="pointer-events-none fixed rounded-xl ring-2 ring-emerald-400 transition-[top,left,width,height,opacity] duration-200 ease-out"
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
        className={`fixed z-10 rounded-xl border border-[#DCE1E7] bg-white p-5 shadow-[0_20px_48px_rgba(15,23,42,0.22)] transition-[opacity,transform] duration-200 ease-out ${
          isCardReady ? "opacity-100 translate-y-0" : "opacity-85 translate-y-1"
        } ${
          popoverPos
            ? ""
            : "left-1/2 top-1/2 w-[min(392px,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2"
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
                  <span>Finish</span>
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

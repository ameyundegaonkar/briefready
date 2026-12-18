import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Compass, X } from "lucide-react";

interface TourStep {
  target: string;
  fallbackTargets?: readonly string[];
  title: string;
  description: string;
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    target: "dropzone",
    fallbackTargets: ["samples"],
    title: "Paste or Upload Sources",
    description:
      "Paste messy client emails or chat notes, or drop .txt, .eml, and .pdf files directly into the workspace.",
  },
  {
    target: "round3-demo",
    fallbackTargets: ["multi-doc-sample", "samples"],
    title: "1-Click Samples & Multi-Doc Demo",
    description:
      "Try any sample brief—or click Try Full Round 3 Demo →—to test conflicting files and guardrails instantly without typing.",
  },
  {
    target: "analyze-btn",
    fallbackTargets: ["samples"],
    title: "Extract Project Brief",
    description:
      "Extracts quote-backed requirements, flags cross-document contradictions, and checks timeline feasibility against exact character offsets.",
  },
  {
    target: "workspace",
    fallbackTargets: ["header-actions"],
    title: "Review, Simulate & Get Sign-Off",
    description:
      "Inspect verified quotes, negotiate Phase 1 vs. Phase 2 scope in the MVP simulator, share a live client #signoff= link, and export tasks.",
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
  onClose: () => void;
}

export function SpotlightTour({ isOpen, onClose }: SpotlightTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);
  const [popoverPos, setPopoverPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const currentStep = TOUR_STEPS[stepIndex];

  const findVisibleTarget = useCallback((): HTMLElement | null => {
    const candidates = [
      currentStep.target,
      ...(currentStep.fallbackTargets ?? []),
      "workspace",
    ];
    for (const key of candidates) {
      const el = document.querySelector<HTMLElement>(`[data-tour="${key}"]`);
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          return el;
        }
      }
    }
    return null;
  }, [currentStep.target, currentStep.fallbackTargets]);

  const measureAndPlace = useCallback((el: HTMLElement | null) => {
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
      Math.max(88, window.innerHeight - topSpot - 16)
    );

    setSpotlight({
      top: topSpot,
      left: leftSpot,
      width: widthSpot,
      height: heightSpot,
    });

    const cardWidth = Math.min(388, window.innerWidth - 24);
    const estimatedHeight = 224;
    const gap = 14;

    const isLeftColumn = leftSpot + widthSpot / 2 < window.innerWidth * 0.46;
    const spaceRight = window.innerWidth - (leftSpot + widthSpot);
    const spaceBelow = window.innerHeight - (topSpot + heightSpot);
    const spaceAbove = topSpot;

    let popTop: number;
    let popLeft: number;

    if (isLeftColumn && spaceRight >= cardWidth + gap + 12) {
      popTop = Math.max(
        72,
        Math.min(window.innerHeight - estimatedHeight - 16, topSpot)
      );
      popLeft = leftSpot + widthSpot + gap;
    } else if (spaceBelow >= estimatedHeight + gap) {
      popTop = topSpot + heightSpot + gap;
      popLeft = leftSpot;
    } else if (spaceAbove >= estimatedHeight + gap + 56) {
      popTop = topSpot - estimatedHeight - gap;
      popLeft = leftSpot;
    } else {
      popTop = Math.max(
        72,
        Math.min(window.innerHeight - estimatedHeight - 20, topSpot + 24)
      );
      popLeft = Math.max(16, (window.innerWidth - cardWidth) / 2);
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
  }, []);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!isOpen) return;

    let settleTimer = 0;
    const rafId = window.requestAnimationFrame(() => {
      const el = findVisibleTarget();
      if (!el) {
        measureAndPlace(null);
        return;
      }

      const rect = el.getBoundingClientRect();
      const isOffscreen =
        rect.top < 64 ||
        rect.bottom > window.innerHeight - 16 ||
        rect.left < 0 ||
        rect.right > window.innerWidth;

      if (isOffscreen) {
        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
        settleTimer = window.setTimeout(() => {
          measureAndPlace(findVisibleTarget());
        }, 280);
      } else {
        measureAndPlace(el);
      }
    });

    const handleResize = () => {
      measureAndPlace(findVisibleTarget());
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (settleTimer) window.clearTimeout(settleTimer);
      window.removeEventListener("resize", handleResize);
    };
  }, [isOpen, stepIndex, findVisibleTarget, measureAndPlace]);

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
      aria-label="BriefReady 4-step quick tour"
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
          popoverPos
            ? ""
            : "left-1/2 top-1/2 w-[min(388px,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2"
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
            className="h-full rounded-full bg-[#0F172A] transition-[width] duration-200 ease-out"
          />
        </div>

        <h3 className="mt-3.5 text-sm font-semibold tracking-tight text-[#0F172A]">
          {currentStep.title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#334155]">
          {currentStep.description}
        </p>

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

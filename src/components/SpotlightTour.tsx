import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Compass, Sparkles, X } from "lucide-react";

interface TourStep {
  target: string;
  title: string;
  description: string;
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    target: "samples",
    title: "1-Click Test Scenarios",
    description:
      "Pick from 5 realistic client threads (SaaS MVP, Hinglish mobile app, multi-stakeholder email, ₹ INR budget, or automation bot) to test edge cases immediately. Every sample verifies locally with zero API delay.",
  },
  {
    target: "dropzone",
    title: "Multi-Format Thread Ingestion",
    description:
      "Drop raw .txt, .eml, or .pdf discovery files directly—no manual copy-pasting or cleanup needed. BriefReady normalizes headers and line endings so character offsets stay exact.",
  },
  {
    target: "analyze-btn",
    title: "Deterministic Quote Verification",
    description:
      "Extracts 7 core scope pillars and verifies every quote against exact character offsets (chars X–Y), downgrading vague terms and blocking prompt injections. Unsupported claims are never presented as confirmed.",
  },
  {
    target: "workspace",
    title: "Verified Spec, Risk Radar & v1 → v2 Reply Sync",
    description:
      "Inspect verified quotes (click any quote to highlight its exact span in the source), review risk flags, or paste a client reply to compute a v1 → v2 diff. Open pillars stay locked until explicitly confirmed.",
  },
  {
    target: "header-actions",
    title: "Question Builder & #signoff= Links",
    description:
      "Customize clarifying questions, format follow-ups for WhatsApp or Formal Email, and open a live read-only client sign-off page in one click. Share compressed #signoff= URLs with zero backend storage.",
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
  onClose: () => void;
  onTrySample1: () => void;
}

export function SpotlightTour({
  isOpen,
  isAnalyzing,
  onClose,
  onTrySample1,
}: SpotlightTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);
  const [popoverPos, setPopoverPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const currentStep = TOUR_STEPS[stepIndex];

  const updateGeometry = useCallback(() => {
    if (!isOpen) return;
    const el = document.querySelector<HTMLElement>(
      `[data-tour="${currentStep.target}"]`
    );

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
    const heightSpot = rect.height + pad * 2;

    setSpotlight({
      top: topSpot,
      left: leftSpot,
      width: widthSpot,
      height: heightSpot,
    });

    const cardWidth = Math.min(390, window.innerWidth - 24);
    const estimatedHeight = 250;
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

    popLeft = Math.max(12, Math.min(window.innerWidth - cardWidth - 12, popLeft));
    popTop = Math.max(
      12,
      Math.min(window.innerHeight - estimatedHeight - 12, popTop)
    );

    setPopoverPos({ top: popTop, left: popLeft, width: cardWidth });
  }, [isOpen, currentStep.target]);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const el = document.querySelector<HTMLElement>(
      `[data-tour="${currentStep.target}"]`
    );
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    updateGeometry();
    const raf = window.requestAnimationFrame(updateGeometry);
    window.addEventListener("resize", updateGeometry);
    window.addEventListener("scroll", updateGeometry, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", updateGeometry);
      window.removeEventListener("scroll", updateGeometry, true);
    };
  }, [isOpen, currentStep.target, updateGeometry]);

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
      aria-label="BriefReady interactive quick tour"
      className="fixed inset-0 z-50 print:hidden"
    >
      {/* Click-catcher backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 ${
          spotlight ? "bg-transparent" : "bg-slate-900/55 backdrop-blur-[1px]"
        }`}
      />

      {/* Illuminated Spotlight Cutout */}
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

      {/* Modern Popover Card */}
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
            : "left-1/2 top-1/2 w-[min(390px,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2"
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

        {/* Visual Progress Bar */}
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

        {isFirst && (
          <div className="mt-3">
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onTrySample1}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 underline decoration-emerald-400 underline-offset-4 transition-colors hover:text-emerald-900 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Try Sample #1 Now</span>
            </button>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-[#DCE1E7] pt-3">
          <div className="flex items-center gap-1.5">
            {TOUR_STEPS.map((s, idx) => (
              <button
                key={s.target}
                type="button"
                aria-label={`Go to step ${idx + 1}`}
                onClick={() => setStepIndex(idx)}
                className={`h-1.5 rounded-full transition-all ${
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
                className="inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] hover:bg-[#F4F6F9] hover:text-[#0F172A]"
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
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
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

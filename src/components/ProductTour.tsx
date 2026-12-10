import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from "lucide-react";

interface TourStep {
  target: string;
  title: string;
  description: string;
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    target: "left-pane",
    title: "Paste or Load a Messy Client Brief",
    description:
      "Drop raw emails, WhatsApp/Slack messages, or call notes into the editor—or click one of the inline sample presets to load a realistic client request in one click.",
  },
  {
    target: "analyze-cta",
    title: "Run Quote-Grounded Extraction",
    description:
      "Click Extract & Verify Brief to parse scope into 7 mandatory project pillars, run deterministic substring & ambiguity checks, and flag any conflicts.",
  },
  {
    target: "grounding-toggle",
    title: "Audit Exact Character Quotes",
    description:
      "Every confirmed claim is verified character-for-character in Source Grounding. Click any highlight to jump to its card, or double-click text anytime to return to Edit mode.",
  },
  {
    target: "export-cta",
    title: "Resolve Ambiguities & Export Handoff",
    description:
      "Edit clarifying questions, confirm missing pillars in the right pane, then open Export & Follow-Up for Markdown briefs, client messages, or Print/PDF sign-off.",
  },
] as const;

interface ProductTourProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function ProductTour({ isOpen, onClose }: ProductTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number } | null>(
    null
  );

  const currentStep = TOUR_STEPS[stepIndex];

  const updatePosition = useCallback(() => {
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
    setSpotlight({
      top: Math.max(4, rect.top - pad),
      left: Math.max(4, rect.left - pad),
      width: rect.width + pad * 2,
      height: rect.height + pad * 2,
    });

    const cardWidth = Math.min(360, window.innerWidth - 32);
    const estimatedCardHeight = 220;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    let top: number;
    if (spaceBelow >= estimatedCardHeight + 16) {
      top = rect.bottom + 14;
    } else if (spaceAbove >= estimatedCardHeight + 16) {
      top = rect.top - estimatedCardHeight - 14;
    } else {
      top = Math.max(
        16,
        Math.min(
          window.innerHeight - estimatedCardHeight - 16,
          rect.top + 16
        )
      );
    }

    let left = rect.left;
    if (rect.right > window.innerWidth - 200) {
      left = rect.right - cardWidth;
    }
    left = Math.max(16, Math.min(window.innerWidth - cardWidth - 16, left));

    setPopoverPos({ top, left });
  }, [isOpen, currentStep.target]);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="BriefReady quick tour"
      className="fixed inset-0 z-50 print:hidden"
    >
      {/* Subtle scrim or spotlight */}
      {spotlight ? (
        <div
          aria-hidden="true"
          onClick={onClose}
          style={{
            top: spotlight.top,
            left: spotlight.left,
            width: spotlight.width,
            height: spotlight.height,
            boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.36)",
          }}
          className="fixed rounded-xl ring-2 ring-indigo-500 transition-all duration-200"
        />
      ) : (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        />
      )}

      {/* Tour Card */}
      <div
        style={
          popoverPos
            ? {
                top: popoverPos.top,
                left: popoverPos.left,
                width: Math.min(360, window.innerWidth - 32),
              }
            : undefined
        }
        className={`fixed z-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl transition-all duration-200 ${
          popoverPos
            ? ""
            : "left-1/2 top-1/2 w-[calc(100vw-2rem)] max-w-[360px] -translate-x-1/2 -translate-y-1/2"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
            <Sparkles className="h-3 w-3" />
            <span>
              {stepIndex + 1} of {TOUR_STEPS.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            Skip Tour
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <h3 className="mt-3 text-sm font-bold text-slate-900">
          {currentStep.title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          {currentStep.description}
        </p>

        {/* Step progress dots */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="flex items-center gap-1.5">
            {TOUR_STEPS.map((s, idx) => (
              <span
                key={s.target}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex
                    ? "w-4 bg-indigo-600"
                    : idx < stepIndex
                      ? "w-1.5 bg-indigo-300"
                      : "w-1.5 bg-slate-200"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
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
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500"
            >
              {isLast ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Finish
                </>
              ) : (
                <>
                  Next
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

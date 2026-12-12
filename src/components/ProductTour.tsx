import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Sparkles,
  X,
} from "lucide-react";

interface TourStep {
  target?: string;
  title: string;
  description: string;
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    target: "input-presets",
    title: "Multi-Format Input & Sample Presets",
    description:
      "Drop .txt, .eml, or .pdf discovery threads directly into the editor—or click any of the 5 sample scenarios to load and inspect realistic client briefs in one click.",
  },
  {
    target: "analyze-cta",
    title: "Deterministic Character-Offset Verification",
    description:
      "Every extracted scope pillar and deliverable is matched against exact character spans (chars X–Y), automatically downgrading vague terms (like \"fast\" or \"responsive\") and blocking prompt injections.",
  },
  {
    target: "reply-sync",
    title: "v1 → v2 Client Reply Re-Sync",
    description:
      "Paste a client's follow-up email or WhatsApp reply to compute a side-by-side v1 → v2 scope diff—highlighting newly answered questions, updated budgets/dates, and remaining open decisions.",
  },
  {
    target: "export-actions",
    title: "Question Builder, Tone Switcher & Shareable Sign-Off Links",
    description:
      "Customize follow-up questions, format them for WhatsApp or Formal Email inside Export, and open or copy a zero-backend #signoff= link for client approval.",
  },
] as const;

interface ProductTourProps {
  isOpen: boolean;
  isAnalyzing: boolean;
  onClose: () => void;
  onLoadSample1: () => void;
}

export function ProductTour({
  isOpen,
  isAnalyzing,
  onClose,
  onLoadSample1,
}: ProductTourProps) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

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

  useEffect(() => {
    if (!isOpen) return;
    const step = TOUR_STEPS[stepIndex];
    if (!step?.target) return;
    const el = document.querySelector<HTMLElement>(
      `[data-tour="${step.target}"]`
    );
    if (!el) return;

    el.classList.add(
      "ring-2",
      "ring-[#18181B]",
      "ring-offset-2",
      "ring-offset-[#FAF9F6]"
    );
    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return () => {
      el.classList.remove(
        "ring-2",
        "ring-[#18181B]",
        "ring-offset-2",
        "ring-offset-[#FAF9F6]"
      );
    };
  }, [isOpen, stepIndex]);

  if (!isOpen) return null;

  const currentStep = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="BriefReady 4-step quick tour"
      className="fixed bottom-4 right-4 z-50 w-[min(390px,calc(100vw-2rem))] rounded-xl border border-[#CBD5E1] bg-white p-5 shadow-[0_12px_32px_rgba(15,23,42,0.14)] print:hidden"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E5E0] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#18181B]">
          <Compass className="h-3.5 w-3.5 text-[#059669]" />
          <span className="font-mono tabular-nums">
            {stepIndex + 1} of {TOUR_STEPS.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:bg-[#FAF9F6] hover:text-[#18181B]"
        >
          <span>Skip</span>
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <h3 className="mt-3 text-sm font-semibold tracking-tight text-[#18181B]">
        {currentStep.title}
      </h3>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
        {currentStep.description}
      </p>

      {isFirst && (
        <div className="mt-3">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={onLoadSample1}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-[#ECFDF5] px-3 py-1.5 text-xs font-medium text-[#059669] transition-colors hover:bg-emerald-100/70 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Load Sample #1 Now</span>
          </button>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-[#E6E5E0] pt-3">
        <div className="flex items-center gap-1.5">
          {TOUR_STEPS.map((s, idx) => (
            <span
              key={s.title}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex
                  ? "w-4 bg-[#18181B]"
                  : idx < stepIndex
                    ? "w-1.5 bg-slate-500"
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
              className="inline-flex items-center gap-1 rounded-full border border-[#CBD5E1] bg-white px-3 py-1 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F6]"
            >
              <ArrowLeft className="h-3 w-3" />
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
            className="inline-flex items-center gap-1 rounded-full bg-[#18181B] px-3.5 py-1 text-xs font-medium text-white hover:bg-[#27272A]"
          >
            {isLast ? (
              <>
                <Check className="h-3 w-3" />
                <span>Done</span>
              </>
            ) : (
              <>
                <span>Next</span>
                <ArrowRight className="h-3 w-3" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

import { CheckCircle2, ChevronRight, X } from "lucide-react";

interface DemoGuideStripProps {
  hasBrief: boolean;
  hasSyncedReply: boolean;
  isReadyForSignOff: boolean;
  onStep1: () => void;
  onStep2: () => void;
  onStep3: () => void;
  onDismiss: () => void;
}

export function DemoGuideStrip({
  hasBrief,
  hasSyncedReply,
  isReadyForSignOff,
  onStep1,
  onStep2,
  onStep3,
  onDismiss,
}: DemoGuideStripProps) {
  const steps = [
    {
      id: "step-1",
      number: 1,
      label: "Analyze Brief",
      done: hasBrief,
      enabled: true,
      onClick: onStep1,
    },
    {
      id: "step-2",
      number: 2,
      label: "Sync Client Reply",
      done: hasSyncedReply,
      enabled: hasBrief,
      onClick: onStep2,
    },
    {
      id: "step-3",
      number: 3,
      label: "Open Client Sign-Off",
      done: isReadyForSignOff && hasBrief,
      enabled: hasBrief,
      onClick: onStep3,
    },
  ];

  return (
    <div className="border-b border-[#E2E8F0] bg-white px-4 py-2 sm:px-6 print:hidden">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Workflow
          </span>
          {steps.map((step, idx) => (
            <div key={step.id} className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                disabled={!step.enabled}
                onClick={step.onClick}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  step.done
                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100/70"
                    : step.enabled
                      ? "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-700"
                      : "cursor-not-allowed border-slate-100 bg-slate-50/50 text-slate-400"
                }`}
              >
                {step.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white font-mono text-[10px] font-semibold tabular-nums text-slate-600 ring-1 ring-slate-200">
                    {step.number}
                  </span>
                )}
                <span>
                  Step {step.number}: {step.label}
                </span>
              </button>
              {idx < steps.length - 1 && (
                <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss workflow guide"
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

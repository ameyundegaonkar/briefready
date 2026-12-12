import { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

const LOADING_STAGES = [
  "Extracting structured scope claims...",
  "Verifying exact character offsets against source...",
  "Running project-type & risk checks...",
] as const;

export function DashboardSkeleton() {
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStageIndex((prev) =>
        prev < LOADING_STAGES.length - 1 ? prev + 1 : prev
      );
    }, 900);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div aria-label="Analyzing client brief" className="space-y-4">
      {/* 3-Stage Deterministic Progress Indicator */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-900">
            Running Deterministic Verification Pipeline
          </span>
          <span className="font-mono text-[11px] tabular-nums text-slate-500">
            Stage {stageIndex + 1}/3
          </span>
        </div>

        <div className="space-y-2">
          {LOADING_STAGES.map((label, idx) => {
            const isComplete = idx < stageIndex;
            const isActive = idx === stageIndex;
            return (
              <div
                key={label}
                className={`flex items-center gap-2.5 rounded-md border px-3 py-2 text-xs transition-colors ${
                  isComplete
                    ? "border-emerald-200 bg-emerald-50/60 text-emerald-800"
                    : isActive
                      ? "border-blue-200 bg-blue-50/60 font-medium text-blue-900"
                      : "border-slate-100 bg-slate-50/50 text-slate-400"
                }`}
              >
                {isComplete ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                ) : isActive ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-blue-600" />
                ) : (
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300 bg-white" />
                )}
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Skeleton Cards */}
      <div className="animate-pulse space-y-4">
        {[1, 2].map((idx) => (
          <div
            key={idx}
            className="rounded-lg border border-[#E2E8F0] bg-white p-4"
          >
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="h-4 w-40 rounded bg-slate-200" />
              <div className="h-5 w-12 rounded-full bg-slate-100" />
            </div>
            <div className="space-y-2.5">
              <div className="h-12 w-full rounded-md bg-slate-100" />
              <div className="h-12 w-full rounded-md bg-slate-50" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

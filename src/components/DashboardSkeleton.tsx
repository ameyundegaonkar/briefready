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
      <div className="rounded-xl border border-[#E6E5E0] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#18181B]">
            Verifying Scope &amp; Source Offsets
          </span>
          <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
            {stageIndex + 1}/3
          </span>
        </div>

        <div className="space-y-2">
          {LOADING_STAGES.map((label, idx) => {
            const isComplete = idx < stageIndex;
            const isActive = idx === stageIndex;
            return (
              <div
                key={label}
                className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors ${
                  isComplete
                    ? "border-emerald-200/80 bg-[#ECFDF5] text-[#059669]"
                    : isActive
                      ? "border-[#18181B]/20 bg-[#FAF9F6] font-medium text-[#18181B]"
                      : "border-[#E6E5E0]/70 bg-white text-[#64748B]/60"
                }`}
              >
                {isComplete ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                ) : isActive ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#18181B]" />
                ) : (
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#E6E5E0] bg-white" />
                )}
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="animate-pulse space-y-4">
        {[1, 2].map((idx) => (
          <div
            key={idx}
            className="rounded-xl border border-[#E6E5E0] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#E6E5E0]/70 pb-2.5">
              <div className="h-4 w-36 rounded bg-zinc-200" />
              <div className="h-5 w-10 rounded-full bg-zinc-100" />
            </div>
            <div className="space-y-2.5">
              <div className="h-11 w-full rounded-lg bg-[#FAF9F6]" />
              <div className="h-11 w-full rounded-lg bg-[#FAF9F6]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

const LOADING_STAGES = [
  "Reading client message and key details...",
  "Matching every detail to exact quotes...",
  "Checking for unclear wording or missing info...",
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
    <div aria-label="Extracting project brief" className="space-y-4">
      <div className="rounded-xl border border-[#DCE1E7] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#0F172A]">
            Organizing Your Project Brief
          </span>
          <span className="font-mono text-[11px] tabular-nums text-[#334155]">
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
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : isActive
                      ? "border-[#0F172A]/25 bg-[#F4F6F9] font-medium text-[#0F172A]"
                      : "border-[#DCE1E7] bg-white text-[#334155]/60"
                }`}
              >
                {isComplete ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                ) : isActive ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#0F172A]" />
                ) : (
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#DCE1E7] bg-white" />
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
            className="rounded-xl border border-[#DCE1E7] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#DCE1E7] pb-2.5">
              <div className="h-4 w-36 rounded bg-slate-200" />
              <div className="h-5 w-10 rounded-full bg-slate-100" />
            </div>
            <div className="space-y-2.5">
              <div className="h-11 w-full rounded-lg bg-[#F4F6F9]" />
              <div className="h-11 w-full rounded-lg bg-[#F4F6F9]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

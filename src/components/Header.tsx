import { Compass, RotateCcw } from "lucide-react";
import { CattoMark } from "./BrandLogo";

interface HeaderProps {
  hasActiveWorkspace: boolean;
  isAnalyzing: boolean;
  onReset: () => void;
  onOpenTour: () => void;
}

export function Header({
  hasActiveWorkspace,
  isAnalyzing,
  onReset,
  onOpenTour,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#DCE1E7] bg-white/95 backdrop-blur print:hidden">
      <div className="mx-auto flex h-14 max-w-[1560px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Brand + Subtitle + Quick Tour */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <CattoMark className="h-7 w-7 shrink-0" />
            <span className="shrink-0 text-sm font-semibold tracking-tight text-[#0F172A]">
              BriefReady
            </span>
            <span className="hidden truncate text-xs text-[#334155] md:inline">
              Turn messy client messages into a clear project plan
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenTour}
            title="Take a quick guided tour"
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] transition-colors hover:border-slate-400 hover:bg-white"
          >
            <Compass className="h-3.5 w-3.5 text-emerald-600" />
            <span>Quick Tour</span>
          </button>
        </div>

        {/* Right: Single Clean Reset Control */}
        <div className="flex shrink-0 items-center">
          {hasActiveWorkspace && (
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onReset}
              title="Clear workspace and start over"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#DCE1E7] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

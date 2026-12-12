import { ArrowRight, FileCheck2 } from "lucide-react";

interface EmptyStateBlueprintProps {
  isAnalyzing: boolean;
  onTrySample: () => void;
}

export function EmptyStateBlueprint({
  isAnalyzing,
  onTrySample,
}: EmptyStateBlueprintProps) {
  return (
    <div className="rounded-xl border border-[#E6E5E0] bg-white p-7 shadow-[0_1px_3px_rgba(0,0,0,0.03)] sm:p-9">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E5E0] bg-[#FAF9F6]">
        <FileCheck2 className="h-5 w-5 text-[#059669]" />
      </div>

      <h2 className="mt-4 text-base font-semibold tracking-tight text-[#18181B]">
        Verified Scope Document
      </h2>

      <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#64748B]">
        Every confirmed requirement is verified character-for-character against
        your client&apos;s exact words, while vague terms and missing scope
        pillars are flagged before kickoff.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={isAnalyzing}
          onClick={onTrySample}
          className="inline-flex items-center gap-2 rounded-full bg-[#18181B] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>Try with SaaS MVP Sample</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>

        <span className="text-xs text-[#64748B]">
          or paste notes on the left and click Analyze Brief
        </span>
      </div>
    </div>
  );
}

import { Lightbulb, Highlighter } from "lucide-react";
import type {
  QuoteSpan,
  SourceOrigin,
  VerifiedAssumption,
} from "../types/brief";
import type { HighlightTone } from "./InputPane";
import { SourceBadge } from "./SourceBadge";

interface AssumptionsSectionProps {
  assumptions: VerifiedAssumption[];
  onHighlight: (
    span: QuoteSpan,
    tone: HighlightTone,
    origin?: SourceOrigin,
    sourceId?: string
  ) => void;
}

export function AssumptionsSection({
  assumptions,
  onHighlight,
}: AssumptionsSectionProps) {
  if (assumptions.length === 0) return null;

  return (
    <section className="overflow-hidden rounded-xl border border-[#DCE1E7] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex items-center justify-between border-b border-[#DCE1E7] bg-[#F4F6F9]/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-amber-600" />
          <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
            Client Assumptions & Prerequisites
          </h3>
        </div>
        <span className="rounded-full border border-[#DCE1E7] bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#334155]">
          {assumptions.length}
        </span>
      </div>

      <div className="divide-y divide-[#DCE1E7]/70">
        {assumptions.map((item) => {
          const itemOrigin = item.sourceOrigin ?? "initial";
          return (
            <div
              key={item.id}
              id={`card-assump-${item.id}`}
              className="p-4 transition-colors hover:bg-[#F4F6F9]/40"
            >
              <div className="flex flex-wrap items-center gap-2">
                {item.sourceName && (
                  <SourceBadge
                    sourceType={item.sourceType}
                    sourceName={item.sourceName}
                    showFileName
                    compact
                  />
                )}
                {item.quoteSpan ? (
                  <button
                    type="button"
                    onClick={() =>
                      onHighlight(
                        item.quoteSpan!,
                        "confirmed",
                        itemOrigin,
                        item.sourceId
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-emerald-700 hover:bg-emerald-100"
                  >
                    <Highlighter className="h-2.5 w-2.5" />
                    Confirmed from message · chars {item.quoteSpan.start}–
                    {item.quoteSpan.end}
                  </button>
                ) : (
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                    {item.verificationBadge}
                  </span>
                )}
              </div>

              <p className="mt-2 text-sm font-medium leading-relaxed text-[#0F172A]">
                {item.statement}
              </p>

              {item.exactQuote.trim().length > 0 && (
                <blockquote className="mt-2 border-l-2 border-emerald-300 pl-3 font-mono text-xs leading-relaxed text-[#334155]">
                  “{item.exactQuote}”
                </blockquote>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

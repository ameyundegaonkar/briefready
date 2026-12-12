import {
  ArrowRight,
  CheckCircle2,
  GitCompareArrows,
  HelpCircle,
  Highlighter,
  RefreshCw,
} from "lucide-react";
import type { BriefDelta, QuoteSpan } from "../types/brief";
import type { HighlightTone } from "./InputPane";

interface DiffViewProps {
  delta: BriefDelta;
  onHighlightReply: (span: QuoteSpan, tone: HighlightTone) => void;
}

export function DiffView({ delta, onHighlightReply }: DiffViewProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#E6E5E0] bg-white px-4 py-3 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitCompareArrows className="h-4 w-4 text-[#18181B]" />
            <h3 className="text-sm font-semibold tracking-tight text-[#18181B]">
              v1 → v2 Client Reply Scope Delta
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
            <span className="rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-0.5 font-medium text-[#059669]">
              +{delta.newlyAnswered.length} resolved
            </span>
            <span className="rounded-full border border-[#E6E5E0] bg-[#FAF9F6] px-2.5 py-0.5 font-medium text-[#18181B]">
              {delta.updatedScope.length} updated
            </span>
            <span className="rounded-full border border-amber-200/80 bg-[#FFFBEB] px-2.5 py-0.5 font-medium text-[#D97706]">
              {delta.stillUnanswered.length} open
            </span>
          </div>
        </div>
      </div>

      {/* Newly Answered / Verified */}
      <section className="overflow-hidden rounded-xl border border-[#E6E5E0] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="flex items-center justify-between border-b border-[#E6E5E0] bg-[#FAF9F6]/70 px-4 py-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#059669]" />
            <h4 className="text-sm font-semibold tracking-tight text-[#18181B]">
              Newly Answered &amp; Verified
            </h4>
          </div>
          <span className="rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#059669]">
            {delta.newlyAnswered.length}
          </span>
        </div>

        <div className="divide-y divide-[#E6E5E0]/70">
          {delta.newlyAnswered.length === 0 ? (
            <p className="px-4 py-5 text-center text-xs text-[#64748B]">
              No previously open v1 pillars were resolved in this reply.
            </p>
          ) : (
            delta.newlyAnswered.map((item) => (
              <div key={item.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded border border-[#E6E5E0] bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-medium text-[#18181B]">
                    {item.label}
                  </span>
                  {item.replySpan && (
                    <button
                      type="button"
                      onClick={() =>
                        onHighlightReply(item.replySpan!, "confirmed")
                      }
                      title="Click to inspect exact span in Client Reply"
                      className="rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[#059669] transition-colors hover:bg-emerald-100/70"
                    >
                      Reply chars {item.replySpan.start}–{item.replySpan.end}
                    </button>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-800 line-through">
                    {item.previousStatus}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-semibold text-emerald-900">
                    {item.newStatement}
                  </span>
                </div>

                {item.replyQuote && (
                  <blockquote
                    onClick={() => {
                      if (item.replySpan) {
                        onHighlightReply(item.replySpan, "confirmed");
                      }
                    }}
                    title={
                      item.replySpan
                        ? "Click to highlight in Client Reply"
                        : undefined
                    }
                    className={`mt-2 border-l-2 border-emerald-400 bg-emerald-50/40 py-1 pl-3 font-mono text-xs text-slate-700 ${
                      item.replySpan
                        ? "cursor-pointer hover:text-slate-950"
                        : ""
                    }`}
                  >
                    “{item.replyQuote}”
                  </blockquote>
                )}

                {item.replySpan && (
                  <button
                    type="button"
                    onClick={() =>
                      onHighlightReply(item.replySpan!, "confirmed")
                    }
                    className="mt-2.5 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Highlighter className="h-3 w-3" />
                    Highlight in Client Reply
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Updated / Changed Scope */}
      <section className="overflow-hidden rounded-xl border border-[#E6E5E0] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="flex items-center justify-between border-b border-[#E6E5E0] bg-[#FAF9F6]/70 px-4 py-3">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-[#18181B]" />
            <h4 className="text-sm font-semibold tracking-tight text-[#18181B]">
              Updated / Changed Scope
            </h4>
          </div>
          <span className="rounded-full border border-[#E6E5E0] bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#18181B]">
            {delta.updatedScope.length}
          </span>
        </div>

        <div className="divide-y divide-[#E6E5E0]/70">
          {delta.updatedScope.length === 0 ? (
            <p className="px-4 py-5 text-center text-xs text-[#64748B]">
              No existing v1 scope values were modified or added.
            </p>
          ) : (
            delta.updatedScope.map((item) => (
              <div key={item.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded border border-[#E6E5E0] bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-medium text-[#18181B]">
                    {item.label}
                  </span>
                  {item.replySpan && (
                    <button
                      type="button"
                      onClick={() =>
                        onHighlightReply(item.replySpan!, "confirmed")
                      }
                      title="Click to inspect exact span in Client Reply"
                      className="rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[#059669] transition-colors hover:bg-emerald-100/70"
                    >
                      Reply chars {item.replySpan.start}–{item.replySpan.end}
                    </button>
                  )}
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#E6E5E0] bg-[#FAF9F6] p-2.5 text-xs">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      v1 Previous
                    </div>
                    <p className="mt-1 text-[#64748B]">{item.v1Value}</p>
                  </div>
                  <div className="rounded-lg border border-emerald-200/80 bg-[#ECFDF5]/40 p-2.5 text-xs">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#059669]">
                      v2 Updated
                    </div>
                    <p className="mt-1 font-medium text-[#18181B]">
                      {item.v2Value}
                    </p>
                  </div>
                </div>

                {item.replyQuote && (
                  <blockquote
                    onClick={() => {
                      if (item.replySpan) {
                        onHighlightReply(item.replySpan, "confirmed");
                      }
                    }}
                    title={
                      item.replySpan
                        ? "Click to highlight in Client Reply"
                        : undefined
                    }
                    className={`mt-2.5 rounded-r-lg border-l-2 border-[#059669]/50 bg-[#ECFDF5]/35 py-1.5 pl-3 text-xs text-[#64748B] ${
                      item.replySpan
                        ? "cursor-pointer hover:text-[#18181B]"
                        : ""
                    }`}
                  >
                    “{item.replyQuote}”
                  </blockquote>
                )}

                {item.replySpan && (
                  <button
                    type="button"
                    onClick={() =>
                      onHighlightReply(item.replySpan!, "confirmed")
                    }
                    className="mt-2.5 inline-flex items-center gap-1 rounded-full border border-[#E6E5E0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#18181B] hover:bg-[#FAF9F6]"
                  >
                    <Highlighter className="h-3 w-3" />
                    Highlight in Client Reply
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Still Unanswered */}
      <section className="overflow-hidden rounded-xl border border-[#E6E5E0] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="flex items-center justify-between border-b border-[#E6E5E0] bg-[#FAF9F6]/70 px-4 py-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-[#D97706]" />
            <h4 className="text-sm font-semibold tracking-tight text-[#18181B]">
              Still Unanswered
            </h4>
          </div>
          <span className="rounded-full border border-amber-200/80 bg-[#FFFBEB] px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#D97706]">
            {delta.stillUnanswered.length}
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {delta.stillUnanswered.length === 0 ? (
            <p className="px-4 py-5 text-center text-xs font-medium text-emerald-700">
              All open questions have been answered!
            </p>
          ) : (
            delta.stillUnanswered.map((item, idx) => (
              <div key={item.key} className="p-3.5 text-xs">
                <span className="mr-2 font-mono font-bold text-slate-400">
                  {idx + 1}.
                </span>
                <span className="mr-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-800">
                  {item.label}
                </span>
                <span className="text-slate-800">{item.question}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

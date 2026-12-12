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
      <div className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitCompareArrows className="h-4 w-4 text-blue-600" />
            <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
              v1 → v2 Client Reply Scope Delta
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
            <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
              +{delta.newlyAnswered.length} resolved
            </span>
            <span className="rounded bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 ring-1 ring-inset ring-blue-200">
              {delta.updatedScope.length} updated
            </span>
            <span className="rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
              {delta.stillUnanswered.length} open
            </span>
          </div>
        </div>
      </div>

      {/* Newly Answered / Verified */}
      <section className="overflow-hidden rounded-lg border border-emerald-200 bg-white">
        <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-50/50 px-4 py-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <h4 className="text-sm font-semibold tracking-tight text-[#0F172A]">
              Newly Answered &amp; Verified
            </h4>
          </div>
          <span className="rounded bg-emerald-100/80 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-emerald-800">
            {delta.newlyAnswered.length}
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {delta.newlyAnswered.length === 0 ? (
            <p className="px-4 py-5 text-center text-xs text-slate-500">
              No previously open v1 pillars were resolved in this reply.
            </p>
          ) : (
            delta.newlyAnswered.map((item) => (
              <div key={item.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    {item.label}
                  </span>
                  {item.replySpan && (
                    <button
                      type="button"
                      onClick={() =>
                        onHighlightReply(item.replySpan!, "confirmed")
                      }
                      title="Click to inspect exact span in Client Reply"
                      className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-emerald-700 transition-colors hover:bg-emerald-100"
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
      <section className="overflow-hidden rounded-lg border border-blue-200 bg-white">
        <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/50 px-4 py-3">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-blue-600" />
            <h4 className="text-sm font-semibold tracking-tight text-[#0F172A]">
              Updated / Changed Scope
            </h4>
          </div>
          <span className="rounded bg-blue-100/80 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-blue-800">
            {delta.updatedScope.length}
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {delta.updatedScope.length === 0 ? (
            <p className="px-4 py-5 text-center text-xs text-slate-500">
              No existing v1 scope values were modified or added.
            </p>
          ) : (
            delta.updatedScope.map((item) => (
              <div key={item.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    {item.label}
                  </span>
                  {item.replySpan && (
                    <button
                      type="button"
                      onClick={() =>
                        onHighlightReply(item.replySpan!, "confirmed")
                      }
                      title="Click to inspect exact span in Client Reply"
                      className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-blue-700 transition-colors hover:bg-blue-100"
                    >
                      Reply chars {item.replySpan.start}–{item.replySpan.end}
                    </button>
                  )}
                </div>

                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      v1 Previous
                    </div>
                    <p className="mt-1 text-slate-700">{item.v1Value}</p>
                  </div>
                  <div className="rounded-md border border-blue-200 bg-blue-50/40 p-2.5 text-xs">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-blue-700">
                      v2 Updated
                    </div>
                    <p className="mt-1 font-medium text-[#0F172A]">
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
                    className={`mt-2 border-l-2 border-blue-400 bg-blue-50/30 py-1 pl-3 font-mono text-xs text-slate-700 ${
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
                    className="mt-2.5 inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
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
      <section className="overflow-hidden rounded-lg border border-amber-200 bg-white">
        <div className="flex items-center justify-between border-b border-amber-100 bg-amber-50/50 px-4 py-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-amber-600" />
            <h4 className="text-sm font-semibold tracking-tight text-[#0F172A]">
              Still Unanswered
            </h4>
          </div>
          <span className="rounded bg-amber-100/80 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-amber-800">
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

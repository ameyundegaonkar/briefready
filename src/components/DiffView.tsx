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
      <div className="rounded-xl border border-[#DCE1E7] bg-white px-4 py-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitCompareArrows className="h-4 w-4 text-[#0F172A]" />
            <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
              What Changed After Client Reply
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
              +{delta.newlyAnswered.length} answered
            </span>
            <span className="rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2.5 py-0.5 font-medium text-[#0F172A]">
              {delta.updatedScope.length} updated
            </span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
              {delta.stillUnanswered.length} still open
            </span>
          </div>
        </div>
      </div>

      {/* Newly Answered */}
      <section className="overflow-hidden rounded-xl border border-[#DCE1E7] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between border-b border-[#DCE1E7] bg-[#F4F6F9]/80 px-4 py-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <h4 className="text-sm font-semibold tracking-tight text-[#0F172A]">
              Newly Answered
            </h4>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-700">
            {delta.newlyAnswered.length}
          </span>
        </div>

        <div className="divide-y divide-[#DCE1E7]/70">
          {delta.newlyAnswered.length === 0 ? (
            <p className="px-4 py-5 text-center text-xs text-[#334155]">
              No missing details were answered in this reply.
            </p>
          ) : (
            delta.newlyAnswered.map((item) => (
              <div key={item.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded border border-[#DCE1E7] bg-[#F4F6F9] px-2 py-0.5 text-[11px] font-medium text-[#0F172A]">
                    {item.label}
                  </span>
                  {item.replySpan && (
                    <button
                      type="button"
                      onClick={() =>
                        onHighlightReply(item.replySpan!, "confirmed")
                      }
                      title="Show this quote inside the client reply"
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-100"
                    >
                      <span>Reply</span>
                      <span className="font-mono text-[10px] font-normal tabular-nums text-slate-400">
                        chars {item.replySpan.start}–{item.replySpan.end}
                      </span>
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
                    Show in Client Reply
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Updated Details */}
      <section className="overflow-hidden rounded-xl border border-[#DCE1E7] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between border-b border-[#DCE1E7] bg-[#F4F6F9]/80 px-4 py-3">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-[#0F172A]" />
            <h4 className="text-sm font-semibold tracking-tight text-[#0F172A]">
              Updated Details
            </h4>
          </div>
          <span className="rounded-full border border-[#DCE1E7] bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#0F172A]">
            {delta.updatedScope.length}
          </span>
        </div>

        <div className="divide-y divide-[#DCE1E7]/70">
          {delta.updatedScope.length === 0 ? (
            <p className="px-4 py-5 text-center text-xs text-[#334155]">
              No earlier details were changed in this reply.
            </p>
          ) : (
            delta.updatedScope.map((item) => (
              <div key={item.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded border border-[#DCE1E7] bg-[#F4F6F9] px-2 py-0.5 text-[11px] font-medium text-[#0F172A]">
                    {item.label}
                  </span>
                  {item.replySpan && (
                    <button
                      type="button"
                      onClick={() =>
                        onHighlightReply(item.replySpan!, "confirmed")
                      }
                      title="Show this quote inside the client reply"
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-100"
                    >
                      <span>Reply</span>
                      <span className="font-mono text-[10px] font-normal tabular-nums text-slate-400">
                        chars {item.replySpan.start}–{item.replySpan.end}
                      </span>
                    </button>
                  )}
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#DCE1E7] bg-[#F4F6F9] p-2.5 text-xs">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#334155]">
                      Before
                    </div>
                    <p className="mt-1 text-[#334155]">{item.v1Value}</p>
                  </div>
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/45 p-2.5 text-xs">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                      After Reply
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
                        ? "Show in client reply"
                        : undefined
                    }
                    className={`mt-2.5 rounded-r-lg border-l-2 border-emerald-500/60 bg-emerald-50/35 py-1.5 pl-3 text-xs text-[#334155] ${
                      item.replySpan
                        ? "cursor-pointer hover:text-[#0F172A]"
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
                    className="mt-2.5 inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F172A] hover:bg-[#F4F6F9]"
                  >
                    <Highlighter className="h-3 w-3" />
                    Show in Client Reply
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Still Waiting on Client */}
      <section className="overflow-hidden rounded-xl border border-[#DCE1E7] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between border-b border-[#DCE1E7] bg-[#F4F6F9]/80 px-4 py-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-amber-600" />
            <h4 className="text-sm font-semibold tracking-tight text-[#0F172A]">
              Still Waiting on Client
            </h4>
          </div>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-amber-800">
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

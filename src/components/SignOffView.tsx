import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  ListChecks,
  Lock,
  Printer,
  ShieldCheck,
  Square,
} from "lucide-react";
import type { SignOffPayload } from "../types/brief";
import { BrandLogo } from "./BrandLogo";

interface SignOffViewProps {
  payload: SignOffPayload | null;
  onExit: () => void;
}

export function SignOffView({ payload, onExit }: SignOffViewProps) {
  const [acknowledgedKeys, setAcknowledgedKeys] = useState<Set<string>>(
    () => new Set()
  );
  const [approverName, setApproverName] = useState("");
  const [approverRole, setApproverRole] = useState("");
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  const toggleAck = (key: string) => {
    setAcknowledgedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  if (!payload) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6 text-slate-900">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-base font-bold text-slate-900">
            Invalid or Corrupted Sign-Off Link
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            This shareable sign-off URL could not be decoded. Ask the sender for
            a fresh link or open the BriefReady workspace directly.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Exit Sign-Off View / Edit in BriefReady
          </button>
        </div>
      </div>
    );
  }

  const totalChecklistItems =
    payload.confirmedItems.length + payload.deliverables.length;
  const acknowledgedCount = acknowledgedKeys.size;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#18181B] print:bg-white">
      <header className="sticky top-0 z-20 border-b border-[#E6E5E0] bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo showTagline={false} />
            <span className="rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-medium text-[#059669]">
              Client Scope Sign-Off View
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E5E0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F6]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#27272A]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Exit Sign-Off View / Edit in BriefReady
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        {/* Title & Readiness Summary */}
        <section className="rounded-xl border border-[#E6E5E0] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#E6E5E0] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-[#18181B]">
                  {payload.projectType}
                </span>
                <span className="text-[11px] text-[#64748B]">
                  Read-Only Client Review
                </span>
              </div>
              <h1 className="mt-2 text-xl font-semibold tracking-tight text-[#18181B]">
                {payload.projectTitle}
              </h1>
            </div>

            <div className="rounded-xl border border-emerald-200/80 bg-[#ECFDF5] px-3.5 py-2 text-right">
              <div className="font-mono text-xs font-semibold tabular-nums text-[#059669]">
                {payload.verifiedPillarsCount}/{payload.totalPillars} Core
                Pillars Verified ({payload.readinessPercent}%)
              </div>
              {totalChecklistItems > 0 && (
                <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[#059669]/90">
                  {acknowledgedCount}/{totalChecklistItems} items reviewed by
                  you
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Verified Requirements with Quoted Evidence */}
        <section className="overflow-hidden rounded-xl border border-[#E6E5E0] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between border-b border-[#E6E5E0] bg-[#FAF9F6]/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#059669]" />
              <h2 className="text-sm font-semibold tracking-tight text-[#18181B]">
                Verified Scope &amp; Quoted Evidence
              </h2>
            </div>
            <span className="rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#059669]">
              {payload.confirmedItems.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {payload.confirmedItems.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-slate-500">
                No confirmed scope items attached yet.
              </p>
            ) : (
              payload.confirmedItems.map((item, idx) => {
                const key = `conf-${idx}`;
                const checked = acknowledgedKeys.has(key);
                return (
                  <div key={key} className="p-4">
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleAck(key)}
                        aria-label="Acknowledge requirement"
                        className="mt-0.5 shrink-0 text-slate-500 hover:text-emerald-700 print:hidden"
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Square className="h-4 w-4 text-slate-400" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                            {item.slotLabel}
                          </span>
                          {item.quoteSpan && (
                            <span className="font-mono text-[10px] text-emerald-700">
                              chars {item.quoteSpan.start}–{item.quoteSpan.end}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-sm font-medium text-slate-900">
                          {item.statement}
                        </p>
                        {item.exactQuote && (
                          <blockquote className="mt-2 border-l-2 border-emerald-400 bg-emerald-50/40 py-1 pl-3 font-mono text-xs text-slate-600">
                            “{item.exactQuote}”
                          </blockquote>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Deliverables Checklist */}
        <section className="overflow-hidden rounded-xl border border-[#E6E5E0] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between border-b border-[#E6E5E0] bg-[#FAF9F6]/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-[#059669]" />
              <h2 className="text-sm font-semibold tracking-tight text-[#18181B]">
                Deliverables Checklist
              </h2>
            </div>
            <span className="rounded-full border border-[#E6E5E0] bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#64748B]">
              {payload.deliverables.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {payload.deliverables.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-slate-500">
                No deliverables listed.
              </p>
            ) : (
              payload.deliverables.map((d, idx) => {
                const key = `deliv-${idx}`;
                const ack = acknowledgedKeys.has(key);
                return (
                  <div
                    key={key}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleAck(key)}
                        aria-label="Acknowledge deliverable"
                        className="shrink-0 text-slate-500 hover:text-emerald-700 print:hidden"
                      >
                        {ack ? (
                          <CheckSquare className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Square className="h-4 w-4 text-slate-400" />
                        )}
                      </button>
                      <span className="font-mono text-xs font-bold text-slate-500">
                        {d.checked ? "[x]" : "[ ]"}
                      </span>
                      <span className="text-sm font-medium text-slate-900">
                        {d.item}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {d.verificationBadge}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Open Decisions & Curated Questions */}
        <section className="overflow-hidden rounded-xl border border-[#E6E5E0] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between border-b border-[#E6E5E0] bg-[#FAF9F6]/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#D97706]" />
              <h2 className="text-sm font-semibold tracking-tight text-[#18181B]">
                Open Decisions &amp; Questions Awaiting Confirmation
              </h2>
            </div>
            <span className="rounded-full border border-amber-200/80 bg-[#FFFBEB] px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#D97706]">
              {payload.curatedQuestions.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {payload.unresolvedDecisions.length > 0 && (
              <div className="flex flex-wrap gap-2 bg-slate-50/60 px-4 py-3">
                {payload.unresolvedDecisions.map((u, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-900"
                  >
                    <Lock className="h-3 w-3 text-amber-600" />
                    {u.label}: {u.reason}
                  </span>
                ))}
              </div>
            )}

            {payload.curatedQuestions.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs font-medium text-emerald-700">
                No open questions — ready for final sign-off!
              </p>
            ) : (
              payload.curatedQuestions.map((q, idx) => (
                <div key={idx} className="p-4 text-xs">
                  <span className="mr-2 font-mono font-bold text-slate-400">
                    {idx + 1}.
                  </span>
                  <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                    {q.label}
                  </span>
                  <span className="text-slate-900">{q.question}</span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Approve Scope & Copy Confirmation Receipt */}
        <section className="overflow-hidden rounded-xl border border-[#E6E5E0] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)] print:border-slate-300">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E5E0] bg-[#FAF9F6]/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#059669]" />
              <h2 className="text-sm font-semibold tracking-tight text-[#18181B]">
                Approve Scope &amp; Copy Confirmation
              </h2>
            </div>

            {totalChecklistItems > 0 && (
              <button
                type="button"
                onClick={() => {
                  const all = new Set<string>();
                  payload.confirmedItems.forEach((_, idx) =>
                    all.add(`conf-${idx}`)
                  );
                  payload.deliverables.forEach((_, idx) =>
                    all.add(`deliv-${idx}`)
                  );
                  setAcknowledgedKeys(all);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 print:hidden"
              >
                <CheckSquare className="h-3 w-3" />
                Check All Reviewed ({acknowledgedCount}/{totalChecklistItems})
              </button>
            )}
          </div>

          <div className="space-y-4 p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:hidden">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Your Full Name *
                </label>
                <input
                  type="text"
                  value={approverName}
                  onChange={(e) => setApproverName(e.target.value)}
                  placeholder="e.g., Dr. Priya Nair"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Role / Title (optional)
                </label>
                <input
                  type="text"
                  value={approverRole}
                  onChange={(e) => setApproverRole(e.target.value)}
                  placeholder="e.g., Founder / Clinic Director"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                />
              </div>
            </div>

            {(() => {
              const trimmedName = approverName.trim();
              const trimmedRole = approverRole.trim();
              const approverLabel = trimmedName
                ? trimmedRole
                  ? `${trimmedName} (${trimmedRole})`
                  : trimmedName
                : "[Your Name]";
              const formattedDate = new Date().toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              });
              const receiptText = `SCOPE APPROVED: ${payload.projectTitle} | Verified Pillars: ${payload.verifiedPillarsCount}/${payload.totalPillars} | Reviewed Items: ${acknowledgedCount}/${totalChecklistItems} | Approved by: ${approverLabel} on ${formattedDate}`;

              const handleCopyReceipt = async () => {
                if (!trimmedName) return;
                try {
                  await navigator.clipboard.writeText(receiptText);
                } catch {
                  const ta = document.createElement("textarea");
                  ta.value = receiptText;
                  ta.style.position = "fixed";
                  ta.style.opacity = "0";
                  document.body.appendChild(ta);
                  ta.select();
                  document.execCommand("copy");
                  document.body.removeChild(ta);
                }
                setCopiedReceipt(true);
                window.setTimeout(() => setCopiedReceipt(false), 2200);
              };

              return (
                <>
                  <div className="rounded-lg border border-[#E6E5E0] bg-[#18181B] p-3 font-mono text-xs leading-relaxed text-emerald-300 print:border-slate-300 print:bg-slate-50 print:text-slate-900">
                    {receiptText}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                    <span className="text-[11px] text-[#64748B]">
                      {trimmedName
                        ? "Ready to copy and paste back into WhatsApp, Slack, or email."
                        : "Enter your name above to enable the approval receipt."}
                    </span>

                    <button
                      type="button"
                      disabled={!trimmedName}
                      onClick={handleCopyReceipt}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
                    >
                      {copiedReceipt ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Confirmation Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy Approval Receipt
                        </>
                      )}
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </section>
      </main>
    </div>
  );
}

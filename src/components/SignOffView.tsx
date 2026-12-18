import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  ListChecks,
  Loader2,
  Lock,
  Printer,
  ShieldCheck,
  Square,
} from "lucide-react";
import type { SignOffPayload, SignOffSyncState } from "../types/brief";
import { computeBriefId } from "../lib/signoffCodec";
import { fetchSignOffState, saveSignOffState } from "../lib/signoffSync";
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
  const [clientNotes, setClientNotes] = useState("");
  const [syncState, setSyncState] = useState<SignOffSyncState | null>(null);
  const [isSavingApproval, setIsSavingApproval] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);
  const [hasCheckedSync, setHasCheckedSync] = useState(false);

  const briefId = payload
    ? payload.briefId?.trim() ||
      computeBriefId(
        payload.projectTitle ?? "",
        JSON.stringify(payload.deliverables ?? [])
      )
    : "";

  useEffect(() => {
    if (!payload || !briefId) {
      setHasCheckedSync(true);
      return;
    }
    let active = true;
    void fetchSignOffState(briefId)
      .then(({ state }) => {
        if (!active) return;
        setHasCheckedSync(true);
        if (!state) return;
        setSyncState(state);
        if (state.approvedBy) setApproverName(state.approvedBy);
        if (state.approvedRole) setApproverRole(state.approvedRole);
        if (state.clientNotes) setClientNotes(state.clientNotes);
        if (
          Array.isArray(state.checkedDeliverableIds) &&
          state.checkedDeliverableIds.length > 0
        ) {
          setAcknowledgedKeys(new Set(state.checkedDeliverableIds));
        }
      })
      .catch(() => {
        if (active) setHasCheckedSync(true);
      });
    return () => {
      active = false;
    };
  }, [briefId, payload]);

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

  const generatedAtMs = payload?.generatedAt
    ? Date.parse(payload.generatedAt)
    : NaN;
  const isExpiredLink =
    Boolean(payload) &&
    hasCheckedSync &&
    !syncState?.approved &&
    Number.isFinite(generatedAtMs) &&
    Date.now() - generatedAtMs > 7 * 86_400_000;

  if (!payload || !briefId || isExpiredLink) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6 text-slate-900">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-base font-bold text-slate-900">
            This approval link is invalid or expired
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            This shareable sign-off URL could not be decoded or has expired. Ask
            the sender for a fresh approval link or return to the BriefReady
            workspace.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Workspace
          </button>
        </div>
      </div>
    );
  }

  const confirmedItems = Array.isArray(payload.confirmedItems)
    ? payload.confirmedItems
    : [];
  const deliverables = Array.isArray(payload.deliverables)
    ? payload.deliverables
    : [];
  const unresolvedDecisions = Array.isArray(payload.unresolvedDecisions)
    ? payload.unresolvedDecisions
    : [];
  const curatedQuestions = Array.isArray(payload.curatedQuestions)
    ? payload.curatedQuestions
    : [];

  const totalChecklistItems = confirmedItems.length + deliverables.length;
  const acknowledgedCount = acknowledgedKeys.size;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#18181B] print:bg-white">
      <header className="sticky top-0 z-20 border-b border-[#E6E5E0] bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo showTagline={false} />
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              Client Approval Page
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F4F6F9]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to BriefReady Editor
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        {syncState?.approved && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong className="font-semibold">
                  Approved by {syncState.approvedBy}
                  {syncState.approvedRole ? ` (${syncState.approvedRole})` : ""}
                </strong>
                <span className="ml-2 font-mono text-[11px] text-emerald-700">
                  •{" "}
                  {syncState.approvedAt
                    ? new Date(syncState.approvedAt).toLocaleString()
                    : "Just now"}
                </span>
              </span>
            </div>
            <span className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              Synced to Workspace
            </span>
          </div>
        )}

        {/* Title & Readiness Summary */}
        <section className="rounded-xl border border-[#DCE1E7] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#DCE1E7] bg-[#F4F6F9] px-2.5 py-0.5 text-[11px] font-medium text-[#0F172A]">
                  {payload.projectType}
                </span>
                <span className="text-[11px] text-[#334155]">
                  Read-Only Client Review
                </span>
              </div>
              <h1 className="mt-2 text-xl font-semibold tracking-tight text-[#0F172A]">
                {payload.projectTitle}
              </h1>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-right">
              <div className="font-mono text-xs font-semibold tabular-nums text-emerald-700">
                {payload.verifiedPillarsCount} of {payload.totalPillars} Key
                Details Confirmed ({payload.readinessPercent}%)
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
              <h2 className="text-sm font-semibold tracking-tight text-[#0F172A]">
                Confirmed Details &amp; Exact Quotes
              </h2>
            </div>
            <span className="rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#059669]">
              {confirmedItems.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {confirmedItems.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-slate-500">
                No confirmed scope items attached yet.
              </p>
            ) : (
              confirmedItems.map((item, idx) => {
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
              {deliverables.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {deliverables.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-slate-500">
                No deliverables listed.
              </p>
            ) : (
              deliverables.map((d, idx) => {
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
              {curatedQuestions.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {unresolvedDecisions.length > 0 && (
              <div className="flex flex-wrap gap-2 bg-slate-50/60 px-4 py-3">
                {unresolvedDecisions.map((u, idx) => (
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

            {curatedQuestions.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs font-medium text-emerald-700">
                No open questions — ready for final sign-off!
              </p>
            ) : (
              curatedQuestions.map((q, idx) => (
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
                  confirmedItems.forEach((_, idx) =>
                    all.add(`conf-${idx}`)
                  );
                  deliverables.forEach((_, idx) =>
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
                  className="w-full rounded-lg border border-[#CBD5E1] bg-[#FAF9F6]/60 px-3 py-2 text-xs text-[#18181B] placeholder:text-slate-500 focus:border-[#059669] focus:bg-white focus:outline-none"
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
                  className="w-full rounded-lg border border-[#CBD5E1] bg-[#FAF9F6]/60 px-3 py-2 text-xs text-[#18181B] placeholder:text-slate-500 focus:border-[#059669] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="print:hidden">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Client Notes or Kickoff Remarks (optional)
              </label>
              <textarea
                rows={2}
                value={clientNotes}
                onChange={(e) => setClientNotes(e.target.value)}
                placeholder="Any specific sign-off notes, kickoff dates, or staging preferences..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-[#FAF9F6]/60 px-3 py-2 text-xs text-[#18181B] placeholder:text-slate-500 focus:border-[#059669] focus:bg-white focus:outline-none"
              />
            </div>

            {saveError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {saveError}
              </div>
            )}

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

              const handleApproveScope = async () => {
                if (!trimmedName || isSavingApproval) return;
                setSaveError(null);
                setIsSavingApproval(true);
                try {
                  const nowIso = new Date().toISOString();
                  const record: SignOffSyncState = {
                    briefId,
                    approved: true,
                    approvedBy: trimmedName,
                    approvedRole: trimmedRole || undefined,
                    approvedAt: nowIso,
                    checkedDeliverableIds: Array.from(acknowledgedKeys),
                    clientNotes: clientNotes.trim(),
                    lockedBaseline: {
                      projectTitle: payload.projectTitle,
                      projectType: payload.projectType,
                      deliverables: deliverables.map((d) => d.item),
                      readinessPercent: payload.readinessPercent,
                      lockedAt: nowIso,
                    },
                    updatedAt: nowIso,
                  };
                  const { state } = await saveSignOffState(record);
                  setSyncState(state);
                } catch (err) {
                  setSaveError(
                    err instanceof Error
                      ? err.message
                      : "Failed to save approval status."
                  );
                } finally {
                  setIsSavingApproval(false);
                }
              };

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
                      {syncState?.approved
                        ? "Scope approval saved and synced back to the project workspace."
                        : trimmedName
                          ? "Click Approve Scope to lock this baseline and notify the team."
                          : "Enter your name above to approve scope or copy receipt."}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!trimmedName || isSavingApproval}
                        onClick={() => void handleApproveScope()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
                      >
                        {isSavingApproval ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Saving Approval...
                          </>
                        ) : syncState?.approved ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Update Saved Approval
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Approve Scope
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={!trimmedName}
                        onClick={handleCopyReceipt}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-white px-4 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F4F6F9] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {copiedReceipt ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Confirmation Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Receipt
                          </>
                        )}
                      </button>
                    </div>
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

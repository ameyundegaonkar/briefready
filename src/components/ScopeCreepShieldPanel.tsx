import { useState } from "react";
import {
  AlertOctagon,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Shield,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  evaluateScopeCreep,
  SAMPLE_SCOPE_CREEP_MESSAGE,
  type ScopeCreepAnalysis,
} from "../lib/scopeCreepShield";
import type {
  RawExtractionResponse,
  SignOffSyncState,
  VerifiedBrief,
} from "../types/brief";

interface ScopeCreepShieldPanelProps {
  baselineBrief: VerifiedBrief;
  signOffState: SignOffSyncState | null;
  onNotify?: (message: string, tone?: "success" | "info" | "error") => void;
}

export function ScopeCreepShieldPanel({
  baselineBrief,
  signOffState,
  onNotify,
}: ScopeCreepShieldPanelProps) {
  const [messageText, setMessageText] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [analysis, setAnalysis] = useState<ScopeCreepAnalysis | null>(null);
  const [copiedReply, setCopiedReply] = useState(false);

  const handleLoadSample = () => {
    setMessageText(SAMPLE_SCOPE_CREEP_MESSAGE);
    setAnalysis(null);
    onNotify?.("Loaded sample mid-sprint client message", "info");
  };

  const handleCheckScope = async (useAiAssist = false) => {
    const trimmed = messageText.trim();
    if (!trimmed || isChecking) return;

    if (!useAiAssist) {
      const result = evaluateScopeCreep(baselineBrief, trimmed, {
        signOffState,
        analyzedVia: "deterministic",
      });
      setAnalysis(result);
      return;
    }

    setIsChecking(true);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 30_000);
    try {
      const resp = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          rawText: trimmed,
          replyContext: {
            projectTitle: baselineBrief.projectTitle,
            projectType: baselineBrief.projectType ?? "General Software",
            openQuestions: [],
            existingConfirmed: baselineBrief.deliverables.map((d) => ({
              slot: "deliverables",
              statement: d.item,
            })),
          },
        }),
      });

      const contentType = resp.headers.get("content-type") ?? "";
      if (resp.ok && contentType.includes("application/json")) {
        const raw = (await resp.json()) as RawExtractionResponse;
        const aiItems = [
          ...raw.deliverablesChecklist.map((d) => ({
            title: d.item,
            exactQuote: d.exactQuote,
          })),
          ...raw.candidates
            .filter((c) => c.slot === "deliverables" || c.slot === "constraints" || c.slot === "other")
            .map((c) => ({
              title: c.statement,
              exactQuote: c.exactQuote,
            })),
        ];
        setAnalysis(
          evaluateScopeCreep(baselineBrief, trimmed, {
            aiExtractedItems: aiItems,
            signOffState,
            analyzedVia: "hybrid-ai",
            modelUsed: raw.modelUsed,
          })
        );
        return;
      }
    } catch {
      // Fall back gracefully to deterministic baseline comparison
    } finally {
      window.clearTimeout(timer);
      setIsChecking(false);
    }

    setAnalysis(
      evaluateScopeCreep(baselineBrief, trimmed, {
        signOffState,
        analyzedVia: "offline-fallback",
      })
    );
    onNotify?.(
      "Live AI unavailable — used Cached Snapshot (Demo Mode)",
      "info"
    );
  };

  const handleCopyChangeRequest = async () => {
    if (!analysis?.changeRequestReply) return;
    try {
      await navigator.clipboard.writeText(analysis.changeRequestReply);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = analysis.changeRequestReply;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedReply(true);
    window.setTimeout(() => setCopiedReply(false), 1800);
    onNotify?.("Change Request / Phase 2 Quote copied to clipboard");
  };

  return (
    <section
      aria-label="Mid-Sprint Scope-Creep Shield"
      className="overflow-hidden rounded-xl border border-[#DCE1E7] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE1E7] bg-[#F4F6F9]/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#0F172A]" />
          <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
            Scope-Creep Shield
          </h3>
          <span className="rounded-full border border-[#DCE1E7] bg-white px-2 py-0.5 text-[10px] font-medium text-[#334155]">
            Post-Approval Guard
          </span>
        </div>

        <button
          type="button"
          onClick={handleLoadSample}
          className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100/70"
        >
          <Sparkles className="h-3 w-3" />
          Load Sample Scope-Creep Message
        </button>
      </div>

      <div className="space-y-4 p-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#334155]">
            Paste a mid-project client Slack/WhatsApp/email ask to compare
            against your locked v1 baseline ({baselineBrief.deliverables.length}{" "}
            locked deliverables):
          </label>
          <textarea
            rows={3}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder='e.g., "Can we also add multi-currency invoicing and an AI chatbot before next Friday?"'
            className="w-full rounded-lg border border-[#CBD5E1] bg-white p-3 text-xs leading-relaxed text-[#0F172A] placeholder:text-slate-500 focus:border-[#0F172A] focus:outline-none"
          />
          <div className="mt-2.5 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={!messageText.trim() || isChecking}
              onClick={() => void handleCheckScope(false)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Check Against Locked Baseline
            </button>
            <button
              type="button"
              disabled={!messageText.trim() || isChecking}
              onClick={() => void handleCheckScope(true)}
              title="Compare using both /api/analyze extraction and deterministic baseline rules"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F4F6F9] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isChecking ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Checking with AI...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-[#334155]" />
                  Deep AI + Baseline Check
                </>
              )}
            </button>
          </div>
        </div>

        {analysis && (
          <div className="space-y-4 border-t border-[#DCE1E7] pt-4">
            {/* Verdict Banner */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                analysis.outOfScopeAdditions.length > 0
                  ? "border-rose-200 bg-rose-50/75 text-rose-800"
                  : "border-emerald-200 bg-emerald-50/75 text-emerald-800"
              }`}
            >
              <div className="flex items-center gap-2">
                {analysis.outOfScopeAdditions.length > 0 ? (
                  <AlertOctagon className="h-4 w-4 shrink-0 text-rose-600" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                )}
                <span className="font-semibold">{analysis.verdict}</span>
                {analysis.outOfScopeAdditions.length > 0 && (
                  <span className="font-mono text-[11px] font-semibold tabular-nums">
                    (+{analysis.totalExtraMinDays}–{analysis.totalExtraMaxDays}{" "}
                    extra dev-days)
                  </span>
                )}
              </div>

              <span
                title={
                  analysis.analyzedVia === "offline-fallback"
                    ? "Live AI was temporarily unavailable, so deterministic baseline rules ran in Demo Mode."
                    : undefined
                }
                className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                  analysis.analyzedVia === "offline-fallback"
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-current/20 bg-white font-mono"
                }`}
              >
                {analysis.analyzedVia === "hybrid-ai"
                  ? `AI${analysis.modelUsed ? ` (${analysis.modelUsed})` : ""} + Baseline Diff`
                  : analysis.analyzedVia === "offline-fallback"
                    ? "Cached Snapshot (Demo Mode)"
                    : "Instant Baseline Diff"}
              </span>
            </div>

            {/* Flagged Out-of-Scope Items */}
            {analysis.outOfScopeAdditions.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Flagged Out-of-Scope Additions (
                  {analysis.outOfScopeAdditions.length})
                </p>
                <div className="divide-y divide-[#DCE1E7]/70 rounded-lg border border-[#DCE1E7]">
                  {analysis.outOfScopeAdditions.map((item) => (
                    <div key={item.id} className="p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#0F172A]">
                          {item.title}
                        </span>
                        <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-rose-700">
                          {item.complexity} · +{item.estimatedMinDays}–
                          {item.estimatedMaxDays} dev-days
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#334155]">
                        {item.reason}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {item.heuristicTags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded border border-[#DCE1E7] bg-[#F4F6F9] px-1.5 py-0.5 text-[10px] font-medium text-[#334155]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Matched In-Scope Items */}
            {analysis.matchedInScopeItems.length > 0 && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 text-xs">
                <p className="font-semibold text-emerald-800">
                  Already Covered by Locked Baseline (
                  {analysis.matchedInScopeItems.length}):
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-[#334155]">
                  {analysis.matchedInScopeItems.map((m, idx) => (
                    <li key={idx}>
                      <strong>{m.clause}</strong> (matches &ldquo;
                      {m.matchedBaselineTitle}&rdquo;)
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Change Request / Phase 2 Quote Reply */}
            {analysis.changeRequestReply && (
              <div className="space-y-2 rounded-xl border border-[#DCE1E7] bg-[#F8FAFC] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0F172A]">
                    Change Request / Phase 2 Quote Reply
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyChangeRequest()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                  >
                    {copiedReply ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copied Reply!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy Change Request / Phase 2 Quote
                      </>
                    )}
                  </button>
                </div>
                <pre className="max-h-[240px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#DCE1E7] bg-white p-3 font-sans text-xs leading-relaxed text-[#0F172A]">
                  {analysis.changeRequestReply}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  Gauge,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  computeEffortBand,
  formatTradeOffProposalEmail,
  formatWorkingWindowLabel,
  PROFILE_MULTIPLIER,
  simulateBriefFeasibility,
  SIZE_BANDS,
} from "../lib/feasibilitySimulator";
import type {
  ComplexitySize,
  DeliveryPhase,
  SimulatorOverrides,
  VerifiedBrief,
} from "../types/brief";

interface FeasibilitySimulatorPanelProps {
  brief: VerifiedBrief;
  onUpdateOverrides: (next: SimulatorOverrides) => void;
  onNotify?: (message: string, tone?: "success" | "info" | "error") => void;
}

const COMPLEXITY_SIZES: readonly ComplexitySize[] = ["S", "M", "L"] as const;

export function FeasibilitySimulatorPanel({
  brief,
  onUpdateOverrides,
  onNotify,
}: FeasibilitySimulatorPanelProps) {
  const [copiedProposal, setCopiedProposal] = useState(false);
  const [showEmailPreview, setShowEmailPreview] = useState(false);
  const [showFormulaBreakdown, setShowFormulaBreakdown] = useState(false);
  const [flippedToOnTrackFromRisky, setFlippedToOnTrackFromRisky] =
    useState(false);
  const prevStatusRef = useRef<string | null>(null);

  const overrides: SimulatorOverrides = {
    phaseByItemId: brief.simulatorOverrides?.phaseByItemId ?? {},
    sizeByItemId: brief.simulatorOverrides?.sizeByItemId ?? {},
    targetWorkingDays: brief.simulatorOverrides?.targetWorkingDays ?? null,
  };

  const simulation = simulateBriefFeasibility(brief, overrides);
  const baselineSimulation = simulateBriefFeasibility(brief, {
    phaseByItemId: {},
    sizeByItemId: {},
    targetWorkingDays: overrides.targetWorkingDays ?? null,
  });

  if (prevStatusRef.current === null) {
    prevStatusRef.current = simulation.status;
  } else if (prevStatusRef.current !== simulation.status) {
    const prev = prevStatusRef.current;
    prevStatusRef.current = simulation.status;
    if (
      (prev === "Overcommitted" || prev === "Tight / At Risk") &&
      simulation.status === "On Track" &&
      simulation.phase2LikelyDays > 0 &&
      !flippedToOnTrackFromRisky
    ) {
      setFlippedToOnTrackFromRisky(true);
    } else if (simulation.status !== "On Track" && flippedToOnTrackFromRisky) {
      setFlippedToOnTrackFromRisky(false);
    }
  }

  const showPayoffCallout =
    simulation.status === "On Track" &&
    simulation.phase2LikelyDays > 0 &&
    (baselineSimulation.status !== "On Track" || flippedToOnTrackFromRisky);

  const [targetDaysDraft, setTargetDaysDraft] = useState<string>(
    String(simulation.timeline.grossWorkingDays)
  );

  useEffect(() => {
    setTargetDaysDraft(String(simulation.timeline.grossWorkingDays));
  }, [simulation.timeline.grossWorkingDays]);

  const profileMultiplier =
    PROFILE_MULTIPLIER[simulation.projectType] ?? 1.0;
  const bandS = computeEffortBand("S", simulation.projectType);
  const bandM = computeEffortBand("M", simulation.projectType);
  const bandL = computeEffortBand("L", simulation.projectType);
  const windowLabel = formatWorkingWindowLabel(
    simulation.timeline.grossWorkingDays
  );

  const proposalEmail = formatTradeOffProposalEmail(brief, simulation);

  const handleTogglePhase = (itemId: string, nextPhase: DeliveryPhase) => {
    onUpdateOverrides({
      ...overrides,
      phaseByItemId: {
        ...overrides.phaseByItemId,
        [itemId]: nextPhase,
      },
    });
  };

  const handleChangeSize = (itemId: string, nextSize: ComplexitySize) => {
    onUpdateOverrides({
      ...overrides,
      sizeByItemId: {
        ...overrides.sizeByItemId,
        [itemId]: nextSize,
      },
    });
  };

  const handleChangeTargetDays = (nextDays: number | null) => {
    onUpdateOverrides({
      ...overrides,
      targetWorkingDays: nextDays,
    });
  };

  const handleResetSimulator = () => {
    onUpdateOverrides({
      phaseByItemId: {},
      sizeByItemId: {},
      targetWorkingDays: null,
    });
    onNotify?.("Simulator reset to brief defaults", "info");
  };

  const handleCopyProposal = async () => {
    try {
      await navigator.clipboard.writeText(proposalEmail);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = proposalEmail;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedProposal(true);
    window.setTimeout(() => setCopiedProposal(false), 1800);
    onNotify?.("Phase 1 vs. Phase 2 Trade-Off Proposal copied");
  };

  const hasCustomOverrides =
    Object.keys(overrides.phaseByItemId ?? {}).length > 0 ||
    Object.keys(overrides.sizeByItemId ?? {}).length > 0 ||
    (overrides.targetWorkingDays !== null &&
      overrides.targetWorkingDays !== undefined);

  const statusConfig =
    simulation.status === "On Track"
      ? {
          badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
          bar: "bg-emerald-600",
          banner: "border-emerald-200 bg-emerald-50/70",
          icon: CheckCircle2,
          iconColor: "text-emerald-600",
        }
      : simulation.status === "Tight / At Risk"
        ? {
            badge: "border-amber-200 bg-amber-50 text-amber-800",
            bar: "bg-amber-500",
            banner: "border-amber-200 bg-amber-50/70",
            icon: AlertTriangle,
            iconColor: "text-amber-600",
          }
        : {
            badge: "border-rose-200 bg-rose-50 text-rose-700",
            bar: "bg-rose-600",
            banner: "border-rose-200 bg-rose-50/70",
            icon: ShieldAlert,
            iconColor: "text-rose-600",
          };

  const StatusIcon = statusConfig.icon;
  const safeUtil = Number.isFinite(simulation.utilizationPercent)
    ? simulation.utilizationPercent
    : 0;
  const clampedBarPercent = Math.min(100, Math.max(0, safeUtil));

  return (
    <div data-tour="simulator-panel" className="space-y-4">
      {/* Feasibility Summary & Timeline Gauge Card */}
      <section
        data-tour="simulator-meter"
        className="rounded-xl border border-[#DCE1E7] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-colors duration-200 ease-out sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Gauge className="h-4 w-4 shrink-0 text-[#0F172A]" />
              <h2 className="text-sm font-semibold tracking-tight text-[#0F172A]">
                Scope-to-Timeline Feasibility &amp; MVP Simulator
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors duration-200 ease-out ${statusConfig.badge}`}
              >
                <StatusIcon className={`h-3 w-3 ${statusConfig.iconColor}`} />
                {simulation.status}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#475569]">
              Instant effort estimate comparing your scope against the target
              deadline ({simulation.projectType} profile).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasCustomOverrides && (
              <button
                type="button"
                onClick={handleResetSimulator}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[#DCE1E7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#334155] transition-colors hover:bg-[#F4F6F9] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/25"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Toggles
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowEmailPreview((prev) => !prev)}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[#DCE1E7] bg-white px-3 py-1 text-[11px] font-medium text-[#0F172A] transition-colors hover:bg-[#F4F6F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/25"
            >
              {showEmailPreview ? (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-[#334155]" />
                  Hide Email
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-[#334155]" />
                  Preview Email
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleCopyProposal()}
              className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/30"
            >
              {copiedProposal ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Proposal Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Phase 1 vs. Phase 2 Trade-Off Proposal
                </>
              )}
            </button>
          </div>
        </div>

        {/* Feasibility Meter Bar */}
        <div
          className={`mt-4 rounded-xl border p-4 transition-colors duration-200 ease-out ${statusConfig.banner}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#0F172A]">
                Phase 1 Load:{" "}
                <span className="font-mono tabular-nums">
                  {simulation.phase1MinDays}–{simulation.phase1MaxDays} dev-days
                </span>
              </span>
              <span className="text-[#64748B]">·</span>
              <span className="font-mono text-[11px] tabular-nums text-[#334155]">
                ~{simulation.phase1LikelyDays} likely days (
                {simulation.phase1StoryPoints} pts)
              </span>
            </div>

            <span className="font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
              {simulation.daysDelta >= 0
                ? `${simulation.daysDelta} days under net budget`
                : `${Math.abs(simulation.daysDelta)} days over net budget`}
            </span>
          </div>

          {/* Transparent Math Trigger & Breakdown */}
          <div className="mt-1.5">
            <button
              type="button"
              aria-expanded={showFormulaBreakdown}
              onClick={() => setShowFormulaBreakdown((prev) => !prev)}
              title={`Base ${simulation.projectType} profile (×${profileMultiplier}) + S/M/L deliverable bands vs. ${simulation.timeline.netBuildDays} net build days (${simulation.timeline.grossWorkingDays} gross − ${simulation.timeline.bufferDays} QA/release buffer)`}
              className="group inline-flex items-center gap-1 text-[11px] font-medium text-[#475569] underline decoration-slate-300 underline-offset-2 transition-colors hover:text-[#0F172A]"
            >
              <Calculator className="h-3 w-3 text-[#64748B] group-hover:text-[#0F172A]" />
              <span>How is this calculated?</span>
              {showFormulaBreakdown ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>

            {showFormulaBreakdown && (
              <div className="mt-2 rounded-lg border border-[#DCE1E7] bg-white/95 p-3 text-[11px] leading-relaxed text-[#334155]">
                <p className="font-semibold text-[#0F172A]">
                  Deterministic Formula: Base Project Profile + Deliverable Sizing + 20% QA/Release Buffer
                </p>
                <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  <div className="rounded border border-[#ECEEF2] bg-[#F8FAFC] px-2.5 py-1.5">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                      1. Base Profile
                    </span>
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-[#0F172A]">
                      {simulation.projectType} (×{profileMultiplier})
                    </span>
                  </div>
                  <div className="rounded border border-[#ECEEF2] bg-[#F8FAFC] px-2.5 py-1.5">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                      2. S / M / L Day Ranges
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-[#0F172A]">
                      S:{bandS.minDays}–{bandS.maxDays}d · M:{bandM.minDays}–
                      {bandM.maxDays}d · L:{bandL.minDays}–{bandL.maxDays}d
                    </span>
                    <span className="block font-mono text-[9.5px] tabular-nums text-[#64748B]">
                      (base {SIZE_BANDS.S.min}–{SIZE_BANDS.S.max} /{" "}
                      {SIZE_BANDS.M.min}–{SIZE_BANDS.M.max} /{" "}
                      {SIZE_BANDS.L.min}–{SIZE_BANDS.L.max}d)
                    </span>
                  </div>
                  <div className="rounded border border-[#ECEEF2] bg-[#F8FAFC] px-2.5 py-1.5">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                      3. Net Capacity Budget
                    </span>
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-[#0F172A]">
                      {simulation.timeline.grossWorkingDays}d −{" "}
                      {simulation.timeline.bufferDays}d QA ={" "}
                      {simulation.timeline.netBuildDays}d net
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/90 ring-1 ring-[#DCE1E7]">
            <div
              style={{ width: `${clampedBarPercent}%` }}
              className={`h-full rounded-full transition-[width,background-color] duration-200 ease-out ${statusConfig.bar}`}
            />
          </div>

          {showPayoffCallout && (
            <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-white/95 px-3 py-2 text-xs font-medium text-emerald-800 shadow-[0_1px_2px_rgba(16,185,129,0.08)]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>
                Saved{" "}
                <strong className="font-mono font-semibold tabular-nums text-emerald-900">
                  {simulation.phase2LikelyDays} dev-days
                </strong>{" "}
                ({simulation.phase2Count} Phase 2{" "}
                {simulation.phase2Count === 1 ? "deferral" : "deferrals"}) — target
                launch date is now achievable.
              </span>
            </div>
          )}

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5 text-[11px] text-[#334155]">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#334155]" />
              <span>
                Target window:{" "}
                <strong className="font-mono font-semibold tabular-nums text-[#0F172A]">
                  {windowLabel}
                </strong>{" "}
                <span className="font-mono tabular-nums">
                  ({simulation.timeline.netBuildDays} net build +{" "}
                  {simulation.timeline.bufferDays} QA/release buffer)
                </span>
              </span>
              <span className="text-[#64748B]">·</span>
              <span className="max-w-full truncate italic text-[#64748B] sm:max-w-[260px]">
                {simulation.timeline.sourceLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                  simulation.timeline.isOverridden
                    ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                    : simulation.timeline.timelineDetected
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-[#DCE1E7] bg-white text-[#475569]"
                }`}
              >
                {simulation.timeline.isOverridden
                  ? "Custom override"
                  : simulation.timeline.timelineDetected
                    ? "Extracted from client brief"
                    : "Default 3-week baseline"}
              </span>

              {simulation.timeline.isOverridden && (
                <button
                  type="button"
                  onClick={() => handleChangeTargetDays(null)}
                  className="text-[11px] font-semibold text-indigo-700 underline underline-offset-2 hover:text-indigo-900"
                >
                  Reset
                </button>
              )}

              <label className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#DCE1E7] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#0F172A] focus-within:border-[#0F172A] focus-within:ring-2 focus-within:ring-[#0F172A]/15">
                <span>Target days:</span>
                <input
                  type="number"
                  min={1}
                  max={180}
                  aria-label="Target working days override"
                  value={targetDaysDraft}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setTargetDaysDraft(raw);
                    const val = Number.parseInt(raw, 10);
                    if (Number.isFinite(val)) {
                      const clamped = Math.min(180, Math.max(1, val));
                      handleChangeTargetDays(clamped);
                    }
                  }}
                  onBlur={() => {
                    const val = Number.parseInt(targetDaysDraft, 10);
                    const clamped = Number.isFinite(val)
                      ? Math.min(180, Math.max(1, val))
                      : 1;
                    setTargetDaysDraft(String(clamped));
                    if (clamped !== simulation.timeline.grossWorkingDays) {
                      handleChangeTargetDays(clamped);
                    }
                  }}
                  className="w-12 bg-transparent text-right font-mono font-semibold tabular-nums text-[#0F172A] focus:outline-none"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Phase 1 vs Phase 2 Breakdown Cards */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-[#DCE1E7] bg-[#F8FAFC] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0F172A]">
                Phase 1 (MVP — Target Launch)
              </span>
              <span className="rounded-full bg-[#0F172A] px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-white">
                {simulation.phase1Count}{" "}
                {simulation.phase1Count === 1 ? "item" : "items"}
              </span>
            </div>
            <p className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
              {simulation.phase1MinDays}–{simulation.phase1MaxDays} dev-days{" "}
              <span className="text-xs font-normal text-[#64748B]">
                · {simulation.phase1StoryPoints} story points (
                {simulation.utilizationPercent}% net capacity)
              </span>
            </p>
          </div>

          <div className="rounded-lg border border-[#DCE1E7] bg-[#F8FAFC] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0F172A]">
                Phase 2 (Deferred Post-Launch)
              </span>
              <span className="rounded-full border border-[#DCE1E7] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#334155]">
                {simulation.phase2Count}{" "}
                {simulation.phase2Count === 1 ? "item" : "items"}
              </span>
            </div>
            <p className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[#334155]">
              {simulation.phase2MinDays}–{simulation.phase2MaxDays} dev-days{" "}
              <span className="text-xs font-normal text-[#64748B]">
                · {simulation.phase2StoryPoints} story points saved for v1.1
              </span>
            </p>
          </div>
        </div>

        {/* Optional Email Preview */}
        {showEmailPreview && (
          <div className="mt-4 rounded-xl border border-[#DCE1E7] bg-[#F8FAFC] p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#0F172A]">
                Trade-Off Proposal Email Preview
              </span>
              <button
                type="button"
                onClick={() => void handleCopyProposal()}
                className="text-[11px] font-semibold text-emerald-700 hover:underline"
              >
                Copy Email
              </button>
            </div>
            <pre className="max-h-[260px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#DCE1E7] bg-white p-3 font-sans text-xs leading-relaxed text-[#0F172A]">
              {proposalEmail}
            </pre>
          </div>
        )}
      </section>

      {/* Itemized Deliverable Trade-Off Table */}
      <section className="overflow-hidden rounded-xl border border-[#DCE1E7] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="border-b border-[#DCE1E7] bg-[#F4F6F9]/80 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold tracking-tight text-[#0F172A]">
              Deliverables Effort &amp; Phase Allocator
            </h3>
            <span className="font-mono text-[11px] tabular-nums text-[#334155]">
              {simulation.items.length} deliverables
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            Effort sizes are auto-estimated from each deliverable&apos;s scope
            keywords. Adjust them anytime to match your team&apos;s pace.
          </p>
        </div>

        {simulation.items.length === 0 ? (
          <p className="px-4 py-8 text-center text-xs text-[#64748B]">
            No deliverables extracted yet. Add deliverables in the Brief tab to
            run a Phase 1 vs. Phase 2 simulation.
          </p>
        ) : (
          <div className="divide-y divide-[#DCE1E7]/70">
            {simulation.items.map((item) => {
              const isPhase1 = item.phase === "phase1";
              return (
                <div
                  key={item.id}
                  className={`flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    isPhase1 ? "bg-white" : "bg-[#F8FAFC]/80"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-medium ${
                          isPhase1
                            ? "text-[#0F172A]"
                            : "text-[#64748B] line-through"
                        }`}
                      >
                        {item.item}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          item.isVerified
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                        }`}
                      >
                        {item.isVerified ? "Quote verified" : "Needs confirmation"}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {item.heuristicTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-[#DCE1E7] bg-[#F4F6F9] px-1.5 py-0.5 text-[10px] font-medium text-[#334155]"
                        >
                          {tag}
                        </span>
                      ))}
                      <span className="font-mono text-[11px] font-medium tabular-nums text-[#334155]">
                        {item.minDays}–{item.maxDays} days · {item.storyPoints} pts
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    {/* Complexity S/M/L Pill Switcher */}
                    <div
                      role="group"
                      aria-label={`Complexity for ${item.item}`}
                      className="inline-flex rounded-full border border-[#DCE1E7] bg-[#F4F6F9] p-0.5"
                    >
                      {COMPLEXITY_SIZES.map((sz) => {
                        const active = item.size === sz;
                        const band =
                          sz === "S" ? bandS : sz === "M" ? bandM : bandL;
                        const labelWord =
                          sz === "S" ? "Small" : sz === "M" ? "Medium" : "Large";
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => handleChangeSize(item.id, sz)}
                            title={`${labelWord}: ${band.minDays}–${band.maxDays} dev-days (${band.storyPoints} story points)`}
                            className={`whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums transition-colors ${
                              active
                                ? "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.1)]"
                                : "text-[#64748B] hover:text-[#0F172A]"
                            }`}
                          >
                            {sz} ({band.minDays}–{band.maxDays}d)
                          </button>
                        );
                      })}
                    </div>

                    {/* Phase 1 (MVP) vs Phase 2 (Defer) Switcher */}
                    <div
                      role="group"
                      aria-label={`Delivery phase for ${item.item}`}
                      className="inline-flex rounded-full border border-[#DCE1E7] bg-[#F4F6F9] p-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => handleTogglePhase(item.id, "phase1")}
                        className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all duration-150 ${
                          isPhase1
                            ? "bg-[#0F172A] text-white shadow-[0_1px_2px_rgba(15,23,42,0.12)]"
                            : "text-[#64748B] hover:text-[#0F172A]"
                        }`}
                      >
                        Phase 1 (MVP)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePhase(item.id, "phase2")}
                        className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all duration-150 ${
                          !isPhase1
                            ? "bg-amber-600 text-white shadow-[0_1px_2px_rgba(217,119,6,0.2)]"
                            : "text-[#64748B] hover:text-[#0F172A]"
                        }`}
                      >
                        Phase 2 (Defer)
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

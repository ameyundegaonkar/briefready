import type {
  ComplexitySize,
  DeliveryPhase,
  ProjectType,
  SimulatorOverrides,
  VerifiedBrief,
} from "../types/brief";

export type FeasibilityStatus = "On Track" | "Tight / At Risk" | "Overcommitted";

export interface SimulatedDeliverableEstimate {
  id: string;
  item: string;
  exactQuote: string;
  isVerified: boolean;
  defaultSize: ComplexitySize;
  size: ComplexitySize;
  phase: DeliveryPhase;
  minDays: number;
  maxDays: number;
  likelyDays: number;
  storyPoints: number;
  heuristicTags: string[];
}

export interface TimelineTargetAssessment {
  sourceLabel: string;
  timelineDetected: boolean;
  grossWorkingDays: number;
  bufferDays: number;
  netBuildDays: number;
  isOverridden: boolean;
}

export interface FeasibilitySimulationResult {
  projectType: ProjectType;
  items: SimulatedDeliverableEstimate[];
  timeline: TimelineTargetAssessment;
  phase1Count: number;
  phase1MinDays: number;
  phase1MaxDays: number;
  phase1LikelyDays: number;
  phase1StoryPoints: number;
  phase2Count: number;
  phase2MinDays: number;
  phase2MaxDays: number;
  phase2LikelyDays: number;
  phase2StoryPoints: number;
  status: FeasibilityStatus;
  /** Positive = spare working days under net build budget; negative = days over budget. */
  daysDelta: number;
  utilizationPercent: number;
}

interface HeuristicRule {
  tag: string;
  weight: number;
  pattern: RegExp;
}

const HEURISTIC_RULES: readonly HeuristicRule[] = [
  {
    tag: "Payments / Billing",
    weight: 3,
    pattern:
      /\b(stripe(?:\s+connect)?|razorpay|paypal|cashfree|payu|payment|checkout|billing|payout|subscription|invoic(?:e|ing))\b/i,
  },
  {
    tag: "Real-Time / Sync",
    weight: 3,
    pattern:
      /\b(real[- ]?time|websocket|live\s+tracking|streaming|sync|push\s+notification|instant\s+alert)\b/i,
  },
  {
    tag: "Auth / RBAC / KYC",
    weight: 3,
    pattern:
      /\b(auth(?:entication)?|sso|oauth|google\s+sso|otp|rbac|role[- ]?based|role\s+permissions?|kyc|gst\s+kyc|login|access\s+control)\b/i,
  },
  {
    tag: "Analytics / Admin UI",
    weight: 2,
    pattern:
      /\b(dashboard|analytics|triage\s+board|admin\s+panel|reporting|metrics|keyboard\s+shortcuts?)\b/i,
  },
  {
    tag: "3rd-Party API / Webhook",
    weight: 2,
    pattern:
      /\b(webhook|hubspot|slack|clearbit|whatsapp|shopify|salesforce|zapier|crm|erp|api|enrichment|integration)\b/i,
  },
  {
    tag: "Data Import / Catalog",
    weight: 2,
    pattern:
      /\b(csv|bulk\s+(?:import|order)|import|export|catalog|price[- ]tier|sku|inventory|search|filter)\b/i,
  },
  {
    tag: "Workflow / CRUD",
    weight: 1,
    pattern:
      /\b(onboarding|registration|booking|appointment|calendar|order\s+tracking|form|page|screen)\b/i,
  },
];

export const SIZE_BANDS: Record<
  ComplexitySize,
  { min: number; max: number; points: number }
> = {
  S: { min: 1.5, max: 2.5, points: 2 },
  M: { min: 3, max: 5, points: 5 },
  L: { min: 6, max: 10, points: 8 },
};

export const PROFILE_MULTIPLIER: Record<ProjectType, number> = {
  Website: 0.75,
  "Automation Tool": 0.85,
  "Web App": 1.0,
  "Mobile App": 1.2,
  "General Software": 1.0,
};

export function formatWorkingWindowLabel(grossWorkingDays: number): string {
  const safeDays = Math.max(1, Math.round(grossWorkingDays));
  const weeksRaw = safeDays / 5;
  if (safeDays % 5 === 0) {
    return `${weeksRaw} ${weeksRaw === 1 ? "week" : "weeks"} (${safeDays} working days)`;
  }
  const weeksRounded = Math.round(weeksRaw * 10) / 10;
  return `${safeDays} working days (~${weeksRounded} ${weeksRounded === 1 ? "week" : "weeks"})`;
}

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function roundHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

export function inferDeliverableComplexity(
  text: string,
  projectType: ProjectType
): { size: ComplexitySize; tags: string[] } {
  let score = 0;
  const tags: string[] = [];

  for (const rule of HEURISTIC_RULES) {
    if (rule.pattern.test(text)) {
      score += rule.weight;
      tags.push(rule.tag);
    }
  }

  // Additional scope-breadth hint ("and", comma-separated sub-features, multi-item phrasing)
  const clauseCount = text.split(/,|&|\band\b|\bplus\b/i).filter((s) => s.trim().length > 2).length;
  if (clauseCount >= 3) {
    score += 2;
  } else if (clauseCount === 2) {
    score += 1;
  }

  if (projectType === "Mobile App" && score >= 2) {
    score += 1;
  }

  if (score >= 4) {
    return {
      size: "L",
      tags: tags.length > 0 ? tags.slice(0, 3) : ["Core Feature"],
    };
  }
  if (score >= 2) {
    return {
      size: "M",
      tags: tags.length > 0 ? tags.slice(0, 3) : ["Standard Feature"],
    };
  }
  return {
    size: "S",
    tags: tags.length > 0 ? tags.slice(0, 2) : ["Focused Task"],
  };
}

export function computeEffortBand(
  size: ComplexitySize,
  projectType: ProjectType
): { minDays: number; maxDays: number; likelyDays: number; storyPoints: number } {
  const base = SIZE_BANDS[size];
  const mult = PROFILE_MULTIPLIER[projectType] ?? 1.0;
  const minDays = Math.max(0.5, roundHalf(base.min * mult));
  const maxDays = Math.max(minDays + 0.5, roundHalf(base.max * mult));
  const likelyDays = roundHalf((minDays + maxDays) / 2);
  const storyPoints = base.points;
  return { minDays, maxDays, likelyDays, storyPoints };
}

function parseWorkingDaysFromText(
  text: string,
  referenceDate: Date
): number | null {
  if (!text.trim()) return null;

  // 1. Explicit durations: e.g. "3 weeks", "6-week", "10 business days", "2 months"
  const durationRegex =
    /\b(\d+(?:\.\d+)?)\s*[-\s]?\s*(business\s+days?|working\s+days?|days?|weeks?|wks?|months?)\b/i;
  const durMatch = durationRegex.exec(text);
  if (durMatch) {
    const qty = Number.parseFloat(durMatch[1]);
    const unit = durMatch[2].toLowerCase();
    if (!Number.isNaN(qty) && qty > 0) {
      if (unit.includes("business") || unit.includes("working")) {
        return Math.max(1, Math.round(qty));
      }
      if (unit.startsWith("week") || unit.startsWith("wk")) {
        return Math.max(2, Math.round(qty * 5));
      }
      if (unit.startsWith("month")) {
        return Math.max(5, Math.round(qty * 21));
      }
      return Math.max(1, Math.round(qty * (5 / 7)));
    }
  }

  // 2. Calendar dates: e.g. "by Jan 15", "ending Feb 5", "November 15"
  const dateRegex =
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})\b/i;
  const dateMatch = dateRegex.exec(text);
  if (dateMatch) {
    const month = MONTH_INDEX[dateMatch[1].toLowerCase()];
    const day = Number.parseInt(dateMatch[2], 10);
    if (month !== undefined && day >= 1 && day <= 31) {
      const refYear = referenceDate.getFullYear();
      let candidate = new Date(refYear, month, day);
      // If the date is already > 7 days in the past relative to referenceDate, advance 1 year
      if (candidate.getTime() < referenceDate.getTime() - 7 * 86_400_000) {
        candidate = new Date(refYear + 1, month, day);
      }
      const calDiff = Math.max(
        3,
        Math.round((candidate.getTime() - referenceDate.getTime()) / 86_400_000)
      );
      return Math.max(3, Math.min(180, Math.round(calDiff * (5 / 7))));
    }
  }

  // 3. Urgent phrases
  if (/\b(today|tomorrow|this week|next friday|asap|urgent|immediately)\b/i.test(text)) {
    return 5;
  }
  if (/\bnext week\b/i.test(text)) {
    return 8;
  }
  if (/\bnext month\b/i.test(text)) {
    return 20;
  }

  return null;
}

export function extractTargetTimeline(
  brief: VerifiedBrief,
  overrideWorkingDays?: number | null,
  referenceDate: Date = new Date(brief.analyzedAt || Date.now())
): TimelineTargetAssessment {
  const safeRefDate = Number.isNaN(referenceDate.getTime())
    ? new Date()
    : referenceDate;

  if (
    typeof overrideWorkingDays === "number" &&
    Number.isFinite(overrideWorkingDays) &&
    overrideWorkingDays > 0
  ) {
    const gross = Math.round(overrideWorkingDays);
    const bufferDays = Math.max(1, Math.round(gross * 0.2));
    return {
      sourceLabel: "Custom simulation baseline",
      timelineDetected: true,
      grossWorkingDays: gross,
      bufferDays,
      netBuildDays: Math.max(1, gross - bufferDays),
      isOverridden: true,
    };
  }

  // Priority 1: Confirmed non-superseded timeline requirements
  const requirements = brief.requirements ?? [];
  const missingSlots = brief.missingSlots ?? [];
  const detectedSlots = brief.detectedSlots ?? ({} as VerifiedBrief["detectedSlots"]);

  const confirmedTimeline = requirements.find(
    (r) =>
      r.slot === "timeline" &&
      r.status === "confirmed" &&
      !r.supersededByConflictId
  );
  if (confirmedTimeline) {
    const days = parseWorkingDaysFromText(
      `${confirmedTimeline.statement ?? ""} ${confirmedTimeline.exactQuote ?? ""}`,
      safeRefDate
    );
    if (days !== null) {
      const bufferDays = Math.max(1, Math.round(days * 0.2));
      return {
        sourceLabel: confirmedTimeline.exactQuote || confirmedTimeline.statement || "Confirmed timeline",
        timelineDetected: true,
        grossWorkingDays: days,
        bufferDays,
        netBuildDays: Math.max(1, days - bufferDays),
        isOverridden: false,
      };
    }
  }

  // Priority 2: Resolved timeline missingSlot
  const resolvedTimelineSlot = missingSlots.find(
    (m) => m.slot === "timeline" && m.isResolved && m.userAnswer
  );
  if (resolvedTimelineSlot?.userAnswer) {
    const days = parseWorkingDaysFromText(
      resolvedTimelineSlot.userAnswer,
      safeRefDate
    );
    if (days !== null) {
      const bufferDays = Math.max(1, Math.round(days * 0.2));
      return {
        sourceLabel: resolvedTimelineSlot.userAnswer,
        timelineDetected: true,
        grossWorkingDays: days,
        bufferDays,
        netBuildDays: Math.max(1, days - bufferDays),
        isOverridden: false,
      };
    }
  }

  // Priority 3: Active timeline requirement (e.g., shortest conflicting deadline to stress-test) or detectedSlots
  const anyTimelineReqs = requirements.filter(
    (r) => r.slot === "timeline" && !r.supersededByConflictId
  );
  const candidateDays: Array<{ label: string; days: number }> = [];
  for (const req of anyTimelineReqs) {
    const d = parseWorkingDaysFromText(
      `${req.statement ?? ""} ${req.exactQuote ?? ""}`,
      safeRefDate
    );
    if (d !== null) {
      candidateDays.push({
        label: req.exactQuote || req.statement || "Target timeline",
        days: d,
      });
    }
  }
  if (candidateDays.length > 0) {
    candidateDays.sort((a, b) => a.days - b.days);
    const chosen = candidateDays[0];
    const bufferDays = Math.max(1, Math.round(chosen.days * 0.2));
    return {
      sourceLabel: chosen.label,
      timelineDetected: true,
      grossWorkingDays: chosen.days,
      bufferDays,
      netBuildDays: Math.max(1, chosen.days - bufferDays),
      isOverridden: false,
    };
  }

  const slotQuote = detectedSlots?.timeline?.exactQuote ?? "";
  const slotDays = parseWorkingDaysFromText(slotQuote, safeRefDate);
  if (slotDays !== null) {
    const bufferDays = Math.max(1, Math.round(slotDays * 0.2));
    return {
      sourceLabel: slotQuote,
      timelineDetected: true,
      grossWorkingDays: slotDays,
      bufferDays,
      netBuildDays: Math.max(1, slotDays - bufferDays),
      isOverridden: false,
    };
  }

  // Fallback: Default 15 working days (3-week baseline) when no deadline is present yet
  const fallbackGross = 15;
  const fallbackBuffer = 3;
  return {
    sourceLabel: "No deadline in brief — default 3-week sprint baseline",
    timelineDetected: false,
    grossWorkingDays: fallbackGross,
    bufferDays: fallbackBuffer,
    netBuildDays: fallbackGross - fallbackBuffer,
    isOverridden: false,
  };
}

/**
 * Computes a pure, deterministic Phase 1 vs. Phase 2 scope & timeline
 * feasibility simulation for a verified brief.
 */
export function simulateBriefFeasibility(
  brief: VerifiedBrief,
  overrides?: SimulatorOverrides,
  referenceDate?: Date
): FeasibilitySimulationResult {
  const projectType: ProjectType = brief.projectType ?? "General Software";
  const effectiveOverrides = overrides ?? brief.simulatorOverrides;
  const safeDeliverables = brief.deliverables ?? [];
  const safeRequirements = brief.requirements ?? [];

  // Build simulated list from deliverables checklist; fall back to deliverable-slot requirements if empty
  const sourceItems =
    safeDeliverables.length > 0
      ? safeDeliverables.map((d) => ({
          id: d.id,
          item: d.item ?? "",
          exactQuote: d.exactQuote ?? "",
          isVerified: Boolean(d.isQuoteVerified),
          defaultPhase: (d.checked ? "phase1" : "phase2") as DeliveryPhase,
        }))
      : safeRequirements
          .filter(
            (r) =>
              (r.slot === "deliverables" || r.slot === "other") &&
              !r.supersededByConflictId
          )
          .map((r) => ({
            id: r.id,
            item: r.statement ?? "",
            exactQuote: r.exactQuote ?? "",
            isVerified: r.status === "confirmed",
            defaultPhase: (r.status === "confirmed"
              ? "phase1"
              : "phase2") as DeliveryPhase,
          }));

  const items: SimulatedDeliverableEstimate[] = sourceItems.map((entry) => {
    const { size: defaultSize, tags } = inferDeliverableComplexity(
      `${entry.item} ${entry.exactQuote}`,
      projectType
    );
    const size = effectiveOverrides?.sizeByItemId?.[entry.id] ?? defaultSize;
    const phase =
      effectiveOverrides?.phaseByItemId?.[entry.id] ?? entry.defaultPhase;
    const effort = computeEffortBand(size, projectType);

    return {
      id: entry.id,
      item: entry.item,
      exactQuote: entry.exactQuote,
      isVerified: entry.isVerified,
      defaultSize,
      size,
      phase,
      minDays: effort.minDays,
      maxDays: effort.maxDays,
      likelyDays: effort.likelyDays,
      storyPoints: effort.storyPoints,
      heuristicTags: tags,
    };
  });

  const phase1Items = items.filter((i) => i.phase === "phase1");
  const phase2Items = items.filter((i) => i.phase === "phase2");

  const sum = (arr: SimulatedDeliverableEstimate[], key: "minDays" | "maxDays" | "likelyDays" | "storyPoints") =>
    arr.reduce((acc, item) => acc + item[key], 0);

  const phase1MinDays = roundHalf(sum(phase1Items, "minDays"));
  const phase1MaxDays = roundHalf(sum(phase1Items, "maxDays"));
  const phase1LikelyDays = roundHalf(sum(phase1Items, "likelyDays"));
  const phase1StoryPoints = sum(phase1Items, "storyPoints");

  const phase2MinDays = roundHalf(sum(phase2Items, "minDays"));
  const phase2MaxDays = roundHalf(sum(phase2Items, "maxDays"));
  const phase2LikelyDays = roundHalf(sum(phase2Items, "likelyDays"));
  const phase2StoryPoints = sum(phase2Items, "storyPoints");

  const timeline = extractTargetTimeline(
    brief,
    effectiveOverrides?.targetWorkingDays,
    referenceDate
  );

  const daysDelta = Math.round((timeline.netBuildDays - phase1LikelyDays) * 10) / 10;
  const utilizationPercent =
    timeline.netBuildDays > 0
      ? Math.round((phase1LikelyDays / timeline.netBuildDays) * 100)
      : phase1LikelyDays > 0
        ? 999
        : 0;

  let status: FeasibilityStatus;
  if (phase1LikelyDays === 0) {
    status = "On Track";
  } else if (
    phase1LikelyDays <= timeline.netBuildDays * 0.92 &&
    phase1MaxDays <= timeline.grossWorkingDays
  ) {
    status = "On Track";
  } else if (phase1LikelyDays <= timeline.grossWorkingDays) {
    status = "Tight / At Risk";
  } else {
    status = "Overcommitted";
  }

  return {
    projectType,
    items,
    timeline,
    phase1Count: phase1Items.length,
    phase1MinDays,
    phase1MaxDays,
    phase1LikelyDays,
    phase1StoryPoints,
    phase2Count: phase2Items.length,
    phase2MinDays,
    phase2MaxDays,
    phase2LikelyDays,
    phase2StoryPoints,
    status,
    daysDelta,
    utilizationPercent,
  };
}

/**
 * Compiles a polite, data-backed client email proposing what ships on the
 * target launch date in Phase 1 (MVP) vs. what moves cleanly to Phase 2.
 */
export function formatTradeOffProposalEmail(
  brief: VerifiedBrief,
  simulation: FeasibilitySimulationResult
): string {
  const phase1Items = simulation.items.filter((i) => i.phase === "phase1");
  const phase2Items = simulation.items.filter((i) => i.phase === "phase2");

  const approverName =
    brief.requirements.find(
      (r) => r.slot === "approvalOwner" && !r.supersededByConflictId
    )?.statement ?? "";
  const greetingName = approverName
    ? approverName.split(/\s+/)[0].replace(/[^a-zA-Z]/g, "")
    : "";
  const greeting = greetingName ? `Hi ${greetingName},` : "Hi team,";

  const deltaNote =
    simulation.daysDelta >= 0
      ? `leaving ~${simulation.daysDelta} build day(s) of contingency inside your target window.`
      : `which would exceed your net build capacity by ~${Math.abs(
          simulation.daysDelta
        )} working day(s) unless additional items move to Phase 2.`;

  const lines: string[] = [];
  lines.push(
    `Subject: Phase 1 (MVP) vs. Phase 2 Scope & Timeline Plan — ${brief.projectTitle}`
  );
  lines.push("");
  lines.push(greeting);
  lines.push("");
  lines.push(
    `To protect your target launch window (${formatWorkingWindowLabel(
      simulation.timeline.grossWorkingDays
    )}: ${simulation.timeline.netBuildDays} net build days + ${
      simulation.timeline.bufferDays
    } days QA & deployment buffer), we ran an effort check across your ${
      simulation.projectType
    } deliverables.`
  );
  lines.push("");
  lines.push(
    `With the Phase 1 selection below (${simulation.phase1MinDays}–${simulation.phase1MaxDays} dev-days · ${simulation.phase1StoryPoints} story points · ${simulation.status}), delivery fits at ${simulation.utilizationPercent}% capacity, ${deltaNote}`
  );
  lines.push("");
  lines.push(
    `Phase 1 (MVP) — Ships on Target Date (${phase1Items.length} ${
      phase1Items.length === 1 ? "item" : "items"
    }, ${simulation.phase1MinDays}–${simulation.phase1MaxDays} dev-days):`
  );
  if (phase1Items.length === 0) {
    lines.push("- (No deliverables currently assigned to Phase 1)");
  } else {
    for (const item of phase1Items) {
      lines.push(
        `- ${item.item} [${item.size} · ${item.minDays}–${item.maxDays} days / ${item.storyPoints} pts]`
      );
    }
  }
  lines.push("");

  if (phase2Items.length > 0) {
    lines.push(
      `Phase 2 (Fast-Follow) — Deferred Post-Launch (${phase2Items.length} ${
        phase2Items.length === 1 ? "item" : "items"
      }, ${simulation.phase2MinDays}–${simulation.phase2MaxDays} dev-days):`
    );
    for (const item of phase2Items) {
      lines.push(
        `- ${item.item} [${item.size} · ${item.minDays}–${item.maxDays} days / ${item.storyPoints} pts]`
      );
    }
    lines.push("");
  } else {
    lines.push(
      "Phase 2 (Fast-Follow): No deferred items — full extracted scope is targeted for Phase 1."
    );
    lines.push("");
  }

  lines.push(
    "Please reply to confirm if this Phase 1 vs. Phase 2 split works for your team so we can lock the sprint plan and kick off."
  );
  lines.push("");
  lines.push("Best regards,");

  return lines.join("\n");
}

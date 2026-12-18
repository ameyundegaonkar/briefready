import {
  CORE_SLOT_LABELS,
  CORE_SLOTS,
  PROJECT_TYPES,
  REQUIREMENT_SLOTS,
  type ComplexitySize,
  type ConflictClaim,
  type CoreSlot,
  type CrossDocumentConflict,
  type DeliverableItem,
  type DeliveryPhase,
  type DiscoverySource,
  type DiscoverySourceType,
  type MissingSlotItem,
  type ModelAttemptError,
  type ProjectType,
  type QuoteSpan,
  type RequirementSlot,
  type SignOffSyncState,
  type SimulatorOverrides,
  type VerifiedAssumption,
  type VerifiedBrief,
  type VerifiedRequirement,
  type VerifiedSlotDetection,
} from "../types/brief";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeQuoteSpan(value: unknown): QuoteSpan | null {
  if (
    isRecord(value) &&
    typeof value.start === "number" &&
    typeof value.end === "number" &&
    Number.isFinite(value.start) &&
    Number.isFinite(value.end) &&
    value.start >= 0 &&
    value.end >= value.start
  ) {
    return { start: value.start, end: value.end };
  }
  return null;
}

function sanitizeSourceType(value: unknown): DiscoverySourceType {
  if (
    value === "email" ||
    value === "transcript" ||
    value === "spec" ||
    value === "note"
  ) {
    return value;
  }
  return "note";
}

export function sanitizeDiscoverySources(raw: unknown): DiscoverySource[] {
  if (!Array.isArray(raw)) return [];
  const list: DiscoverySource[] = [];
  raw.forEach((item, idx) => {
    if (!isRecord(item)) return;
    if (typeof item.text !== "string") return;
    const sourceId =
      typeof item.sourceId === "string" && item.sourceId.trim()
        ? item.sourceId.trim()
        : `src-${idx + 1}`;
    const label =
      typeof item.label === "string" && item.label.trim()
        ? item.label.trim()
        : `Source ${idx + 1}`;
    list.push({
      sourceId,
      label,
      sourceType: sanitizeSourceType(item.sourceType),
      orderIndex:
        typeof item.orderIndex === "number" && Number.isFinite(item.orderIndex)
          ? item.orderIndex
          : idx,
      createdAt:
        typeof item.createdAt === "string"
          ? item.createdAt
          : new Date().toISOString(),
      text: item.text,
    });
  });
  return list.sort((a, b) => a.orderIndex - b.orderIndex);
}

export function sanitizeSimulatorOverrides(
  raw: unknown
): SimulatorOverrides | undefined {
  if (!isRecord(raw)) return undefined;
  const phaseByItemId: Record<string, DeliveryPhase> = {};
  if (isRecord(raw.phaseByItemId)) {
    for (const [k, v] of Object.entries(raw.phaseByItemId)) {
      if (v === "phase1" || v === "phase2") {
        phaseByItemId[k] = v;
      }
    }
  }
  const sizeByItemId: Record<string, ComplexitySize> = {};
  if (isRecord(raw.sizeByItemId)) {
    for (const [k, v] of Object.entries(raw.sizeByItemId)) {
      if (v === "S" || v === "M" || v === "L") {
        sizeByItemId[k] = v;
      }
    }
  }
  const targetWorkingDays =
    typeof raw.targetWorkingDays === "number" &&
    Number.isFinite(raw.targetWorkingDays) &&
    raw.targetWorkingDays > 0
      ? raw.targetWorkingDays
      : null;

  return { phaseByItemId, sizeByItemId, targetWorkingDays };
}

function sanitizeConflictClaim(
  raw: unknown,
  fallbackId: string
): ConflictClaim | null {
  if (!isRecord(raw)) return null;
  const quote = typeof raw.quote === "string" ? raw.quote : "";
  if (!quote.trim()) return null;
  const sourceId =
    typeof raw.sourceId === "string" && raw.sourceId.trim()
      ? raw.sourceId.trim()
      : fallbackId;
  const sourceName =
    typeof raw.sourceName === "string" && raw.sourceName.trim()
      ? raw.sourceName.trim()
      : sourceId;
  const offsets =
    isRecord(raw.offsets) &&
    typeof raw.offsets.startChar === "number" &&
    typeof raw.offsets.endChar === "number" &&
    Number.isFinite(raw.offsets.startChar) &&
    Number.isFinite(raw.offsets.endChar)
      ? { startChar: raw.offsets.startChar, endChar: raw.offsets.endChar }
      : null;

  return {
    sourceId,
    sourceName,
    sourceType: sanitizeSourceType(raw.sourceType),
    quote,
    offsets,
    summary: typeof raw.summary === "string" ? raw.summary : undefined,
  };
}

function sanitizeConflicts(raw: unknown): CrossDocumentConflict[] {
  if (!Array.isArray(raw)) return [];
  const result: CrossDocumentConflict[] = [];
  raw.forEach((entry, idx) => {
    if (!isRecord(entry)) return;
    const claimA = sanitizeConflictClaim(entry.claimA, "src-a");
    const claimB = sanitizeConflictClaim(entry.claimB, "src-b");
    if (!claimA || !claimB) return;

    const severity =
      entry.severity === "high" ||
      entry.severity === "medium" ||
      entry.severity === "low"
        ? entry.severity
        : "medium";
    const resolutionStatus =
      entry.resolutionStatus === "accepted_a" ||
      entry.resolutionStatus === "accepted_b" ||
      entry.resolutionStatus === "unresolved"
        ? entry.resolutionStatus
        : "unresolved";
    const slot =
      typeof entry.slot === "string" &&
      (REQUIREMENT_SLOTS as readonly string[]).includes(entry.slot)
        ? (entry.slot as RequirementSlot)
        : undefined;

    result.push({
      id:
        typeof entry.id === "string" && entry.id.trim()
          ? entry.id
          : `conflict-${idx + 1}`,
      topic:
        typeof entry.topic === "string" && entry.topic.trim()
          ? entry.topic
          : "Scope Conflict",
      slot,
      severity,
      claimA,
      claimB,
      recommendedResolution:
        typeof entry.recommendedResolution === "string"
          ? entry.recommendedResolution
          : "",
      supersededSourceId:
        typeof entry.supersededSourceId === "string"
          ? entry.supersededSourceId
          : null,
      resolutionStatus,
    });
  });
  return result;
}

function sanitizeModelErrors(raw: unknown): ModelAttemptError[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const list: ModelAttemptError[] = [];
  for (const item of raw) {
    if (!isRecord(item) || typeof item.model !== "string") continue;
    list.push({
      model: item.model,
      attempt:
        typeof item.attempt === "number" && Number.isFinite(item.attempt)
          ? item.attempt
          : undefined,
      status:
        typeof item.status === "number" && Number.isFinite(item.status)
          ? item.status
          : null,
      error: typeof item.error === "string" ? item.error : "Unknown error",
    });
  }
  return list.length > 0 ? list : undefined;
}

/**
 * Validates and normalizes any persisted or cached `VerifiedBrief`, supplying
 * safe defaults for all Round 2 / Round 3 optional fields so stale localStorage
 * or sessionStorage data never crashes React rendering.
 */
export function sanitizeVerifiedBrief(value: unknown): VerifiedBrief | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.projectTitle !== "string" ||
    typeof value.rawText !== "string" ||
    !Array.isArray(value.requirements) ||
    !Array.isArray(value.deliverables) ||
    !Array.isArray(value.missingSlots) ||
    !isRecord(value.detectedSlots)
  ) {
    return null;
  }

  const requirements: VerifiedRequirement[] = [];
  for (const req of value.requirements) {
    if (!isRecord(req)) return null;
    if (
      typeof req.id !== "string" ||
      typeof req.slot !== "string" ||
      !(REQUIREMENT_SLOTS as readonly string[]).includes(req.slot) ||
      typeof req.statement !== "string" ||
      (req.status !== "confirmed" && req.status !== "unclear") ||
      typeof req.exactQuote !== "string"
    ) {
      return null;
    }
    const quoteSpan = sanitizeQuoteSpan(req.quoteSpan);
    requirements.push({
      id: req.id,
      slot: req.slot as RequirementSlot,
      statement: req.statement,
      status: req.status,
      exactQuote: req.exactQuote,
      quoteSpan,
      quoteVerified:
        typeof req.quoteVerified === "boolean"
          ? req.quoteVerified
          : quoteSpan !== null,
      verificationBadge:
        typeof req.verificationBadge === "string" ? req.verificationBadge : "",
      clarifyingQuestion:
        typeof req.clarifyingQuestion === "string"
          ? req.clarifyingQuestion
          : "",
      userResolution:
        typeof req.userResolution === "string" ? req.userResolution : undefined,
      sourceOrigin: req.sourceOrigin === "reply" ? "reply" : "initial",
      sourceId: typeof req.sourceId === "string" ? req.sourceId : undefined,
      sourceName: typeof req.sourceName === "string" ? req.sourceName : undefined,
      sourceType: req.sourceType ? sanitizeSourceType(req.sourceType) : undefined,
      startChar:
        typeof req.startChar === "number"
          ? req.startChar
          : (quoteSpan?.start ?? null),
      endChar:
        typeof req.endChar === "number"
          ? req.endChar
          : (quoteSpan?.end ?? null),
      supersededByConflictId:
        typeof req.supersededByConflictId === "string"
          ? req.supersededByConflictId
          : undefined,
    });
  }

  const deliverables: DeliverableItem[] = [];
  for (const deliv of value.deliverables) {
    if (!isRecord(deliv)) return null;
    if (
      typeof deliv.id !== "string" ||
      typeof deliv.item !== "string" ||
      typeof deliv.exactQuote !== "string" ||
      typeof deliv.checked !== "boolean"
    ) {
      return null;
    }
    const quoteSpan = sanitizeQuoteSpan(deliv.quoteSpan);
    deliverables.push({
      id: deliv.id,
      item: deliv.item,
      exactQuote: deliv.exactQuote,
      quoteSpan,
      isQuoteVerified:
        typeof deliv.isQuoteVerified === "boolean"
          ? deliv.isQuoteVerified
          : quoteSpan !== null,
      verificationBadge:
        typeof deliv.verificationBadge === "string"
          ? deliv.verificationBadge
          : "Needs confirmation",
      checked: deliv.checked,
      sourceOrigin: deliv.sourceOrigin === "reply" ? "reply" : "initial",
      sourceId: typeof deliv.sourceId === "string" ? deliv.sourceId : undefined,
      sourceName:
        typeof deliv.sourceName === "string" ? deliv.sourceName : undefined,
      sourceType: deliv.sourceType
        ? sanitizeSourceType(deliv.sourceType)
        : undefined,
      startChar:
        typeof deliv.startChar === "number"
          ? deliv.startChar
          : (quoteSpan?.start ?? null),
      endChar:
        typeof deliv.endChar === "number"
          ? deliv.endChar
          : (quoteSpan?.end ?? null),
    });
  }

  const missingSlots: MissingSlotItem[] = [];
  for (const slotItem of value.missingSlots) {
    if (!isRecord(slotItem)) return null;
    if (
      typeof slotItem.slot !== "string" ||
      !(CORE_SLOTS as readonly string[]).includes(slotItem.slot) ||
      typeof slotItem.isResolved !== "boolean"
    ) {
      return null;
    }
    const slotKey = slotItem.slot as CoreSlot;
    missingSlots.push({
      slot: slotKey,
      label:
        typeof slotItem.label === "string"
          ? slotItem.label
          : CORE_SLOT_LABELS[slotKey],
      status: "To be confirmed",
      isResolved: slotItem.isResolved,
      question: typeof slotItem.question === "string" ? slotItem.question : "",
      userAnswer:
        typeof slotItem.userAnswer === "string"
          ? slotItem.userAnswer
          : undefined,
      replyQuote:
        typeof slotItem.replyQuote === "string"
          ? slotItem.replyQuote
          : undefined,
      replySpan: sanitizeQuoteSpan(slotItem.replySpan),
      sourceId:
        typeof slotItem.sourceId === "string" ? slotItem.sourceId : undefined,
      sourceName:
        typeof slotItem.sourceName === "string"
          ? slotItem.sourceName
          : undefined,
      sourceType: slotItem.sourceType
        ? sanitizeSourceType(slotItem.sourceType)
        : undefined,
      startChar:
        typeof slotItem.startChar === "number" ? slotItem.startChar : null,
      endChar: typeof slotItem.endChar === "number" ? slotItem.endChar : null,
    });
  }

  const detectedSlots = {} as Record<CoreSlot, VerifiedSlotDetection>;
  for (const slot of CORE_SLOTS) {
    const det = value.detectedSlots[slot];
    if (!isRecord(det)) {
      detectedSlots[slot] = { exactQuote: "", quoteSpan: null, verified: false };
      continue;
    }
    const quoteSpan = sanitizeQuoteSpan(det.quoteSpan);
    detectedSlots[slot] = {
      exactQuote: typeof det.exactQuote === "string" ? det.exactQuote : "",
      quoteSpan,
      verified: Boolean(det.verified),
      sourceId: typeof det.sourceId === "string" ? det.sourceId : undefined,
      sourceName:
        typeof det.sourceName === "string" ? det.sourceName : undefined,
      sourceType: det.sourceType ? sanitizeSourceType(det.sourceType) : undefined,
      startChar: typeof det.startChar === "number" ? det.startChar : null,
      endChar: typeof det.endChar === "number" ? det.endChar : null,
    };
  }

  const assumptions: VerifiedAssumption[] | undefined = Array.isArray(
    value.assumptions
  )
    ? value.assumptions
        .filter(isRecord)
        .filter(
          (a) =>
            typeof a.id === "string" &&
            typeof a.statement === "string" &&
            typeof a.exactQuote === "string"
        )
        .map((a) => {
          const span = sanitizeQuoteSpan(a.quoteSpan);
          return {
            id: a.id as string,
            statement: a.statement as string,
            exactQuote: a.exactQuote as string,
            quoteSpan: span,
            isQuoteVerified:
              typeof a.isQuoteVerified === "boolean"
                ? a.isQuoteVerified
                : span !== null,
            verificationBadge:
              typeof a.verificationBadge === "string"
                ? a.verificationBadge
                : "Needs confirmation",
            sourceOrigin: a.sourceOrigin === "reply" ? "reply" : "initial",
            sourceId: typeof a.sourceId === "string" ? a.sourceId : undefined,
            sourceName:
              typeof a.sourceName === "string" ? a.sourceName : undefined,
            sourceType: a.sourceType
              ? sanitizeSourceType(a.sourceType)
              : undefined,
            startChar:
              typeof a.startChar === "number"
                ? a.startChar
                : (span?.start ?? null),
            endChar:
              typeof a.endChar === "number" ? a.endChar : (span?.end ?? null),
          };
        })
    : undefined;

  const projectType: ProjectType =
    typeof value.projectType === "string" &&
    (PROJECT_TYPES as readonly string[]).includes(value.projectType)
      ? (value.projectType as ProjectType)
      : "General Software";

  const sanitizedSources = sanitizeDiscoverySources(value.sources);

  return {
    briefId: typeof value.briefId === "string" ? value.briefId : undefined,
    projectTitle: value.projectTitle || "Untitled Project Brief",
    projectType,
    projectTypeOverridden: Boolean(value.projectTypeOverridden),
    rawText: value.rawText,
    sources: sanitizedSources.length > 0 ? sanitizedSources : undefined,
    requirements,
    deliverables,
    assumptions:
      assumptions && assumptions.length > 0 ? assumptions : undefined,
    conflicts: sanitizeConflicts(value.conflicts),
    missingSlots,
    detectedSlots,
    domainChecks: Array.isArray(value.domainChecks)
      ? (value.domainChecks as VerifiedBrief["domainChecks"])
      : [],
    customQuestions: Array.isArray(value.customQuestions)
      ? (value.customQuestions as VerifiedBrief["customQuestions"])
      : [],
    questionConfig:
      isRecord(value.questionConfig) &&
      Array.isArray(value.questionConfig.disabledKeys) &&
      Array.isArray(value.questionConfig.order)
        ? {
            disabledKeys: value.questionConfig.disabledKeys.filter(
              (k): k is string => typeof k === "string"
            ),
            order: value.questionConfig.order.filter(
              (k): k is string => typeof k === "string"
            ),
          }
        : undefined,
    simulatorOverrides: sanitizeSimulatorOverrides(value.simulatorOverrides),
    modelUsed: typeof value.modelUsed === "string" ? value.modelUsed : undefined,
    modelErrors: sanitizeModelErrors(value.modelErrors),
    isOfflineDemoFallback: Boolean(value.isOfflineDemoFallback),
    analyzedAt:
      typeof value.analyzedAt === "string"
        ? value.analyzedAt
        : new Date().toISOString(),
  };
}

export function sanitizeSignOffSyncState(
  raw: unknown
): SignOffSyncState | null {
  if (!isRecord(raw) || typeof raw.briefId !== "string") return null;
  return {
    briefId: raw.briefId,
    approved: Boolean(raw.approved),
    approvedBy: typeof raw.approvedBy === "string" ? raw.approvedBy : "",
    approvedRole:
      typeof raw.approvedRole === "string" ? raw.approvedRole : undefined,
    approvedAt:
      typeof raw.approvedAt === "string"
        ? raw.approvedAt
        : new Date().toISOString(),
    checkedDeliverableIds: Array.isArray(raw.checkedDeliverableIds)
      ? raw.checkedDeliverableIds.filter(
          (id): id is string => typeof id === "string"
        )
      : [],
    clientNotes: typeof raw.clientNotes === "string" ? raw.clientNotes : "",
    lockedBaseline: isRecord(raw.lockedBaseline)
      ? {
          projectTitle:
            typeof raw.lockedBaseline.projectTitle === "string"
              ? raw.lockedBaseline.projectTitle
              : "Project Brief",
          projectType:
            typeof raw.lockedBaseline.projectType === "string" &&
            (PROJECT_TYPES as readonly string[]).includes(
              raw.lockedBaseline.projectType
            )
              ? (raw.lockedBaseline.projectType as ProjectType)
              : "General Software",
          deliverables: Array.isArray(raw.lockedBaseline.deliverables)
            ? raw.lockedBaseline.deliverables.filter(
                (d): d is string => typeof d === "string"
              )
            : [],
          readinessPercent:
            typeof raw.lockedBaseline.readinessPercent === "number"
              ? raw.lockedBaseline.readinessPercent
              : 0,
          lockedAt:
            typeof raw.lockedBaseline.lockedAt === "string"
              ? raw.lockedBaseline.lockedAt
              : new Date().toISOString(),
        }
      : undefined,
    updatedAt:
      typeof raw.updatedAt === "string"
        ? raw.updatedAt
        : new Date().toISOString(),
  };
}

import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from "lz-string";
import {
  CORE_SLOT_LABELS,
  CORE_SLOTS,
  PROJECT_TYPES,
  type ProjectType,
  type RequirementSlot,
  type SignOffPayload,
  type VerifiedBrief,
} from "../types/brief";
import { getSelectedQuestions } from "./questions";

const SIGNOFF_HASH_PREFIX = "#signoff=";

export function generateUniqueBriefId(projectTitle: string): string {
  const slug =
    projectTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 28) || "brief";

  let suffix = "";
  if (typeof globalThis.crypto?.randomUUID === "function") {
    suffix = globalThis.crypto.randomUUID().slice(0, 8);
  } else if (typeof globalThis.crypto?.getRandomValues === "function") {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    suffix = buf[0].toString(16).padStart(8, "0").slice(0, 8);
  } else {
    suffix = Math.random().toString(36).slice(2, 10).padEnd(8, "0");
  }

  return `${slug}-${suffix}`;
}

export function computeBriefId(projectTitle: string, rawText: string): string {
  const input = `${projectTitle.trim().toLowerCase()}::${rawText.trim()}`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(36);
  const slug = projectTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  return `${slug || "brief"}-${hex}`;
}

export function getBriefId(brief: VerifiedBrief): string {
  return brief.briefId && brief.briefId.trim()
    ? brief.briefId.trim()
    : computeBriefId(brief.projectTitle, brief.rawText);
}

export function computeBriefApprovalFingerprint(brief: VerifiedBrief): string {
  return JSON.stringify({
    title: brief.projectTitle,
    type: brief.projectType ?? "General Software",
    deliverables: (brief.deliverables ?? []).map((d) => ({
      id: d.id,
      item: d.item,
      checked: d.checked,
    })),
    conflicts: (brief.conflicts ?? []).map((c) => ({
      id: c.id,
      status: c.resolutionStatus ?? "unresolved",
    })),
    requirements: (brief.requirements ?? []).map((r) => ({
      id: r.id,
      status: r.status,
      statement: r.statement,
      sup: r.supersededByConflictId ?? null,
    })),
    missingSlots: (brief.missingSlots ?? []).map((m) => ({
      slot: m.slot,
      resolved: m.isResolved,
      answer: m.userAnswer ?? "",
    })),
    targetWorkingDays: brief.simulatorOverrides?.targetWorkingDays ?? null,
    phaseByItemId: brief.simulatorOverrides?.phaseByItemId ?? {},
    sizeByItemId: brief.simulatorOverrides?.sizeByItemId ?? {},
  });
}

function getSlotLabel(slot: RequirementSlot): string {
  return slot === "other" ? "Additional Scope" : CORE_SLOT_LABELS[slot];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function buildSignOffPayload(brief: VerifiedBrief): SignOffPayload {
  const unresolvedMissing = brief.missingSlots.filter((m) => !m.isResolved);
  const resolvedMissing = brief.missingSlots.filter(
    (m) => m.isResolved && m.userAnswer?.trim()
  );
  const verifiedPillarsCount = Math.max(
    0,
    CORE_SLOTS.length - unresolvedMissing.length
  );
  const readinessPercent = Math.round(
    (verifiedPillarsCount / CORE_SLOTS.length) * 100
  );

  const confirmedItems = [
    ...brief.requirements
      .filter((r) => r.status === "confirmed")
      .map((r) => ({
        slotLabel: getSlotLabel(r.slot),
        statement: r.statement,
        exactQuote: r.exactQuote,
        quoteSpan: r.quoteSpan,
      })),
    ...resolvedMissing.map((m) => ({
      slotLabel: m.label,
      statement: m.userAnswer?.trim() ?? "",
      exactQuote: m.replyQuote ?? "",
      quoteSpan: m.replySpan ?? null,
    })),
  ];

  const deliverables = brief.deliverables.map((d) => ({
    item: d.item,
    checked: d.checked,
    verificationBadge: d.verificationBadge,
  }));

  const unresolvedDecisions = [
    ...unresolvedMissing.map((m) => ({
      label: m.label,
      reason: m.status,
    })),
    ...brief.requirements
      .filter((r) => r.status === "unclear")
      .map((r) => ({
        label: getSlotLabel(r.slot),
        reason: r.verificationBadge,
      })),
  ];

  const curatedQuestions = getSelectedQuestions(brief).map((q) => ({
    label: q.label,
    question: q.question,
  }));

  const projectType: ProjectType =
    brief.projectType &&
    (PROJECT_TYPES as readonly string[]).includes(brief.projectType)
      ? brief.projectType
      : "General Software";

  return {
    v: 1,
    briefId: getBriefId(brief),
    projectTitle: brief.projectTitle,
    projectType,
    readinessPercent,
    verifiedPillarsCount,
    totalPillars: CORE_SLOTS.length,
    confirmedItems,
    deliverables,
    unresolvedDecisions,
    curatedQuestions,
    generatedAt: new Date().toISOString(),
  };
}

export function encodeSignOffHash(brief: VerifiedBrief): string {
  const payload = buildSignOffPayload(brief);
  const compressed = compressToEncodedURIComponent(JSON.stringify(payload));
  return `${SIGNOFF_HASH_PREFIX}${compressed}`;
}

export function buildSignOffUrl(brief: VerifiedBrief): string {
  const hash = encodeSignOffHash(brief);
  return `${window.location.origin}${window.location.pathname}${hash}`;
}

export function hasSignOffHash(hash: string): boolean {
  return hash.startsWith(SIGNOFF_HASH_PREFIX);
}

export function decodeSignOffHash(hash: string): SignOffPayload | null {
  if (!hasSignOffHash(hash)) return null;
  const encoded = hash.slice(SIGNOFF_HASH_PREFIX.length).trim();
  if (!encoded) return null;

  try {
    const json = decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const parsed: unknown = JSON.parse(json);
    if (!isRecord(parsed)) return null;

    if (
      parsed.v !== 1 ||
      typeof parsed.projectTitle !== "string" ||
      typeof parsed.readinessPercent !== "number" ||
      typeof parsed.verifiedPillarsCount !== "number" ||
      typeof parsed.totalPillars !== "number" ||
      !Array.isArray(parsed.confirmedItems) ||
      !Array.isArray(parsed.deliverables) ||
      !Array.isArray(parsed.unresolvedDecisions) ||
      !Array.isArray(parsed.curatedQuestions)
    ) {
      return null;
    }

    const projectType: ProjectType =
      typeof parsed.projectType === "string" &&
      (PROJECT_TYPES as readonly string[]).includes(parsed.projectType)
        ? (parsed.projectType as ProjectType)
        : "General Software";

    return {
      v: 1,
      briefId:
        typeof parsed.briefId === "string" && parsed.briefId.trim()
          ? parsed.briefId.trim()
          : computeBriefId(parsed.projectTitle, JSON.stringify(parsed.deliverables)),
      projectTitle: parsed.projectTitle,
      projectType,
      readinessPercent: parsed.readinessPercent,
      verifiedPillarsCount: parsed.verifiedPillarsCount,
      totalPillars: parsed.totalPillars,
      confirmedItems: parsed.confirmedItems.filter(isRecord).map((item) => ({
        slotLabel: typeof item.slotLabel === "string" ? item.slotLabel : "Scope",
        statement: typeof item.statement === "string" ? item.statement : "",
        exactQuote: typeof item.exactQuote === "string" ? item.exactQuote : "",
        quoteSpan:
          isRecord(item.quoteSpan) &&
          typeof item.quoteSpan.start === "number" &&
          typeof item.quoteSpan.end === "number"
            ? { start: item.quoteSpan.start, end: item.quoteSpan.end }
            : null,
      })),
      deliverables: parsed.deliverables.filter(isRecord).map((d) => ({
        item: typeof d.item === "string" ? d.item : "",
        checked: Boolean(d.checked),
        verificationBadge:
          typeof d.verificationBadge === "string" ? d.verificationBadge : "",
      })),
      unresolvedDecisions: parsed.unresolvedDecisions
        .filter(isRecord)
        .map((u) => ({
          label: typeof u.label === "string" ? u.label : "",
          reason: typeof u.reason === "string" ? u.reason : "",
        })),
      curatedQuestions: parsed.curatedQuestions.filter(isRecord).map((q) => ({
        label: typeof q.label === "string" ? q.label : "Question",
        question: typeof q.question === "string" ? q.question : "",
      })),
      generatedAt:
        typeof parsed.generatedAt === "string"
          ? parsed.generatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

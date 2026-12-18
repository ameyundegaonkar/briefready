import {
  CORE_SLOT_LABELS,
  type CoreSlot,
  type DiscoverySourceType,
  type RequirementSlot,
  type VerifiedBrief,
} from "../types/brief";

export interface ManagedQuestion {
  key: string;
  label: string;
  question: string;
  enabled: boolean;
  unclearIds: string[];
  missingSlots: CoreSlot[];
  domainCheckId?: string;
  customId?: string;
  sourceId?: string;
  sourceName?: string;
  sourceType?: DiscoverySourceType;
  startChar?: number | null;
  endChar?: number | null;
}

function getSlotLabel(slot: RequirementSlot): string {
  return slot === "other" ? "Additional Scope" : CORE_SLOT_LABELS[slot];
}

/**
 * Aggregates open clarifying questions across unclear items, unresolved core
 * pillars, unresolved domain checks, and custom questions, applying persisted
 * toggle and ordering state from `brief.questionConfig`.
 */
export function buildQuestionsList(brief: VerifiedBrief): ManagedQuestion[] {
  const rawList: ManagedQuestion[] = [];
  const byNormalizedText = new Map<string, ManagedQuestion>();
  const disabledSet = new Set(brief.questionConfig?.disabledKeys ?? []);

  const addQuestion = (
    rawQuestion: string,
    label: string,
    source:
      | {
          kind: "unclear";
          id: string;
          sourceId?: string;
          sourceName?: string;
          sourceType?: DiscoverySourceType;
          startChar?: number | null;
          endChar?: number | null;
        }
      | {
          kind: "missing";
          slot: CoreSlot;
          sourceId?: string;
          sourceName?: string;
          sourceType?: DiscoverySourceType;
          startChar?: number | null;
          endChar?: number | null;
        }
      | {
          kind: "domain";
          id: string;
          sourceId?: string;
          sourceName?: string;
          sourceType?: DiscoverySourceType;
          startChar?: number | null;
          endChar?: number | null;
        }
      | { kind: "custom"; id: string }
  ) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed) return;
    const norm = trimmed.toLowerCase();

    const existing = byNormalizedText.get(norm);
    if (existing && source.kind !== "custom") {
      if (source.kind === "unclear") {
        existing.unclearIds.push(source.id);
      } else if (source.kind === "missing") {
        existing.missingSlots.push(source.slot);
      } else if (source.kind === "domain" && !existing.domainCheckId) {
        existing.domainCheckId = source.id;
      }
      return;
    }

    const key =
      source.kind === "unclear"
        ? `unclear-${source.id}`
        : source.kind === "missing"
          ? `missing-${source.slot}`
          : source.kind === "domain"
            ? `domain-${source.id}`
            : `custom-${source.id}`;

    const entry: ManagedQuestion = {
      key,
      label,
      question: trimmed,
      enabled: !disabledSet.has(key),
      unclearIds: source.kind === "unclear" ? [source.id] : [],
      missingSlots: source.kind === "missing" ? [source.slot] : [],
      domainCheckId: source.kind === "domain" ? source.id : undefined,
      customId: source.kind === "custom" ? source.id : undefined,
      sourceId: source.kind !== "custom" ? source.sourceId : undefined,
      sourceName: source.kind !== "custom" ? source.sourceName : undefined,
      sourceType: source.kind !== "custom" ? source.sourceType : undefined,
      startChar: source.kind !== "custom" ? source.startChar : undefined,
      endChar: source.kind !== "custom" ? source.endChar : undefined,
    };

    if (source.kind !== "custom") {
      byNormalizedText.set(norm, entry);
    }
    rawList.push(entry);
  };

  for (const req of brief.requirements) {
    if (req.status === "unclear" && !req.supersededByConflictId) {
      addQuestion(req.clarifyingQuestion, getSlotLabel(req.slot), {
        kind: "unclear",
        id: req.id,
        sourceId: req.sourceId,
        sourceName: req.sourceName,
        sourceType: req.sourceType,
        startChar: req.startChar ?? req.quoteSpan?.start ?? null,
        endChar: req.endChar ?? req.quoteSpan?.end ?? null,
      });
    }
  }

  for (const missing of brief.missingSlots) {
    if (!missing.isResolved) {
      addQuestion(missing.question, missing.label, {
        kind: "missing",
        slot: missing.slot,
        sourceId: missing.sourceId,
        sourceName: missing.sourceName,
        sourceType: missing.sourceType,
        startChar: missing.startChar ?? null,
        endChar: missing.endChar ?? null,
      });
    }
  }

  for (const dc of brief.domainChecks ?? []) {
    if (!dc.isCovered && !dc.isResolved) {
      addQuestion(dc.question, dc.label, {
        kind: "domain",
        id: dc.id,
        sourceId: dc.sourceId,
        sourceName: dc.sourceName,
        sourceType: dc.sourceType,
        startChar: dc.startChar ?? dc.quoteSpan?.start ?? null,
        endChar: dc.endChar ?? dc.quoteSpan?.end ?? null,
      });
    }
  }

  for (const custom of brief.customQuestions ?? []) {
    addQuestion(custom.question, "Custom Question", {
      kind: "custom",
      id: custom.id,
    });
  }

  const order = brief.questionConfig?.order ?? [];
  if (order.length === 0) {
    return rawList;
  }

  const orderIndex = new Map(order.map((key, idx) => [key, idx]));
  return [...rawList].sort((a, b) => {
    const idxA = orderIndex.get(a.key);
    const idxB = orderIndex.get(b.key);
    if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
    if (idxA !== undefined) return -1;
    if (idxB !== undefined) return 1;
    return 0;
  });
}

export function getSelectedQuestions(brief: VerifiedBrief): ManagedQuestion[] {
  return buildQuestionsList(brief).filter((q) => q.enabled);
}

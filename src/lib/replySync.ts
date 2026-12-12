import {
  CORE_SLOT_LABELS,
  type BriefDelta,
  type CoreSlot,
  type DeliverableItem,
  type DeltaAnsweredItem,
  type DeltaUnansweredItem,
  type DeltaUpdatedItem,
  type DomainCheckItem,
  type RawExtractionResponse,
  type RequirementSlot,
  type VerifiedBrief,
  type VerifiedRequirement,
} from "../types/brief";
import { evaluateDomainChecks } from "./projectProfiles";
import { verifyBrief } from "./verifier";

const SINGLE_VALUE_SLOTS = new Set<CoreSlot>([
  "goal",
  "targetUsers",
  "timeline",
  "budget",
  "approvalOwner",
]);

function getSlotLabel(slot: RequirementSlot): string {
  return slot === "other" ? "Additional Scope" : CORE_SLOT_LABELS[slot];
}

function normalizeForComparison(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

export interface ReplySyncResult {
  v2Brief: VerifiedBrief;
  delta: BriefDelta;
}

/**
 * Runs deterministic verification on a client follow-up reply and computes an
 * immutable `v1 -> v2` brief update & structured delta.
 */
export function syncClientReply(
  v1Brief: VerifiedBrief,
  replyText: string,
  replyRawResponse: RawExtractionResponse
): ReplySyncResult {
  const normalizedReply = replyText.replace(/\r\n?/g, "\n");
  const replyVerified = verifyBrief(normalizedReply, replyRawResponse, {
    sourceOrigin: "reply",
  });

  // Clone v1 structures immutably
  let v2Requirements: VerifiedRequirement[] = v1Brief.requirements.map(
    (req) => ({
      ...req,
      sourceOrigin: req.sourceOrigin ?? "initial",
    })
  );
  const v2MissingSlots = v1Brief.missingSlots.map((slot) => ({ ...slot }));
  const v2Deliverables: DeliverableItem[] = v1Brief.deliverables.map((d) => ({
    ...d,
    sourceOrigin: d.sourceOrigin ?? "initial",
  }));
  const v2DetectedSlots = { ...v1Brief.detectedSlots };

  const newlyAnswered: DeltaAnsweredItem[] = [];
  const updatedScope: DeltaUpdatedItem[] = [];
  const answeredSlotsSeen = new Set<string>();

  for (const replyReq of replyVerified.requirements) {
    const slotLabel = getSlotLabel(replyReq.slot);

    if (replyReq.status === "confirmed") {
      // 1. Check if this resolves an open "To be confirmed" pillar
      const missingIdx = v2MissingSlots.findIndex(
        (m) => m.slot === replyReq.slot && !m.isResolved
      );

      if (missingIdx !== -1) {
        v2MissingSlots[missingIdx] = {
          ...v2MissingSlots[missingIdx],
          isResolved: true,
          userAnswer: replyReq.statement,
          replyQuote: replyReq.exactQuote,
          replySpan: replyReq.quoteSpan,
        };

        if (replyReq.slot !== "other") {
          v2DetectedSlots[replyReq.slot] = {
            exactQuote: replyReq.exactQuote,
            quoteSpan: replyReq.quoteSpan,
            verified: replyReq.quoteVerified,
          };
        }

        newlyAnswered.push({
          id: `ans-${replyReq.id}`,
          slot: replyReq.slot,
          label: slotLabel,
          previousStatus: "To be confirmed",
          newStatement: replyReq.statement,
          replyQuote: replyReq.exactQuote,
          replySpan: replyReq.quoteSpan,
        });
        answeredSlotsSeen.add(replyReq.slot);
      }

      // 2. Check if v1 had unclear requirements in this slot
      const v1UnclearInSlot = v2Requirements.filter(
        (r) =>
          r.slot === replyReq.slot &&
          r.status === "unclear" &&
          r.sourceOrigin !== "reply"
      );

      if (v1UnclearInSlot.length > 0) {
        v2Requirements = v2Requirements.filter(
          (r) =>
            !(
              r.slot === replyReq.slot &&
              r.status === "unclear" &&
              r.sourceOrigin !== "reply"
            )
        );

        if (!answeredSlotsSeen.has(replyReq.slot)) {
          newlyAnswered.push({
            id: `ans-unclear-${replyReq.id}`,
            slot: replyReq.slot,
            label: slotLabel,
            previousStatus: v1UnclearInSlot[0].statement,
            newStatement: replyReq.statement,
            replyQuote: replyReq.exactQuote,
            replySpan: replyReq.quoteSpan,
          });
          answeredSlotsSeen.add(replyReq.slot);
        }
      }

      // 3. Check if v1 had a confirmed value in a single-value slot that changed
      const existingConfirmed = v2Requirements.find(
        (r) =>
          r.slot === replyReq.slot &&
          r.status === "confirmed" &&
          r.sourceOrigin !== "reply"
      );

      if (
        existingConfirmed &&
        replyReq.slot !== "other" &&
        SINGLE_VALUE_SLOTS.has(replyReq.slot)
      ) {
        if (
          normalizeForComparison(existingConfirmed.statement) !==
          normalizeForComparison(replyReq.statement)
        ) {
          updatedScope.push({
            id: `upd-${replyReq.id}`,
            slot: replyReq.slot,
            label: slotLabel,
            v1Value: existingConfirmed.statement,
            v2Value: replyReq.statement,
            replyQuote: replyReq.exactQuote,
            replySpan: replyReq.quoteSpan,
          });

          v2Requirements = v2Requirements.filter(
            (r) => r.id !== existingConfirmed.id
          );
          v2Requirements.push(replyReq);
        }
      } else {
        const duplicateConfirmed = v2Requirements.some(
          (r) =>
            r.slot === replyReq.slot &&
            normalizeForComparison(r.statement) ===
              normalizeForComparison(replyReq.statement)
        );
        if (!duplicateConfirmed) {
          v2Requirements.push(replyReq);
        }
      }
    } else {
      // Reply introduced an unclear/ambiguous claim; keep it flagged for review
      const duplicateUnclear = v2Requirements.some(
        (r) =>
          r.slot === replyReq.slot &&
          normalizeForComparison(r.statement) ===
            normalizeForComparison(replyReq.statement)
      );
      if (!duplicateUnclear) {
        v2Requirements.push(replyReq);
      }
    }
  }

  // Merge new deliverables from reply
  for (const replyDeliv of replyVerified.deliverables) {
    const alreadyExists = v2Deliverables.some(
      (d) =>
        normalizeForComparison(d.item) ===
        normalizeForComparison(replyDeliv.item)
    );
    if (!alreadyExists) {
      v2Deliverables.push(replyDeliv);
      if (replyDeliv.isQuoteVerified) {
        updatedScope.push({
          id: `upd-deliv-${replyDeliv.id}`,
          slot: "deliverables",
          label: "Core Deliverables",
          v1Value: "Not in v1 checklist",
          v2Value: replyDeliv.item,
          replyQuote: replyDeliv.exactQuote,
          replySpan: replyDeliv.quoteSpan,
        });
      }
    }
  }

  // Merge domain checks: check if reply resolves previously uncovered checks
  const projectType = v1Brief.projectType ?? replyVerified.projectType ?? "General Software";
  const replyDomainChecks = evaluateDomainChecks(
    normalizedReply,
    projectType,
    replyVerified.requirements
  );
  const replyDomainById = new Map(replyDomainChecks.map((c) => [c.id, c]));

  const baseDomainChecks =
    v1Brief.domainChecks ??
    evaluateDomainChecks(v1Brief.rawText, projectType, v1Brief.requirements);

  const v2DomainChecks: DomainCheckItem[] = baseDomainChecks.map((check) => {
    if (check.isCovered || check.isResolved) {
      return check;
    }
    const replyMatch = replyDomainById.get(check.id);
    if (replyMatch && replyMatch.isCovered) {
      newlyAnswered.push({
        id: `ans-domain-${check.id}`,
        slot: "constraints",
        label: check.label,
        previousStatus: "Domain check open",
        newStatement: replyMatch.evidenceQuote || check.label,
        replyQuote: replyMatch.evidenceQuote,
        replySpan: replyMatch.quoteSpan,
      });
      return {
        ...check,
        isCovered: true,
        isResolved: true,
        evidenceQuote: replyMatch.evidenceQuote,
        quoteSpan: replyMatch.quoteSpan,
        userAnswer: replyMatch.evidenceQuote,
      };
    }
    return check;
  });

  // Compute remaining unanswered questions
  const seenQuestions = new Set<string>();
  const stillUnanswered: DeltaUnansweredItem[] = [];
  const pushUnanswered = (key: string, label: string, question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    const norm = trimmed.toLowerCase();
    if (seenQuestions.has(norm)) return;
    seenQuestions.add(norm);
    stillUnanswered.push({ key, label, question: trimmed });
  };

  for (const req of v2Requirements) {
    if (req.status === "unclear") {
      pushUnanswered(`unclear-${req.id}`, getSlotLabel(req.slot), req.clarifyingQuestion);
    }
  }
  for (const m of v2MissingSlots) {
    if (!m.isResolved) {
      pushUnanswered(`missing-${m.slot}`, m.label, m.question);
    }
  }
  for (const dc of v2DomainChecks) {
    if (!dc.isCovered && !dc.isResolved) {
      pushUnanswered(`domain-${dc.id}`, dc.label, dc.question);
    }
  }

  const v2Brief: VerifiedBrief = {
    ...v1Brief,
    projectType,
    requirements: v2Requirements,
    deliverables: v2Deliverables,
    missingSlots: v2MissingSlots,
    detectedSlots: v2DetectedSlots,
    domainChecks: v2DomainChecks,
    analyzedAt: new Date().toISOString(),
  };

  return {
    v2Brief,
    delta: {
      replyText: normalizedReply,
      syncedAt: new Date().toISOString(),
      newlyAnswered,
      updatedScope,
      stillUnanswered,
    },
  };
}

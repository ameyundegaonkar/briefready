import {
  CORE_SLOT_LABELS,
  CORE_SLOTS,
  type RequirementSlot,
  type VerifiedBrief,
} from "../types/brief";

function formatSlotLabel(slot: RequirementSlot): string {
  if (slot === "other") {
    return "Additional Scope";
  }
  return CORE_SLOT_LABELS[slot];
}

/**
 * Formats a verified brief into a clean, client-ready Markdown/plain-text
 * confirmation summary with readiness score, verified quotes, deliverables,
 * unresolved decisions, and numbered client questions.
 */
export function formatClientSummary(brief: VerifiedBrief): string {
  const unresolvedMissingSlots = brief.missingSlots.filter(
    (item) => !item.isResolved
  );
  const resolvedMissingSlots = brief.missingSlots.filter(
    (item) => item.isResolved && item.userAnswer?.trim()
  );
  const verifiedPillarsCount = Math.max(
    0,
    CORE_SLOTS.length - unresolvedMissingSlots.length
  );

  const confirmedRequirements = brief.requirements.filter(
    (req) => req.status === "confirmed"
  );
  const unclearRequirements = brief.requirements.filter(
    (req) => req.status === "unclear"
  );

  const lines: string[] = [];

  // Header: Project Title & Readiness Score
  lines.push(`# ${brief.projectTitle}`);
  lines.push(
    `**Readiness Score:** ${verifiedPillarsCount}/${CORE_SLOTS.length} Core Pillars Verified`
  );
  lines.push("");

  // Confirmed Scope
  lines.push("## Confirmed Scope");
  if (confirmedRequirements.length === 0 && resolvedMissingSlots.length === 0) {
    lines.push("- No confirmed scope items verified yet.");
  } else {
    for (const req of confirmedRequirements) {
      lines.push(`- **[${formatSlotLabel(req.slot)}]** ${req.statement}`);
      if (req.exactQuote.trim().length > 0) {
        lines.push(`  > "${req.exactQuote.trim()}"`);
      }
    }
    for (const resolved of resolvedMissingSlots) {
      lines.push(
        `- **[${resolved.label}]** ${resolved.userAnswer?.trim()} _(Confirmed during review)_`
      );
    }
  }
  lines.push("");

  // Deliverables Checklist
  lines.push("## Deliverables Checklist");
  if (brief.deliverables.length === 0) {
    lines.push("- No explicit deliverables extracted.");
  } else {
    for (const deliverable of brief.deliverables) {
      const box = deliverable.checked ? "[x]" : "[ ]";
      lines.push(
        `- ${box} ${deliverable.item} — _${deliverable.verificationBadge}_`
      );
    }
  }
  lines.push("");

  // Unresolved Decisions (To be confirmed)
  lines.push("## Unresolved Decisions (To be confirmed)");
  if (unclearRequirements.length === 0 && unresolvedMissingSlots.length === 0) {
    lines.push("- None — all core pillars and extracted items are confirmed.");
  } else {
    for (const missing of unresolvedMissingSlots) {
      lines.push(`- **${missing.label}** — _${missing.status}_`);
    }
    for (const unclear of unclearRequirements) {
      lines.push(
        `- **[${formatSlotLabel(unclear.slot)}]** ${unclear.statement} — _${unclear.verificationBadge}_`
      );
    }
  }
  lines.push("");

  // Questions for the Client (deduplicated, numbered)
  lines.push("## Questions for the Client");
  const seenQuestions = new Set<string>();
  const orderedQuestions: string[] = [];

  const pushQuestion = (rawQuestion: string, contextLabel: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seenQuestions.has(key)) return;
    seenQuestions.add(key);
    orderedQuestions.push(`[${contextLabel}] ${trimmed}`);
  };

  for (const unclear of unclearRequirements) {
    pushQuestion(unclear.clarifyingQuestion, formatSlotLabel(unclear.slot));
  }

  for (const missing of unresolvedMissingSlots) {
    pushQuestion(missing.question, missing.label);
  }

  for (const custom of brief.customQuestions ?? []) {
    pushQuestion(custom.question, "Additional Question");
  }

  if (orderedQuestions.length === 0) {
    lines.push("1. No open questions — ready to proceed upon final sign-off.");
  } else {
    orderedQuestions.forEach((question, index) => {
      lines.push(`${index + 1}. ${question}`);
    });
  }

  return lines.join("\n");
}

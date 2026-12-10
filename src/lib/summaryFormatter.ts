import {
  CORE_SLOT_LABELS,
  CORE_SLOTS,
  type RequirementSlot,
  type VerifiedBrief,
} from "../types/brief";

export interface BriefReadinessMetrics {
  verifiedPillarsCount: number;
  totalPillars: number;
  readinessPercent: number;
  rawWordCount: number;
  verifiedQuotesCount: number;
}

/**
 * Computes readiness percentage and raw-to-verified compression metrics for
 * display in the review banner and export modal.
 */
export function getBriefReadinessMetrics(
  brief: VerifiedBrief
): BriefReadinessMetrics {
  const unresolvedMissingCount = brief.missingSlots.filter(
    (item) => !item.isResolved
  ).length;
  const verifiedPillarsCount = Math.max(
    0,
    CORE_SLOTS.length - unresolvedMissingCount
  );
  const readinessPercent = Math.round(
    (verifiedPillarsCount / CORE_SLOTS.length) * 100
  );
  const rawWordCount = brief.rawText.trim()
    ? brief.rawText.trim().split(/\s+/).length
    : 0;
  const verifiedQuotesCount =
    brief.requirements.filter((req) => req.quoteSpan !== null).length +
    brief.deliverables.filter((deliv) => deliv.quoteSpan !== null).length;

  return {
    verifiedPillarsCount,
    totalPillars: CORE_SLOTS.length,
    readinessPercent,
    rawWordCount,
    verifiedQuotesCount,
  };
}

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

/**
 * Compiles a polite, ready-to-send client follow-up message grouping all open
 * clarifying questions and unresolved core pillar questions for WhatsApp,
 * Slack, or email.
 */
export function formatClientFollowUpMessage(brief: VerifiedBrief): string {
  const unresolvedMissingSlots = brief.missingSlots.filter(
    (item) => !item.isResolved
  );
  const unclearRequirements = brief.requirements.filter(
    (req) => req.status === "unclear"
  );

  const seenQuestions = new Set<string>();
  const questions: string[] = [];

  const pushQuestion = (rawQuestion: string, contextLabel: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seenQuestions.has(key)) return;
    seenQuestions.add(key);
    questions.push(`${questions.length + 1}. [${contextLabel}] ${trimmed}`);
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

  if (questions.length === 0) {
    return [
      `Hi there,`,
      ``,
      `Thanks for sharing the details for "${brief.projectTitle}". All 7 core project pillars are now verified with no open ambiguities.`,
      ``,
      `Please reply with a quick "Confirmed" so we can lock this scope and move into kickoff!`,
    ].join("\n");
  }

  return [
    `Hi there,`,
    ``,
    `Thanks for sending over the notes for "${brief.projectTitle}". Before we lock the scope and timeline, could you clarify ${
      questions.length === 1 ? "this quick point" : `these ${questions.length} quick points`
    }?`,
    ``,
    ...questions,
    ``,
    `Once we confirm these details, we'll share the finalized brief and kickoff plan. Thanks!`,
  ].join("\n");
}

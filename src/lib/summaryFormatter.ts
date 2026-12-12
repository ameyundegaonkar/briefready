import {
  CORE_SLOT_LABELS,
  CORE_SLOTS,
  type FollowUpTone,
  type RequirementSlot,
  type VerifiedBrief,
} from "../types/brief";
import { getSelectedQuestions } from "./questions";

export interface BriefReadinessMetrics {
  verifiedPillarsCount: number;
  totalPillars: number;
  readinessPercent: number;
  rawWordCount: number;
  verifiedQuotesCount: number;
  confirmedItemsCount: number;
  verifiedDeliverablesCount: number;
}

/**
 * Computes readiness percentage and raw-to-verified compression metrics for
 * display in the header, review banner, and export modal.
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
  const confirmedItemsCount = brief.requirements.filter(
    (req) => req.status === "confirmed"
  ).length;
  const verifiedDeliverablesCount = brief.deliverables.filter(
    (deliv) => deliv.checked && deliv.isQuoteVerified
  ).length;
  const verifiedQuotesCount =
    brief.requirements.filter((req) => req.quoteSpan !== null).length +
    brief.deliverables.filter((deliv) => deliv.quoteSpan !== null).length;

  return {
    verifiedPillarsCount,
    totalPillars: CORE_SLOTS.length,
    readinessPercent,
    rawWordCount,
    verifiedQuotesCount,
    confirmedItemsCount,
    verifiedDeliverablesCount,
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
 * unresolved decisions, and curated client questions.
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
  const selectedQuestions = getSelectedQuestions(brief);

  const lines: string[] = [];

  // Header: Project Title, Type & Readiness Score
  lines.push(`# ${brief.projectTitle}`);
  if (brief.projectType) {
    lines.push(`**Project Type:** ${brief.projectType}`);
  }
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

  // Curated Questions for the Client
  lines.push("## Questions for the Client");
  if (selectedQuestions.length === 0) {
    lines.push("1. No open questions — ready to proceed upon final sign-off.");
  } else {
    selectedQuestions.forEach((q, index) => {
      lines.push(`${index + 1}. [${q.label}] ${q.question}`);
    });
  }

  return lines.join("\n");
}

/**
 * Compiles a ready-to-send client follow-up message using only the user's
 * selected & ordered questions in either a concise WhatsApp check-in or a
 * structured Formal Email format.
 */
export function formatClientFollowUpMessage(
  brief: VerifiedBrief,
  tone: FollowUpTone = "whatsapp"
): string {
  const selectedQuestions = getSelectedQuestions(brief);
  const confirmedRequirements = brief.requirements.filter(
    (req) => req.status === "confirmed"
  );
  const resolvedMissing = brief.missingSlots.filter(
    (m) => m.isResolved && m.userAnswer?.trim()
  );

  if (tone === "formal_email") {
    const subject = `Subject: Scope Confirmation & Clarifying Questions — ${brief.projectTitle}`;
    const confirmedBullets = [
      ...confirmedRequirements.map(
        (req) => `- ${formatSlotLabel(req.slot)}: ${req.statement}`
      ),
      ...resolvedMissing.map((m) => `- ${m.label}: ${m.userAnswer?.trim()}`),
    ];

    if (selectedQuestions.length === 0) {
      return [
        subject,
        ``,
        `Hi there,`,
        ``,
        `Thank you for sharing the project details for ${brief.projectTitle}. We have verified all core scope pillars and are aligned on the following confirmed items:`,
        ``,
        ...(confirmedBullets.length > 0
          ? confirmedBullets
          : [`- All core scope details reviewed and confirmed.`]),
        ``,
        `Please reply to this email with your formal sign-off so we can lock the delivery schedule and begin kickoff.`,
        ``,
        `Best regards,`,
        `Project Delivery Team`,
      ].join("\n");
    }

    return [
      subject,
      ``,
      `Hi there,`,
      ``,
      `Thank you for sharing the details for ${brief.projectTitle}. Here is a quick summary of the confirmed scope we have captured so far:`,
      ``,
      ...(confirmedBullets.length > 0
        ? confirmedBullets.slice(0, 6)
        : [`- Initial project goals and deliverables noted.`]),
      ``,
      `Before we finalize the scope and timeline, could you please confirm the following ${
        selectedQuestions.length === 1 ? "point" : `${selectedQuestions.length} points`
      }?`,
      ``,
      ...selectedQuestions.map(
        (q, idx) => `${idx + 1}. [${q.label}] ${q.question}`
      ),
      ``,
      `Once you reply with these details, we will update the scope brief and share the final sign-off summary.`,
      ``,
      `Best regards,`,
      `Project Delivery Team`,
    ].join("\n");
  }

  // Default: Short WhatsApp Check-In
  if (selectedQuestions.length === 0) {
    return [
      `Hey! Quick update on *${brief.projectTitle}* — all 7 core details are verified and clear.`,
      ``,
      `Reply *"Confirmed"* whenever you're ready for us to kick off!`,
    ].join("\n");
  }

  return [
    `Hey! Thanks for sending the details for *${brief.projectTitle}*. Before we lock the scope, quick check on ${
      selectedQuestions.length === 1
        ? "1 detail"
        : `these ${selectedQuestions.length} details`
    }:`,
    ``,
    ...selectedQuestions.map((q) => `• *${q.label}:* ${q.question}`),
    ``,
    `Once you confirm these, we'll lock the plan and get moving!`,
  ].join("\n");
}

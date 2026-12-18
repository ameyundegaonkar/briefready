import type { VerifiedBrief } from "../types/brief";

export type RiskSeverity = "high" | "medium" | "low";

export interface ScopeRiskItem {
  id: string;
  severity: RiskSeverity;
  title: string;
  mitigation: string;
}

const EXTERNAL_DEPENDENCY_PATTERN =
  /\b(stripe|razorpay|shopify|wordpress|godaddy|namecheap|oauth|sso|google sso|slack|webhook|hubspot|salesforce|zapier|airtable|apple developer|google play|play console|hipaa|gdpr|pci|kyc|api key|third[- ]party|payment gateway|whatsapp api|crm|erp)\b/i;

/**
 * Checks a verified brief for missing essential details, conflicting numbers,
 * third-party dependencies, and vague wording.
 */
export function analyzeScopeRisks(brief: VerifiedBrief): ScopeRiskItem[] {
  const risks: ScopeRiskItem[] = [];

  // 1. Missing Essential Info: Unconfirmed Budget or Deadline
  const budgetOpen =
    brief.missingSlots.some((m) => m.slot === "budget" && !m.isResolved) ||
    brief.requirements.some(
      (r) =>
        r.slot === "budget" &&
        r.status === "unclear" &&
        !r.supersededByConflictId
    );
  const timelineOpen =
    brief.missingSlots.some((m) => m.slot === "timeline" && !m.isResolved) ||
    brief.requirements.some(
      (r) =>
        r.slot === "timeline" &&
        r.status === "unclear" &&
        !r.supersededByConflictId
    );

  if (budgetOpen || timelineOpen) {
    const missingParts: string[] = [];
    if (budgetOpen) missingParts.push("Budget");
    if (timelineOpen) missingParts.push("Deadline");
    risks.push({
      id: "risk-budget-timeline",
      severity: "high",
      title: `Missing Essential Info: ${missingParts.join(" & ")}`,
      mitigation:
        "Agree on a clear budget and launch date in writing before starting work.",
    });
  }

  // 2. Missing Essential Info: Conflicting Numbers / Dates / Cross-Document Contradictions
  const unresolvedCrossConflicts = (brief.conflicts ?? []).filter(
    (c) => (c.resolutionStatus ?? "unresolved") === "unresolved"
  );
  const conflictReqs = brief.requirements.filter(
    (r) =>
      !r.supersededByConflictId &&
      r.verificationBadge.startsWith("Conflict detected")
  );
  if (unresolvedCrossConflicts.length > 0) {
    const topics = unresolvedCrossConflicts.map((c) => c.topic).join(", ");
    risks.push({
      id: "risk-conflicts",
      severity: "high",
      title: `Missing Essential Info: ${unresolvedCrossConflicts.length} Cross-Document ${
        unresolvedCrossConflicts.length === 1 ? "Conflict" : "Conflicts"
      }`,
      mitigation: `Resolve contradictory details across sources (${topics}) using Accept Source A / B above.`,
    });
  } else if (conflictReqs.length > 0) {
    const slots = Array.from(new Set(conflictReqs.map((r) => r.slot))).join(
      ", "
    );
    risks.push({
      id: "risk-conflicts",
      severity: "high",
      title: "Missing Essential Info: Conflicting Details Found",
      mitigation: `Ask the client to confirm one final answer for ${slots} so nothing is misunderstood.`,
    });
  }

  // 3. Needs Client Decision: Vague Wording
  const vagueCount =
    brief.requirements.filter(
      (r) =>
        !r.supersededByConflictId &&
        r.verificationBadge.startsWith("Downgraded: Vague term")
    ).length +
    brief.deliverables.filter((d) =>
      d.verificationBadge.startsWith("Downgraded: Vague term")
    ).length;

  if (vagueCount > 0) {
    risks.push({
      id: "risk-vague",
      severity: "medium",
      title: `Needs Client Decision: ${vagueCount} ${
        vagueCount === 1 ? "Detail Needs" : "Details Need"
      } Clearer Wording`,
      mitigation:
        'Replace subjective words (like "modern" or "fast") or "etc." with specific examples or numbers.',
    });
  }

  // 4. Needs Client Decision: External Tool / Account Access
  const dependencyText = [
    brief.rawText,
    ...brief.requirements.map((r) => `${r.statement} ${r.exactQuote}`),
    ...brief.deliverables.map((d) => `${d.item} ${d.exactQuote}`),
  ].join("\n");
  const depMatch = EXTERNAL_DEPENDENCY_PATTERN.exec(dependencyText);
  if (depMatch) {
    risks.push({
      id: "risk-external-dep",
      severity: "medium",
      title: "Needs Client Decision: Third-Party Tool or Account Access",
      mitigation: `Confirm who owns the ${depMatch[0]} account and can share logins or test access.`,
    });
  }

  // 5. Needs Client Decision: Final Approver Missing
  const ownerOpen = brief.missingSlots.some(
    (m) => m.slot === "approvalOwner" && !m.isResolved
  );
  if (ownerOpen && risks.length < 4) {
    risks.push({
      id: "risk-approval-owner",
      severity: "medium",
      title: "Needs Client Decision: No Final Approver Named",
      mitigation:
        "Confirm which single person gives final approval so feedback does not get stuck.",
    });
  }

  if (risks.length === 0) {
    risks.push({
      id: "risk-clear",
      severity: "low",
      title: "Ready for Client Approval: All Key Details Clear",
      mitigation:
        "All key project details, quotes, and constraints are confirmed with no open conflicts.",
    });
  }

  return risks.slice(0, 4);
}

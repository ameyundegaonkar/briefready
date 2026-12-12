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
 * Pure deterministic risk & red-flag analyzer inspecting a verified brief
 * for missing critical pillars, intra-slot conflicts, external dependencies,
 * and downgraded vague requirements.
 */
export function analyzeScopeRisks(brief: VerifiedBrief): ScopeRiskItem[] {
  const risks: ScopeRiskItem[] = [];

  // 1. High Risk: Unconfirmed Budget or Deadline
  const budgetOpen =
    brief.missingSlots.some((m) => m.slot === "budget" && !m.isResolved) ||
    brief.requirements.some(
      (r) => r.slot === "budget" && r.status === "unclear"
    );
  const timelineOpen =
    brief.missingSlots.some((m) => m.slot === "timeline" && !m.isResolved) ||
    brief.requirements.some(
      (r) => r.slot === "timeline" && r.status === "unclear"
    );

  if (budgetOpen || timelineOpen) {
    const missingParts: string[] = [];
    if (budgetOpen) missingParts.push("Budget");
    if (timelineOpen) missingParts.push("Deadline");
    risks.push({
      id: "risk-budget-timeline",
      severity: "high",
      title: `Scope Blocker: Unconfirmed ${missingParts.join(" & ")}`,
      mitigation:
        "Lock numeric budget cap and target launch date before committing engineering capacity.",
    });
  }

  // 2. Scope Blocker: Conflicting Numbers / Signals Detected
  const conflictReqs = brief.requirements.filter((r) =>
    r.verificationBadge.startsWith("Conflict detected")
  );
  if (conflictReqs.length > 0) {
    const slots = Array.from(new Set(conflictReqs.map((r) => r.slot))).join(
      ", "
    );
    risks.push({
      id: "risk-conflicts",
      severity: "high",
      title: "Scope Blocker: Conflicting Numbers Detected",
      mitigation: `Resolve contradictory signals in ${slots} with a single written client confirmation.`,
    });
  }

  // 3. Needs Alignment: Vague Requirements / Deliverables Downgraded
  const vagueCount =
    brief.requirements.filter((r) =>
      r.verificationBadge.startsWith("Downgraded: Vague term")
    ).length +
    brief.deliverables.filter((d) =>
      d.verificationBadge.startsWith("Downgraded: Vague term")
    ).length;

  if (vagueCount > 0) {
    risks.push({
      id: "risk-vague",
      severity: "medium",
      title: `Needs Alignment: ${vagueCount} Vague ${
        vagueCount === 1 ? "Requirement" : "Requirements"
      } Downgraded`,
      mitigation:
        "Replace subjective adjectives or unbounded phrases ('etc.', 'like ...') with measurable acceptance criteria.",
    });
  }

  // 4. Needs Alignment: External Integration / Compliance Dependency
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
      title: "Needs Alignment: External Integration / Compliance Dependency",
      mitigation: `Confirm client credentials, sandbox access, and account ownership for ${depMatch[0]} before kickoff.`,
    });
  }

  // 5. Needs Alignment: Final Approval Owner Unconfirmed (if under 4 pills)
  const ownerOpen = brief.missingSlots.some(
    (m) => m.slot === "approvalOwner" && !m.isResolved
  );
  if (ownerOpen && risks.length < 4) {
    risks.push({
      id: "risk-approval-owner",
      severity: "medium",
      title: "Needs Alignment: Final Approval Owner Unconfirmed",
      mitigation:
        "Name a single stakeholder responsible for final deliverable sign-off to prevent review bottlenecks.",
    });
  }

  if (risks.length === 0) {
    risks.push({
      id: "risk-clear",
      severity: "low",
      title: "Ready for Sign-Off: Scope Grounded",
      mitigation:
        "All core pillars, quotes, and constraints are verified with no open conflicts.",
    });
  }

  return risks.slice(0, 4);
}

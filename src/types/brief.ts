export type CoreSlot =
  | "goal"
  | "deliverables"
  | "targetUsers"
  | "timeline"
  | "budget"
  | "constraints"
  | "approvalOwner";

export type RequirementSlot = CoreSlot | "other";

export const CORE_SLOTS: readonly CoreSlot[] = [
  "goal",
  "deliverables",
  "targetUsers",
  "timeline",
  "budget",
  "constraints",
  "approvalOwner",
] as const;

export const REQUIREMENT_SLOTS: readonly RequirementSlot[] = [
  ...CORE_SLOTS,
  "other",
] as const;

export const CORE_SLOT_LABELS: Record<CoreSlot, string> = {
  goal: "Project Goal",
  deliverables: "Core Deliverables",
  targetUsers: "Target Users / Audience",
  timeline: "Timeline / Deadline",
  budget: "Budget / Pricing",
  constraints: "Technical / Brand Constraints",
  approvalOwner: "Final Approval Owner",
};

export type QuoteSpan = {
  start: number;
  end: number;
};

export type ProposedStatus = "confirmed" | "unclear";

export interface RawCandidateExtraction {
  id: string;
  slot: RequirementSlot;
  statement: string;
  proposedStatus: ProposedStatus;
  exactQuote: string;
  clarifyingQuestion: string;
}

export interface RawDeliverableExtraction {
  id: string;
  item: string;
  exactQuote: string;
}

export interface RawExtractionResponse {
  projectTitle: string;
  candidates: RawCandidateExtraction[];
  deliverablesChecklist: RawDeliverableExtraction[];
  detectedSlots: Record<CoreSlot, string>;
}

export interface VerifiedRequirement {
  id: string;
  slot: RequirementSlot;
  statement: string;
  status: ProposedStatus;
  exactQuote: string;
  quoteSpan: QuoteSpan | null;
  quoteVerified: boolean;
  verificationBadge: string;
  clarifyingQuestion: string;
  userResolution?: string;
}

export interface MissingSlotItem {
  slot: CoreSlot;
  label: string;
  status: "To be confirmed";
  isResolved: boolean;
  question: string;
  userAnswer?: string;
}

export interface DeliverableItem {
  id: string;
  item: string;
  exactQuote: string;
  quoteSpan: QuoteSpan | null;
  isQuoteVerified: boolean;
  verificationBadge: string;
  checked: boolean;
}

export interface VerifiedSlotDetection {
  exactQuote: string;
  quoteSpan: QuoteSpan | null;
  verified: boolean;
}

export interface CustomQuestionItem {
  id: string;
  question: string;
}

export interface VerifiedBrief {
  projectTitle: string;
  rawText: string;
  requirements: VerifiedRequirement[];
  deliverables: DeliverableItem[];
  missingSlots: MissingSlotItem[];
  detectedSlots: Record<CoreSlot, VerifiedSlotDetection>;
  customQuestions?: CustomQuestionItem[];
  analyzedAt: string;
}

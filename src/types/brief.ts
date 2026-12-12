export type CoreSlot =
  | "goal"
  | "deliverables"
  | "targetUsers"
  | "timeline"
  | "budget"
  | "constraints"
  | "approvalOwner";

export type RequirementSlot = CoreSlot | "other";

export type ProjectType =
  | "Website"
  | "Web App"
  | "Mobile App"
  | "Automation Tool"
  | "General Software";

export const PROJECT_TYPES: readonly ProjectType[] = [
  "Website",
  "Web App",
  "Mobile App",
  "Automation Tool",
  "General Software",
] as const;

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

export type SourceOrigin = "initial" | "reply";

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
  projectType?: ProjectType;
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
  sourceOrigin?: SourceOrigin;
}

export interface MissingSlotItem {
  slot: CoreSlot;
  label: string;
  status: "To be confirmed";
  isResolved: boolean;
  question: string;
  userAnswer?: string;
  replyQuote?: string;
  replySpan?: QuoteSpan | null;
}

export interface DeliverableItem {
  id: string;
  item: string;
  exactQuote: string;
  quoteSpan: QuoteSpan | null;
  isQuoteVerified: boolean;
  verificationBadge: string;
  checked: boolean;
  sourceOrigin?: SourceOrigin;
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

export interface DomainCheckItem {
  id: string;
  label: string;
  question: string;
  isCovered: boolean;
  isResolved: boolean;
  evidenceQuote: string;
  quoteSpan: QuoteSpan | null;
  userAnswer?: string;
}

export interface QuestionBuilderConfig {
  disabledKeys: string[];
  order: string[];
}

export interface VerifiedBrief {
  projectTitle: string;
  projectType?: ProjectType;
  projectTypeOverridden?: boolean;
  rawText: string;
  requirements: VerifiedRequirement[];
  deliverables: DeliverableItem[];
  missingSlots: MissingSlotItem[];
  detectedSlots: Record<CoreSlot, VerifiedSlotDetection>;
  domainChecks?: DomainCheckItem[];
  customQuestions?: CustomQuestionItem[];
  questionConfig?: QuestionBuilderConfig;
  analyzedAt: string;
}

export interface DeltaAnsweredItem {
  id: string;
  slot: RequirementSlot;
  label: string;
  previousStatus: string;
  newStatement: string;
  replyQuote: string;
  replySpan: QuoteSpan | null;
}

export interface DeltaUpdatedItem {
  id: string;
  slot: RequirementSlot;
  label: string;
  v1Value: string;
  v2Value: string;
  replyQuote: string;
  replySpan: QuoteSpan | null;
}

export interface DeltaUnansweredItem {
  key: string;
  label: string;
  question: string;
}

export interface BriefDelta {
  replyText: string;
  syncedAt: string;
  newlyAnswered: DeltaAnsweredItem[];
  updatedScope: DeltaUpdatedItem[];
  stillUnanswered: DeltaUnansweredItem[];
}

export type FollowUpTone = "whatsapp" | "formal_email";

export interface SignOffPayload {
  v: 1;
  projectTitle: string;
  projectType: ProjectType;
  readinessPercent: number;
  verifiedPillarsCount: number;
  totalPillars: number;
  confirmedItems: Array<{
    slotLabel: string;
    statement: string;
    exactQuote: string;
    quoteSpan: QuoteSpan | null;
  }>;
  deliverables: Array<{
    item: string;
    checked: boolean;
    verificationBadge: string;
  }>;
  unresolvedDecisions: Array<{
    label: string;
    reason: string;
  }>;
  curatedQuestions: Array<{
    label: string;
    question: string;
  }>;
  generatedAt: string;
}

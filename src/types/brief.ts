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

export type DiscoverySourceType = "email" | "transcript" | "spec" | "note";

export const DISCOVERY_SOURCE_TYPE_LABELS: Record<DiscoverySourceType, string> = {
  email: "Email",
  transcript: "Transcript",
  spec: "PDF Spec",
  note: "Note",
};

export interface DiscoverySource {
  sourceId: string;
  label: string;
  sourceType: DiscoverySourceType;
  orderIndex: number;
  createdAt: string;
  text: string;
}

export type QuoteSpan = {
  start: number;
  end: number;
};

export type SourceCharOffsets = {
  startChar: number;
  endChar: number;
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
  sourceId?: string;
}

export interface RawDeliverableExtraction {
  id: string;
  item: string;
  exactQuote: string;
  sourceId?: string;
}

export interface RawAssumptionExtraction {
  id: string;
  statement: string;
  exactQuote: string;
  sourceId?: string;
}

export interface RawConflictClaim {
  sourceId: string;
  quote: string;
}

export interface RawConflictExtraction {
  id: string;
  topic: string;
  slot?: RequirementSlot;
  severity: "high" | "medium" | "low";
  claimA: RawConflictClaim;
  claimB: RawConflictClaim;
  recommendedResolution: string;
}

export interface ModelAttemptError {
  model: string;
  attempt?: number;
  status: number | null;
  error: string;
}

export interface RawExtractionResponse {
  projectTitle: string;
  projectType?: ProjectType;
  candidates: RawCandidateExtraction[];
  deliverablesChecklist: RawDeliverableExtraction[];
  detectedSlots: Record<CoreSlot, string>;
  assumptions?: RawAssumptionExtraction[];
  conflicts?: RawConflictExtraction[];
  modelUsed?: string;
  modelErrors?: ModelAttemptError[];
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
  sourceId?: string;
  sourceName?: string;
  sourceType?: DiscoverySourceType;
  startChar?: number | null;
  endChar?: number | null;
  supersededByConflictId?: string;
}

export interface VerifiedAssumption {
  id: string;
  statement: string;
  exactQuote: string;
  quoteSpan: QuoteSpan | null;
  isQuoteVerified: boolean;
  verificationBadge: string;
  sourceOrigin?: SourceOrigin;
  sourceId?: string;
  sourceName?: string;
  sourceType?: DiscoverySourceType;
  startChar?: number | null;
  endChar?: number | null;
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
  sourceId?: string;
  sourceName?: string;
  sourceType?: DiscoverySourceType;
  startChar?: number | null;
  endChar?: number | null;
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
  sourceId?: string;
  sourceName?: string;
  sourceType?: DiscoverySourceType;
  startChar?: number | null;
  endChar?: number | null;
}

export interface VerifiedSlotDetection {
  exactQuote: string;
  quoteSpan: QuoteSpan | null;
  verified: boolean;
  sourceId?: string;
  sourceName?: string;
  sourceType?: DiscoverySourceType;
  startChar?: number | null;
  endChar?: number | null;
}

export interface ConflictClaim {
  sourceId: string;
  sourceName: string;
  sourceType: DiscoverySourceType;
  quote: string;
  offsets: SourceCharOffsets | null;
  summary?: string;
}

export type ConflictResolutionStatus = "unresolved" | "accepted_a" | "accepted_b";

export interface CrossDocumentConflict {
  id: string;
  topic: string;
  slot?: RequirementSlot;
  severity: "high" | "medium" | "low";
  claimA: ConflictClaim;
  claimB: ConflictClaim;
  recommendedResolution: string;
  supersededSourceId: string | null;
  resolutionStatus?: ConflictResolutionStatus;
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
  sourceId?: string;
  sourceName?: string;
  sourceType?: DiscoverySourceType;
  startChar?: number | null;
  endChar?: number | null;
}

export type ComplexitySize = "S" | "M" | "L";

export type DeliveryPhase = "phase1" | "phase2";

export interface SimulatorOverrides {
  phaseByItemId: Record<string, DeliveryPhase>;
  sizeByItemId: Record<string, ComplexitySize>;
  targetWorkingDays?: number | null;
}

export interface QuestionBuilderConfig {
  disabledKeys: string[];
  order: string[];
}

export interface VerifiedBrief {
  briefId?: string;
  projectTitle: string;
  projectType?: ProjectType;
  projectTypeOverridden?: boolean;
  rawText: string;
  sources?: DiscoverySource[];
  requirements: VerifiedRequirement[];
  deliverables: DeliverableItem[];
  assumptions?: VerifiedAssumption[];
  conflicts?: CrossDocumentConflict[];
  missingSlots: MissingSlotItem[];
  detectedSlots: Record<CoreSlot, VerifiedSlotDetection>;
  domainChecks?: DomainCheckItem[];
  customQuestions?: CustomQuestionItem[];
  questionConfig?: QuestionBuilderConfig;
  simulatorOverrides?: SimulatorOverrides;
  modelUsed?: string;
  modelErrors?: ModelAttemptError[];
  isOfflineDemoFallback?: boolean;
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
  briefId?: string;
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

export interface SignOffSyncState {
  briefId: string;
  approved: boolean;
  approvedBy: string;
  approvedRole?: string;
  approvedAt: string;
  checkedDeliverableIds: string[];
  clientNotes: string;
  lockedBaseline?: {
    projectTitle: string;
    projectType: ProjectType;
    deliverables: string[];
    readinessPercent: number;
    lockedAt: string;
  };
  updatedAt: string;
}

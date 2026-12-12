import {
  CORE_SLOT_LABELS,
  CORE_SLOTS,
  type CoreSlot,
  type DeliverableItem,
  type MissingSlotItem,
  type QuoteSpan,
  type RawCandidateExtraction,
  type RawDeliverableExtraction,
  type RawExtractionResponse,
  type SourceOrigin,
  type VerifiedBrief,
  type VerifiedRequirement,
  type VerifiedSlotDetection,
} from "../types/brief";
import { evaluateDomainChecks, inferProjectType } from "./projectProfiles";

const SUBJECTIVE_BUZZWORD_PATTERN =
  /\b(modern|clean|minimal|minimalist|fast|asap|soon|quick|quickly|user[- ]friendly|intuitive|scalable|flexible|best|nice|sleek|responsive|affordable|reasonable|standard|simple|smooth|premium)\b/gi;

const UNBOUNDED_SCOPE_PATTERN =
  /\b(etc|and more|similar to|like [A-Z]\w+|whatever works|all the usual|phase 2 later)\b/gi;

const PERFORMANCE_DEVICE_WORDS = new Set([
  "fast",
  "quick",
  "quickly",
  "responsive",
  "scalable",
]);

const METRIC_THRESHOLD_PATTERN =
  /(?:[<>≤≥]=?\s*\d+(?:\.\d+)?|\b\d+(?:\.\d+)?\s*(?:ms|s|sec|secs|seconds|min|mins|minutes|px|rem|em|vw|vh|%|kb|mb|gb|tb|fps|hz|rps|qps|req\/s|users)\b)/i;

const URGENT_TIMELINE_PATTERN =
  /\b(today|tomorrow|friday|this week|next week|asap|urgent|immediately)\b/i;

const DEFERRED_TIMELINE_PATTERN =
  /\b(no rush|whenever|next month|next quarter|flexible|not urgent)\b/i;

const MONETARY_AMOUNT_PATTERN =
  /(?:[$€£₹]\s*\d[\d,]*(?:\.\d+)?(?:\s*[kKmMlL]\b)?|\b(?:USD|EUR|GBP|INR|Rs\.?)\s*\d[\d,]*(?:\.\d+)?(?:\s*[kKmMlL]\b)?|\b\d[\d,]*(?:\.\d+)?\s*(?:[kKmMlL]|lakhs?|crores?)\s*(?:USD|EUR|GBP|INR|dollars?|rupees?)?\b)/gi;

const SLOT_DEFAULT_QUESTIONS: Record<CoreSlot, string> = {
  goal: "What is the primary business objective or measurable outcome you want this project to achieve?",
  deliverables:
    "Can you confirm the exact list of final deliverables (pages, features, or artifacts) included in this scope?",
  targetUsers:
    "Who are the primary target users or customer segments, and what key action should they take?",
  timeline:
    "What is the firm target launch date or milestone schedule we should plan around?",
  budget:
    "What is the approved budget range or pricing cap for this engagement?",
  constraints:
    "Are there specific technical stack requirements, integrations, compliance rules, or brand guidelines we must follow?",
  approvalOwner:
    "Who has final sign-off authority on deliverables and scope changes for this project?",
};

interface NormalizedTextWithMap {
  normalized: string;
  origStarts: number[];
  origEnds: number[];
}

const ZERO_WIDTH_PATTERN = /[\u200B\u200C\u200D\u2060\uFEFF\u00AD]/;
const WHITESPACE_PATTERN = /[\s\u00A0\u2000-\u200A\u202F\u205F\u3000]/;

function normalizeChar(ch: string): string {
  if (
    ch === "“" ||
    ch === "”" ||
    ch === "„" ||
    ch === "‟" ||
    ch === "«" ||
    ch === "»"
  ) {
    return '"';
  }
  if (ch === "‘" || ch === "’" || ch === "‚" || ch === "‛") {
    return "'";
  }
  if (ch === "—" || ch === "–" || ch === "−" || ch === "―") {
    return "-";
  }
  return ch;
}

function buildNormalizedTextMap(rawText: string): NormalizedTextWithMap {
  const chars: string[] = [];
  const origStarts: number[] = [];
  const origEnds: number[] = [];

  let i = 0;
  while (i < rawText.length) {
    if (ZERO_WIDTH_PATTERN.test(rawText[i])) {
      i++;
      continue;
    }
    if (WHITESPACE_PATTERN.test(rawText[i])) {
      const spaceStart = i;
      while (
        i < rawText.length &&
        (WHITESPACE_PATTERN.test(rawText[i]) ||
          ZERO_WIDTH_PATTERN.test(rawText[i]))
      ) {
        i++;
      }
      if (chars.length > 0) {
        chars.push(" ");
        origStarts.push(spaceStart);
        origEnds.push(i);
      }
    } else {
      chars.push(normalizeChar(rawText[i]));
      origStarts.push(i);
      origEnds.push(i + 1);
      i++;
    }
  }

  return {
    normalized: chars.join(""),
    origStarts,
    origEnds,
  };
}

function normalizeQuote(quote: string): string {
  let out = "";
  for (let i = 0; i < quote.length; i++) {
    const ch = quote[i];
    if (ZERO_WIDTH_PATTERN.test(ch)) continue;
    out += WHITESPACE_PATTERN.test(ch) ? " " : normalizeChar(ch);
  }
  return out.replace(/\s+/g, " ").trim();
}

/**
 * Pass 1 helper: matches `exactQuote` against `rawText` after normalizing
 * whitespace runs and smart quotes, returning exact character offsets in `rawText`.
 */
export function findQuoteSpan(
  rawText: string,
  exactQuote: string
): QuoteSpan | null {
  if (!rawText || !exactQuote || exactQuote.trim().length === 0) {
    return null;
  }

  const normalizedQuote = normalizeQuote(exactQuote);
  if (normalizedQuote.length === 0) {
    return null;
  }

  const { normalized, origStarts, origEnds } = buildNormalizedTextMap(rawText);
  const matchIndex = normalized.indexOf(normalizedQuote);

  if (matchIndex === -1) {
    return null;
  }

  const lastCharIndex = matchIndex + normalizedQuote.length - 1;
  return {
    start: origStarts[matchIndex],
    end: origEnds[lastCharIndex],
  };
}

function buildVagueClarifyingQuestion(
  matchedTerm: string,
  statement: string
): string {
  const lower = matchedTerm.toLowerCase();

  if (
    lower === "asap" ||
    lower === "soon" ||
    lower === "quick" ||
    lower === "quickly"
  ) {
    return `Replace "${matchedTerm}" in "${statement}" with a specific calendar target date or milestone deadline.`;
  }

  if (lower === "affordable" || lower === "reasonable") {
    return `Specify a concrete numeric budget range instead of "${matchedTerm}" for "${statement}".`;
  }

  if (PERFORMANCE_DEVICE_WORDS.has(lower)) {
    return `Define measurable performance or breakpoint targets (e.g., load time < 2s, 320px mobile width) for "${matchedTerm}" in "${statement}".`;
  }

  if (
    lower === "etc" ||
    lower === "and more" ||
    lower.startsWith("similar to") ||
    lower.startsWith("like ") ||
    lower === "whatever works" ||
    lower === "all the usual" ||
    lower === "phase 2 later"
  ) {
    return `List every exact feature or deliverable intended by "${matchedTerm}" so scope boundaries are explicit.`;
  }

  return `Clarify concrete criteria, examples, or acceptance metrics for "${matchedTerm}" in "${statement}".`;
}

function findDisqualifyingVagueTerm(
  statement: string,
  exactQuote: string
): string | null {
  const combinedTexts = [statement, exactQuote];
  const hasMetric = METRIC_THRESHOLD_PATTERN.test(exactQuote);

  for (const text of combinedTexts) {
    UNBOUNDED_SCOPE_PATTERN.lastIndex = 0;
    const unboundedMatch = UNBOUNDED_SCOPE_PATTERN.exec(text);
    if (unboundedMatch) {
      return unboundedMatch[0];
    }
  }

  for (const text of combinedTexts) {
    SUBJECTIVE_BUZZWORD_PATTERN.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = SUBJECTIVE_BUZZWORD_PATTERN.exec(text)) !== null) {
      const term = match[0];
      const normalizedTerm = term.toLowerCase();
      if (PERFORMANCE_DEVICE_WORDS.has(normalizedTerm) && hasMetric) {
        continue;
      }
      return term;
    }
  }

  return null;
}

/**
 * Pass 2: Scans remaining `"confirmed"` candidates for subjective buzzwords and
 * unbounded scope phrases, allowing performance/device adjectives only when a
 * concrete numeric threshold or unit appears in `exactQuote`.
 */
export function scanVagueLanguage(
  requirements: VerifiedRequirement[]
): VerifiedRequirement[] {
  return requirements.map((req) => {
    if (req.status !== "confirmed") {
      return req;
    }

    const vagueTerm = findDisqualifyingVagueTerm(req.statement, req.exactQuote);
    if (!vagueTerm) {
      return req;
    }

    return {
      ...req,
      status: "unclear",
      verificationBadge: `Downgraded: Vague term ('${vagueTerm}')`,
      clarifyingQuestion: buildVagueClarifyingQuestion(vagueTerm, req.statement),
    };
  });
}

function parseMonetaryValue(token: string): number | null {
  const cleaned = token
    .replace(/[$€£₹,]/g, "")
    .replace(/\b(?:USD|EUR|GBP|INR|Rs\.?|dollars?|rupees?)\b/gi, "")
    .trim();

  const match = /^(\d+(?:\.\d+)?)\s*(k|m|l|lakhs?|crores?)?$/i.exec(cleaned);
  if (!match) {
    return null;
  }

  const base = Number.parseFloat(match[1]);
  if (Number.isNaN(base)) {
    return null;
  }

  const suffix = (match[2] ?? "").toLowerCase();
  if (suffix === "k") return base * 1_000;
  if (suffix === "m") return base * 1_000_000;
  if (suffix === "l" || suffix.startsWith("lakh")) return base * 100_000;
  if (suffix.startsWith("crore")) return base * 10_000_000;
  return base;
}

function extractMoneySignals(
  text: string
): Array<{ raw: string; normalized: number }> {
  MONETARY_AMOUNT_PATTERN.lastIndex = 0;
  const signals: Array<{ raw: string; normalized: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = MONETARY_AMOUNT_PATTERN.exec(text)) !== null) {
    const raw = match[0].trim();
    const normalized = parseMonetaryValue(raw);
    if (normalized !== null) {
      signals.push({ raw, normalized });
    }
  }
  return signals;
}

function extractCountDeliverableConflicts(
  items: VerifiedRequirement[]
): Set<string> {
  const conflictedIds = new Set<string>();
  const countMap = new Map<string, Map<string, string[]>>();

  const countPattern = /\b(\d+)\s*[-\s]?\s*(pages?|screens?|views?|skus?|users?)\b/gi;
  for (const item of items) {
    const source = `${item.statement} ${item.exactQuote}`;
    countPattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = countPattern.exec(source)) !== null) {
      const count = match[1];
      const unit = match[2].toLowerCase().replace(/s$/, "");
      if (!countMap.has(unit)) {
        countMap.set(unit, new Map());
      }
      const byCount = countMap.get(unit)!;
      const ids = byCount.get(count) ?? [];
      ids.push(item.id);
      byCount.set(count, ids);
    }
  }

  for (const byCount of countMap.values()) {
    if (byCount.size > 1) {
      for (const ids of byCount.values()) {
        for (const id of ids) {
          conflictedIds.add(id);
        }
      }
    }
  }

  // Also check explicit inclusion vs exclusion ("no X" / "without X" / "exclude X")
  const exclusionPattern = /\b(?:no|without|exclude|excluding|drop)\s+([a-z][a-z0-9\s-]{2,25})/i;
  for (const item of items) {
    const source = `${item.statement} ${item.exactQuote}`;
    const exclMatch = exclusionPattern.exec(source);
    if (!exclMatch) continue;
    const excludedPhrase = exclMatch[1].trim().toLowerCase().split(/\s+/)[0];
    if (!excludedPhrase || excludedPhrase.length < 3) continue;

    for (const other of items) {
      if (other.id === item.id) continue;
      const otherText = `${other.statement} ${other.exactQuote}`.toLowerCase();
      if (
        otherText.includes(excludedPhrase) &&
        !exclusionPattern.test(otherText)
      ) {
        conflictedIds.add(item.id);
        conflictedIds.add(other.id);
      }
    }
  }

  return conflictedIds;
}

/**
 * Pass 3: Detects intra-slot contradictions across timeline, budget,
 * deliverables, and approvalOwner candidates and downgrades conflicting items.
 */
export function detectConflicts(
  requirements: VerifiedRequirement[]
): VerifiedRequirement[] {
  const conflicts = new Map<string, { slot: string; question: string }>();

  const bySlot = new Map<string, VerifiedRequirement[]>();
  for (const req of requirements) {
    const list = bySlot.get(req.slot) ?? [];
    list.push(req);
    bySlot.set(req.slot, list);
  }

  // 1. Timeline contradictions: urgent vs deferred signals
  const timelineItems = bySlot.get("timeline") ?? [];
  const urgentItems = timelineItems.filter((item) =>
    URGENT_TIMELINE_PATTERN.test(`${item.statement} ${item.exactQuote}`)
  );
  const deferredItems = timelineItems.filter((item) =>
    DEFERRED_TIMELINE_PATTERN.test(`${item.statement} ${item.exactQuote}`)
  );

  if (urgentItems.length > 0 && deferredItems.length > 0) {
    const urgentSample = urgentItems[0].exactQuote || urgentItems[0].statement;
    const deferredSample =
      deferredItems[0].exactQuote || deferredItems[0].statement;
    const question = `Conflicting timeline signals found ("${urgentSample}" vs. "${deferredSample}"). Which delivery date should we commit to?`;

    for (const item of [...urgentItems, ...deferredItems]) {
      conflicts.set(item.id, { slot: "timeline", question });
    }
  }

  // 2. Budget contradictions: two distinct monetary amounts
  const budgetItems = bySlot.get("budget") ?? [];
  const amountToIds = new Map<number, { raw: string; ids: Set<string> }>();
  for (const item of budgetItems) {
    const signals = extractMoneySignals(`${item.statement} ${item.exactQuote}`);
    for (const signal of signals) {
      const entry = amountToIds.get(signal.normalized) ?? {
        raw: signal.raw,
        ids: new Set<string>(),
      };
      entry.ids.add(item.id);
      amountToIds.set(signal.normalized, entry);
    }
  }

  if (amountToIds.size > 1) {
    const distinctAmounts = Array.from(amountToIds.values()).map((v) => v.raw);
    const question = `Conflicting budget amounts mentioned (${distinctAmounts.join(" vs. ")}). What is the confirmed project budget?`;
    for (const entry of amountToIds.values()) {
      for (const id of entry.ids) {
        conflicts.set(id, { slot: "budget", question });
      }
    }
  }

  // 3. Deliverables contradictions: conflicting counts or inclusion vs exclusion
  const deliverableItems = bySlot.get("deliverables") ?? [];
  const deliverableConflictIds =
    extractCountDeliverableConflicts(deliverableItems);
  if (deliverableConflictIds.size > 0) {
    const question =
      "Conflicting scope signals detected across deliverables. Please confirm which exact items and counts are in scope.";
    for (const id of deliverableConflictIds) {
      conflicts.set(id, { slot: "deliverables", question });
    }
  }

  // 4. Approval owner contradictions: multiple distinct owners or explicit ambiguity
  const ownerItems = bySlot.get("approvalOwner") ?? [];
  if (ownerItems.length > 1) {
    const distinctStatements = new Set(
      ownerItems.map((o) => o.statement.trim().toLowerCase())
    );
    if (distinctStatements.size > 1) {
      const question =
        "Multiple potential approval owners were referenced. Who holds single final sign-off authority?";
      for (const item of ownerItems) {
        conflicts.set(item.id, { slot: "approvalOwner", question });
      }
    }
  }

  return requirements.map((req) => {
    const conflict = conflicts.get(req.id);
    if (!conflict) {
      return req;
    }

    return {
      ...req,
      status: "unclear",
      verificationBadge: `Conflict detected in ${conflict.slot}`,
      clarifyingQuestion: conflict.question,
    };
  });
}

/**
 * Pass 4: Checks all 7 mandatory core slots in fixed order and populates
 * `missingSlots` for any unmentioned, unverified, or non-confirmed slot.
 */
export function evaluateCompleteness(
  rawText: string,
  detectedSlots: Record<CoreSlot, string>,
  requirements: VerifiedRequirement[]
): {
  missingSlots: MissingSlotItem[];
  verifiedDetectedSlots: Record<CoreSlot, VerifiedSlotDetection>;
} {
  const missingSlots: MissingSlotItem[] = [];
  const verifiedDetectedSlots = {} as Record<CoreSlot, VerifiedSlotDetection>;

  for (const slot of CORE_SLOTS) {
    const rawQuote = detectedSlots[slot] ?? "";
    const trimmed = rawQuote.trim();
    const quoteSpan = trimmed.length > 0 ? findQuoteSpan(rawText, rawQuote) : null;
    const hasConfirmedRequirement = requirements.some(
      (req) => req.slot === slot && req.status === "confirmed"
    );

    const verified = trimmed.length > 0 && quoteSpan !== null;
    verifiedDetectedSlots[slot] = {
      exactQuote: rawQuote,
      quoteSpan,
      verified,
    };

    const isSlotCovered = verified && hasConfirmedRequirement;
    if (!isSlotCovered) {
      const relatedUnclear = requirements.find(
        (req) => req.slot === slot && req.status === "unclear"
      );

      missingSlots.push({
        slot,
        label: CORE_SLOT_LABELS[slot],
        status: "To be confirmed",
        isResolved: false,
        question:
          relatedUnclear && relatedUnclear.clarifyingQuestion.trim().length > 0
            ? relatedUnclear.clarifyingQuestion
            : SLOT_DEFAULT_QUESTIONS[slot],
      });
    }
  }

  return { missingSlots, verifiedDetectedSlots };
}

function verifyCandidatePass1(
  rawText: string,
  candidate: RawCandidateExtraction
): VerifiedRequirement {
  const quoteSpan = findQuoteSpan(rawText, candidate.exactQuote);

  if (candidate.proposedStatus === "confirmed") {
    if (quoteSpan === null) {
      return {
        id: candidate.id,
        slot: candidate.slot,
        statement: candidate.statement,
        status: "unclear",
        exactQuote: candidate.exactQuote,
        quoteSpan: null,
        quoteVerified: false,
        verificationBadge: "Downgraded: Quote not found verbatim",
        clarifyingQuestion:
          candidate.clarifyingQuestion.trim().length > 0
            ? candidate.clarifyingQuestion
            : `Please confirm "${candidate.statement}" explicitly—the quote could not be matched verbatim in the source text.`,
      };
    }

    return {
      id: candidate.id,
      slot: candidate.slot,
      statement: candidate.statement,
      status: "confirmed",
      exactQuote: candidate.exactQuote,
      quoteSpan,
      quoteVerified: true,
      verificationBadge: `Verified quote · chars ${quoteSpan.start}–${quoteSpan.end}`,
      clarifyingQuestion: candidate.clarifyingQuestion,
    };
  }

  return {
    id: candidate.id,
    slot: candidate.slot,
    statement: candidate.statement,
    status: "unclear",
    exactQuote: candidate.exactQuote,
    quoteSpan,
    quoteVerified: quoteSpan !== null,
    verificationBadge:
      quoteSpan !== null
        ? `Flagged unclear · chars ${quoteSpan.start}–${quoteSpan.end}`
        : "Needs clarification",
    clarifyingQuestion:
      candidate.clarifyingQuestion.trim().length > 0
        ? candidate.clarifyingQuestion
        : `Please clarify the specific requirements for "${candidate.statement}".`,
  };
}

const EMBEDDED_AUDIENCE_PATTERNS: readonly RegExp[] = [
  /\b(?:built for|made for|designed for|used by|aimed at|targeting|serving|for)\s+(?:our\s+|the\s+)?(?:\d[\d,]*\+?\s+)?(?:staff|employees|team members|doctors|patients|customers|clients|users|admins|students|teachers|engineers|managers|leads|founders|shoppers|buyers|members|families|clinics|merchants|vendors|operators|agents|drivers|riders)(?:\s+(?:across|in|at|from)\s+[A-Z][\w-]*(?:\s*(?:,|and|&)\s*[A-Z][\w-]*)*)?/i,
  /\b\d[\d,]*\+?\s+(?:staff|employees|users|customers|patients|students|teachers|members|engineers|operators|agents|doctors|clinics)(?:\s+(?:across|in|at|from)\s+[A-Z][\w-]*(?:\s*(?:,|and|&)\s*[A-Z][\w-]*)*)?/i,
];

function extractAudienceSnippet(text: string): string | null {
  for (const pattern of EMBEDDED_AUDIENCE_PATTERNS) {
    const match = pattern.exec(text);
    if (match && match[0].trim().length >= 5) {
      return match[0].trim();
    }
  }
  return null;
}

/**
 * Dual-tags embedded Target Users / Audience found inside confirmed
 * requirements or raw sentences when `targetUsers` was omitted.
 */
function augmentEmbeddedTargetUsers(
  rawText: string,
  requirements: VerifiedRequirement[],
  detectedSlots: Record<CoreSlot, string>,
  sourceOrigin: SourceOrigin
): {
  requirements: VerifiedRequirement[];
  detectedSlots: Record<CoreSlot, string>;
} {
  const hasConfirmedTargetUsers = requirements.some(
    (req) => req.slot === "targetUsers" && req.status === "confirmed"
  );
  const existingSlotQuote = (detectedSlots.targetUsers ?? "").trim();
  const existingSlotSpan =
    existingSlotQuote.length > 0
      ? findQuoteSpan(rawText, existingSlotQuote)
      : null;

  if (hasConfirmedTargetUsers && existingSlotSpan !== null) {
    return { requirements, detectedSlots };
  }

  let matchedQuote: string | null = null;
  let matchedSpan: QuoteSpan | null = null;

  // Prefer scanning already-confirmed requirement quotes first, then rawText
  for (const req of requirements) {
    if (req.status !== "confirmed") continue;
    const candidate = extractAudienceSnippet(req.exactQuote);
    if (!candidate) continue;
    if (findDisqualifyingVagueTerm(candidate, candidate) !== null) continue;
    const span = findQuoteSpan(rawText, candidate);
    if (span) {
      matchedQuote = rawText.slice(span.start, span.end);
      matchedSpan = span;
      break;
    }
  }

  if (!matchedSpan) {
    const candidate = extractAudienceSnippet(rawText);
    if (
      candidate &&
      findDisqualifyingVagueTerm(candidate, candidate) === null
    ) {
      const span = findQuoteSpan(rawText, candidate);
      if (span) {
        matchedQuote = rawText.slice(span.start, span.end);
        matchedSpan = span;
      }
    }
  }

  if (!matchedQuote || !matchedSpan) {
    return { requirements, detectedSlots };
  }

  const updatedDetectedSlots: Record<CoreSlot, string> = {
    ...detectedSlots,
    targetUsers: existingSlotSpan ? detectedSlots.targetUsers : matchedQuote,
  };

  if (hasConfirmedTargetUsers) {
    return { requirements, detectedSlots: updatedDetectedSlots };
  }

  const embeddedReq: VerifiedRequirement = {
    id: `req-embedded-targetUsers`,
    slot: "targetUsers",
    statement: `Target audience: ${matchedQuote}`,
    status: "confirmed",
    exactQuote: matchedQuote,
    quoteSpan: matchedSpan,
    quoteVerified: true,
    verificationBadge: `Verified quote · chars ${matchedSpan.start}–${matchedSpan.end}`,
    clarifyingQuestion: "",
    sourceOrigin,
  };

  return {
    requirements: [...requirements, embeddedReq],
    detectedSlots: updatedDetectedSlots,
  };
}

function verifyDeliverablePass5(
  rawText: string,
  deliverable: RawDeliverableExtraction,
  requirements: VerifiedRequirement[],
  sourceOrigin: SourceOrigin
): DeliverableItem {
  const quoteSpan = findQuoteSpan(rawText, deliverable.exactQuote);

  if (quoteSpan === null) {
    return {
      id: deliverable.id,
      item: deliverable.item,
      exactQuote: deliverable.exactQuote,
      quoteSpan: null,
      isQuoteVerified: false,
      verificationBadge: "Needs confirmation",
      checked: false,
      sourceOrigin,
    };
  }

  const vagueTerm = findDisqualifyingVagueTerm(
    deliverable.item,
    deliverable.exactQuote
  );
  if (vagueTerm !== null) {
    return {
      id: deliverable.id,
      item: deliverable.item,
      exactQuote: deliverable.exactQuote,
      quoteSpan,
      isQuoteVerified: false,
      verificationBadge: `Downgraded: Vague term ('${vagueTerm}')`,
      checked: false,
      sourceOrigin,
    };
  }

  const normalizedDeliverableQuote = normalizeQuote(deliverable.exactQuote);
  const downgradedExactMatch = requirements.find(
    (req) =>
      req.status === "unclear" &&
      req.slot === "deliverables" &&
      normalizedDeliverableQuote.length > 0 &&
      normalizeQuote(req.exactQuote) === normalizedDeliverableQuote
  );
  if (downgradedExactMatch) {
    return {
      id: deliverable.id,
      item: deliverable.item,
      exactQuote: deliverable.exactQuote,
      quoteSpan,
      isQuoteVerified: false,
      verificationBadge: downgradedExactMatch.verificationBadge,
      checked: false,
      sourceOrigin,
    };
  }

  return {
    id: deliverable.id,
    item: deliverable.item,
    exactQuote: deliverable.exactQuote,
    quoteSpan,
    isQuoteVerified: true,
    verificationBadge: `Quote verified · chars ${quoteSpan.start}–${quoteSpan.end}`,
    checked: true,
    sourceOrigin,
  };
}

/**
 * Runs the 5-pass deterministic verification pipeline over the raw Gemini
 * extraction payload and returns a grounded `VerifiedBrief`.
 */
export function verifyBrief(
  rawText: string,
  rawResponse: RawExtractionResponse,
  options?: { sourceOrigin?: SourceOrigin }
): VerifiedBrief {
  const sourceOrigin: SourceOrigin = options?.sourceOrigin ?? "initial";

  // Pass 1: Character-span substring matcher
  const pass1Requirements = rawResponse.candidates.map((candidate) => ({
    ...verifyCandidatePass1(rawText, candidate),
    sourceOrigin,
  }));

  // Pass 2: Subjective buzzword & unbounded scope scanner
  const pass2Requirements = scanVagueLanguage(pass1Requirements);

  // Pass 3: Contradiction & conflict detector
  const pass3Requirements = detectConflicts(pass2Requirements);

  // Dual-tag embedded Target Users / Audience when mentioned inline
  const augmented = augmentEmbeddedTargetUsers(
    rawText,
    pass3Requirements,
    rawResponse.detectedSlots,
    sourceOrigin
  );

  // Pass 4: 7-slot completeness gate
  const { missingSlots, verifiedDetectedSlots } = evaluateCompleteness(
    rawText,
    augmented.detectedSlots,
    augmented.requirements
  );

  // Pass 5: Deliverables checklist verification (synced with downgrades)
  const deliverables = rawResponse.deliverablesChecklist.map((item) =>
    verifyDeliverablePass5(rawText, item, augmented.requirements, sourceOrigin)
  );

  const projectType = rawResponse.projectType ?? inferProjectType(rawText);
  const domainChecks = evaluateDomainChecks(
    rawText,
    projectType,
    augmented.requirements
  );

  return {
    projectTitle: rawResponse.projectTitle.trim() || "Untitled Project Brief",
    projectType,
    projectTypeOverridden: false,
    rawText,
    requirements: augmented.requirements,
    deliverables,
    missingSlots,
    detectedSlots: verifiedDetectedSlots,
    domainChecks,
    analyzedAt: new Date().toISOString(),
  };
}

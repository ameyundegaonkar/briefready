import {
  CORE_SLOT_LABELS,
  CORE_SLOTS,
  type CoreSlot,
  type CrossDocumentConflict,
  type DeliverableItem,
  type DiscoverySource,
  type DiscoverySourceType,
  type MissingSlotItem,
  type QuoteSpan,
  type RawAssumptionExtraction,
  type RawCandidateExtraction,
  type RawConflictExtraction,
  type RawDeliverableExtraction,
  type RawExtractionResponse,
  type RequirementSlot,
  type SourceOrigin,
  type VerifiedAssumption,
  type VerifiedBrief,
  type VerifiedRequirement,
  type VerifiedSlotDetection,
} from "../types/brief";
import { evaluateDomainChecks, inferProjectType } from "./projectProfiles";
import { generateUniqueBriefId } from "./signoffCodec";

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

const DURATION_PATTERN =
  /\b(\d+(?:\.\d+)?)\s*[-\s]?\s*(days?|weeks?|wks?|months?)\b/gi;

const CALENDAR_DATE_PATTERN =
  /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})\b/gi;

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

interface SourceQuoteMatch {
  source: DiscoverySource;
  span: QuoteSpan;
}

/**
 * Matches `exactQuote` in a specific `preferredSourceId` first, then falls back
 * to scanning all `sources` in order so provenance always points to the actual source document.
 */
export function findQuoteInSources(
  sources: DiscoverySource[],
  exactQuote: string,
  preferredSourceId?: string
): SourceQuoteMatch | null {
  if (!exactQuote || exactQuote.trim().length === 0 || sources.length === 0) {
    return null;
  }

  if (preferredSourceId) {
    const preferred = sources.find((s) => s.sourceId === preferredSourceId);
    if (preferred) {
      const span = findQuoteSpan(preferred.text, exactQuote);
      if (span) {
        return { source: preferred, span };
      }
    }
  }

  for (const src of sources) {
    const span = findQuoteSpan(src.text, exactQuote);
    if (span) {
      return { source: src, span };
    }
  }

  return null;
}

function buildEffectiveSources(
  rawText: string,
  sources: DiscoverySource[] | undefined,
  sourceOrigin: SourceOrigin
): {
  effectiveSources: DiscoverySource[];
  isMultiSource: boolean;
  defaultSource: DiscoverySource;
} {
  if (sources && sources.length > 0) {
    const sorted = [...sources]
      .filter((s) => s.text.trim().length > 0)
      .sort((a, b) => a.orderIndex - b.orderIndex);
    if (sorted.length > 0) {
      return {
        effectiveSources: sorted,
        isMultiSource: sorted.length > 1,
        defaultSource: sorted[0],
      };
    }
  }

  const fallback: DiscoverySource = {
    sourceId: sourceOrigin === "reply" ? "src-reply" : "src-primary",
    label: sourceOrigin === "reply" ? "Client Reply" : "Client Message",
    sourceType: sourceOrigin === "reply" ? "email" : "note",
    orderIndex: 0,
    createdAt: new Date(0).toISOString(),
    text: rawText,
  };

  return {
    effectiveSources: [fallback],
    isMultiSource: false,
    defaultSource: fallback,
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

function extractDurationDays(text: string): Array<{ raw: string; days: number }> {
  DURATION_PATTERN.lastIndex = 0;
  const list: Array<{ raw: string; days: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = DURATION_PATTERN.exec(text)) !== null) {
    const num = Number.parseFloat(match[1]);
    if (Number.isNaN(num)) continue;
    const unit = match[2].toLowerCase();
    let mult = 1;
    if (unit.startsWith("week") || unit.startsWith("wk")) mult = 7;
    if (unit.startsWith("month")) mult = 30;
    list.push({ raw: match[0].trim(), days: Math.round(num * mult) });
  }
  return list;
}

function extractCalendarDates(text: string): string[] {
  CALENDAR_DATE_PATTERN.lastIndex = 0;
  const dates: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = CALENDAR_DATE_PATTERN.exec(text)) !== null) {
    dates.push(`${match[1].slice(0, 3).toLowerCase()} ${match[2]}`);
  }
  return dates;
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
 * deliverables, constraints, and approvalOwner candidates and downgrades conflicting items.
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

  // 1. Timeline contradictions: urgent vs deferred, OR conflicting durations / dates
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

  const durationToIds = new Map<number, { raw: string; ids: Set<string> }>();
  const dateToIds = new Map<string, Set<string>>();
  for (const item of timelineItems) {
    const text = `${item.statement} ${item.exactQuote}`;
    for (const d of extractDurationDays(text)) {
      const entry = durationToIds.get(d.days) ?? {
        raw: d.raw,
        ids: new Set<string>(),
      };
      entry.ids.add(item.id);
      durationToIds.set(d.days, entry);
    }
    for (const dt of extractCalendarDates(text)) {
      const set = dateToIds.get(dt) ?? new Set<string>();
      set.add(item.id);
      dateToIds.set(dt, set);
    }
  }
  const allDurationIds = new Set<string>();
  for (const entry of durationToIds.values()) {
    for (const id of entry.ids) allDurationIds.add(id);
  }
  const allDateIds = new Set<string>();
  for (const set of dateToIds.values()) {
    for (const id of set) allDateIds.add(id);
  }
  const hasDistinctDurationConflict =
    durationToIds.size > 1 && allDurationIds.size > 1;
  const hasDistinctDateConflict = dateToIds.size > 1 && allDateIds.size > 1;

  if (hasDistinctDurationConflict || hasDistinctDateConflict) {
    const labels = hasDistinctDurationConflict
      ? Array.from(durationToIds.values()).map((v) => v.raw)
      : Array.from(dateToIds.keys());
    const question = `Conflicting launch deadlines found (${labels.join(" vs. ")}). Which timeline should we commit to?`;
    const conflictIds = hasDistinctDurationConflict
      ? allDurationIds
      : allDateIds;
    for (const id of conflictIds) {
      conflicts.set(id, { slot: "timeline", question });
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

interface ExclusiveTechGroup {
  topic: string;
  slot: RequirementSlot;
  options: Array<{ name: string; pattern: RegExp }>;
}

const EXCLUSIVE_TECH_GROUPS: readonly ExclusiveTechGroup[] = [
  {
    topic: "Payment Gateway",
    slot: "constraints",
    options: [
      { name: "Razorpay", pattern: /\brazorpay\b/i },
      { name: "Stripe", pattern: /\bstripe(?:\s+connect)?\b/i },
      { name: "PayPal", pattern: /\bpaypal\b/i },
      { name: "Cashfree", pattern: /\bcashfree\b/i },
      { name: "PayU", pattern: /\bpayu\b/i },
    ],
  },
  {
    topic: "Database Engine",
    slot: "constraints",
    options: [
      { name: "PostgreSQL", pattern: /\bpostgres(?:ql)?\b/i },
      { name: "MongoDB", pattern: /\bmongo(?:db)?\b/i },
      { name: "MySQL", pattern: /\bmysql\b/i },
      { name: "DynamoDB", pattern: /\bdynamodb\b/i },
    ],
  },
  {
    topic: "Storefront Platform",
    slot: "constraints",
    options: [
      { name: "Shopify", pattern: /\bshopify\b/i },
      { name: "WooCommerce", pattern: /\bwoocommerce\b/i },
      { name: "Magento", pattern: /\bmagento\b/i },
    ],
  },
];

function extractNegatedTech(text: string, pattern: RegExp): boolean {
  const escapedSrc = pattern.source;
  const negRegex = new RegExp(
    `\\b(?:no|not|without|avoid|replace|drop|exclude)\\s+(?:any\\s+|all\\s+)?(?:${escapedSrc})(?:\\s+dependency)?\\b`,
    "i"
  );
  return negRegex.test(text);
}

/**
 * Reconciles contradictions across multiple discovery sources, validating
 * model-detected conflicts against exact per-source character offsets and
 * running deterministic cross-document checks for timeline, budget, tech stack,
 * and onboarding/scope conflicts.
 */
export function reconcileCrossSourceConflicts(
  sources: DiscoverySource[],
  requirements: VerifiedRequirement[],
  rawConflicts: RawConflictExtraction[] = []
): CrossDocumentConflict[] {
  if (sources.length < 2) {
    return [];
  }

  const resolved: CrossDocumentConflict[] = [];
  const seenPairs = new Set<string>();

  const registerConflict = (conflict: CrossDocumentConflict) => {
    if (conflict.claimA.sourceId === conflict.claimB.sourceId) return;
    const orderedIds = [
      conflict.claimA.sourceId,
      conflict.claimB.sourceId,
    ].sort();
    const dedupeKey = `${conflict.slot ?? conflict.topic.toLowerCase()}::${orderedIds.join("::")}`;
    if (seenPairs.has(dedupeKey)) return;
    seenPairs.add(dedupeKey);
    resolved.push(conflict);
  };

  // 1. Verify model-reported cross-source conflicts verbatim in their respective sources
  for (let i = 0; i < rawConflicts.length; i++) {
    const raw = rawConflicts[i];
    const matchA = findQuoteInSources(
      sources,
      raw.claimA.quote,
      raw.claimA.sourceId
    );
    const matchB = findQuoteInSources(
      sources,
      raw.claimB.quote,
      raw.claimB.sourceId
    );
    if (!matchA || !matchB) continue;
    if (matchA.source.sourceId === matchB.source.sourceId) continue;

    registerConflict({
      id: raw.id || `conflict-${i + 1}`,
      topic: raw.topic,
      slot: raw.slot,
      severity: raw.severity,
      claimA: {
        sourceId: matchA.source.sourceId,
        sourceName: matchA.source.label,
        sourceType: matchA.source.sourceType,
        quote: raw.claimA.quote,
        offsets: { startChar: matchA.span.start, endChar: matchA.span.end },
      },
      claimB: {
        sourceId: matchB.source.sourceId,
        sourceName: matchB.source.label,
        sourceType: matchB.source.sourceType,
        quote: raw.claimB.quote,
        offsets: { startChar: matchB.span.start, endChar: matchB.span.end },
      },
      recommendedResolution: raw.recommendedResolution,
      supersededSourceId: null,
      resolutionStatus: "unresolved",
    });
  }

  const groundedReqs = requirements.filter(
    (r) =>
      r.quoteSpan !== null &&
      r.sourceId &&
      r.sourceName &&
      r.startChar !== null &&
      r.startChar !== undefined &&
      r.endChar !== null &&
      r.endChar !== undefined
  );

  // 2. Deterministic cross-source timeline check
  const timelineReqs = groundedReqs.filter((r) => r.slot === "timeline");
  for (let i = 0; i < timelineReqs.length; i++) {
    for (let j = i + 1; j < timelineReqs.length; j++) {
      const a = timelineReqs[i];
      const b = timelineReqs[j];
      if (!a.sourceId || !b.sourceId || a.sourceId === b.sourceId) continue;

      const textA = `${a.statement} ${a.exactQuote}`;
      const textB = `${b.statement} ${b.exactQuote}`;
      const durA = extractDurationDays(textA);
      const durB = extractDurationDays(textB);
      const dateA = extractCalendarDates(textA);
      const dateB = extractCalendarDates(textB);

      const durConflict =
        durA.length > 0 &&
        durB.length > 0 &&
        durA[0].days !== durB[0].days;
      const dateConflict =
        dateA.length > 0 && dateB.length > 0 && dateA[0] !== dateB[0];
      const urgencyConflict =
        (URGENT_TIMELINE_PATTERN.test(textA) &&
          DEFERRED_TIMELINE_PATTERN.test(textB)) ||
        (DEFERRED_TIMELINE_PATTERN.test(textA) &&
          URGENT_TIMELINE_PATTERN.test(textB));

      if (durConflict || dateConflict || urgencyConflict) {
        registerConflict({
          id: `conflict-timeline-${resolved.length + 1}`,
          topic: "Launch Timeline",
          slot: "timeline",
          severity: "high",
          claimA: {
            sourceId: a.sourceId,
            sourceName: a.sourceName!,
            sourceType: a.sourceType ?? "note",
            quote: a.exactQuote,
            offsets: { startChar: a.startChar!, endChar: a.endChar! },
            summary: a.statement,
          },
          claimB: {
            sourceId: b.sourceId,
            sourceName: b.sourceName!,
            sourceType: b.sourceType ?? "note",
            quote: b.exactQuote,
            offsets: { startChar: b.startChar!, endChar: b.endChar! },
            summary: b.statement,
          },
          recommendedResolution:
            "Confirm one firm target launch date with the client before committing sprint capacity.",
          supersededSourceId: null,
          resolutionStatus: "unresolved",
        });
      }
    }
  }

  // 3. Deterministic cross-source budget check
  const budgetReqs = groundedReqs.filter((r) => r.slot === "budget");
  for (let i = 0; i < budgetReqs.length; i++) {
    for (let j = i + 1; j < budgetReqs.length; j++) {
      const a = budgetReqs[i];
      const b = budgetReqs[j];
      if (!a.sourceId || !b.sourceId || a.sourceId === b.sourceId) continue;

      const sigA = extractMoneySignals(`${a.statement} ${a.exactQuote}`);
      const sigB = extractMoneySignals(`${b.statement} ${b.exactQuote}`);
      if (
        sigA.length > 0 &&
        sigB.length > 0 &&
        sigA[0].normalized !== sigB[0].normalized
      ) {
        registerConflict({
          id: `conflict-budget-${resolved.length + 1}`,
          topic: "Approved Budget",
          slot: "budget",
          severity: "high",
          claimA: {
            sourceId: a.sourceId,
            sourceName: a.sourceName!,
            sourceType: a.sourceType ?? "note",
            quote: a.exactQuote,
            offsets: { startChar: a.startChar!, endChar: a.endChar! },
            summary: a.statement,
          },
          claimB: {
            sourceId: b.sourceId,
            sourceName: b.sourceName!,
            sourceType: b.sourceType ?? "note",
            quote: b.exactQuote,
            offsets: { startChar: b.startChar!, endChar: b.endChar! },
            summary: b.statement,
          },
          recommendedResolution: `Confirm whether the approved cap is ${sigA[0].raw} or ${sigB[0].raw}.`,
          supersededSourceId: null,
          resolutionStatus: "unresolved",
        });
      }
    }
  }

  // 4. Deterministic cross-source tech stack / payment gateway check
  for (const group of EXCLUSIVE_TECH_GROUPS) {
    for (let i = 0; i < groundedReqs.length; i++) {
      for (let j = i + 1; j < groundedReqs.length; j++) {
        const a = groundedReqs[i];
        const b = groundedReqs[j];
        if (!a.sourceId || !b.sourceId || a.sourceId === b.sourceId) continue;

        const textA = `${a.statement} ${a.exactQuote}`;
        const textB = `${b.statement} ${b.exactQuote}`;

        const positiveA = group.options.filter(
          (opt) => opt.pattern.test(textA) && !extractNegatedTech(textA, opt.pattern)
        );
        const positiveB = group.options.filter(
          (opt) => opt.pattern.test(textB) && !extractNegatedTech(textB, opt.pattern)
        );
        const exclusiveA = /\b(?:exclusively|only)\b/i.test(textA);
        const exclusiveB = /\b(?:exclusively|only)\b/i.test(textB);
        const negatedInA = group.options.some((opt) =>
          extractNegatedTech(textA, opt.pattern)
        );
        const negatedInB = group.options.some((opt) =>
          extractNegatedTech(textB, opt.pattern)
        );

        const namesA = new Set(positiveA.map((o) => o.name));
        const namesB = new Set(positiveB.map((o) => o.name));
        const disjointProviders =
          positiveA.length > 0 &&
          positiveB.length > 0 &&
          positiveA.every((opt) => !namesB.has(opt.name)) &&
          positiveB.every((opt) => !namesA.has(opt.name)) &&
          (exclusiveA || exclusiveB || negatedInA || negatedInB || group.topic !== "Payment Gateway");

        if (disjointProviders) {
          registerConflict({
            id: `conflict-tech-${resolved.length + 1}`,
            topic: group.topic,
            slot: group.slot,
            severity: "high",
            claimA: {
              sourceId: a.sourceId,
              sourceName: a.sourceName!,
              sourceType: a.sourceType ?? "note",
              quote: a.exactQuote,
              offsets: { startChar: a.startChar!, endChar: a.endChar! },
              summary: a.statement,
            },
            claimB: {
              sourceId: b.sourceId,
              sourceName: b.sourceName!,
              sourceType: b.sourceType ?? "note",
              quote: b.exactQuote,
              offsets: { startChar: b.startChar!, endChar: b.endChar! },
              summary: b.statement,
            },
            recommendedResolution: `Confirm whether to build with ${positiveA.map((o) => o.name).join("/")} or ${positiveB.map((o) => o.name).join("/")}.`,
            supersededSourceId: null,
            resolutionStatus: "unresolved",
          });
        }
      }
    }
  }

  // 5. Cross-source onboarding / scope exclusion contradiction (e.g., invite-only / no public signup vs public self-serve)
  const inviteOnlyPattern =
    /\b(?:invite[- ]only|no\s+public\s+self[- ]?signup|no\s+self[- ]?signup|no\s+public\s+registration)\b/i;
  const selfServePattern =
    /\b(?:public\s+self[- ]?serve|self[- ]?registration|public\s+signup|open\s+registration)\b/i;

  for (let i = 0; i < groundedReqs.length; i++) {
    for (let j = i + 1; j < groundedReqs.length; j++) {
      const a = groundedReqs[i];
      const b = groundedReqs[j];
      if (!a.sourceId || !b.sourceId || a.sourceId === b.sourceId) continue;

      const textA = `${a.statement} ${a.exactQuote}`;
      const textB = `${b.statement} ${b.exactQuote}`;
      const isOnboardingConflict =
        (inviteOnlyPattern.test(textA) && selfServePattern.test(textB)) ||
        (selfServePattern.test(textA) && inviteOnlyPattern.test(textB));

      if (isOnboardingConflict) {
        registerConflict({
          id: `conflict-onboarding-${resolved.length + 1}`,
          topic: "Onboarding & Access Model",
          slot: "deliverables",
          severity: "medium",
          claimA: {
            sourceId: a.sourceId,
            sourceName: a.sourceName!,
            sourceType: a.sourceType ?? "note",
            quote: a.exactQuote,
            offsets: { startChar: a.startChar!, endChar: a.endChar! },
            summary: a.statement,
          },
          claimB: {
            sourceId: b.sourceId,
            sourceName: b.sourceName!,
            sourceType: b.sourceType ?? "note",
            quote: b.exactQuote,
            offsets: { startChar: b.startChar!, endChar: b.endChar! },
            summary: b.statement,
          },
          recommendedResolution:
            "Confirm whether onboarding is internal invite-only or public self-serve with registration.",
          supersededSourceId: null,
          resolutionStatus: "unresolved",
        });
      }
    }
  }

  return resolved;
}

function quotesMatchLoose(a: string, b: string): boolean {
  const na = normalizeQuote(a).toLowerCase();
  const nb = normalizeQuote(b).toLowerCase();
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

/**
 * Resolves (or switches) a CrossDocumentConflict when the user selects
 * "Accept Source A" or "Accept Source B".
 */
export function resolveCrossDocumentConflict(
  brief: VerifiedBrief,
  conflictId: string,
  choice: "A" | "B"
): VerifiedBrief {
  const conflicts = brief.conflicts ?? [];
  const target = conflicts.find((c) => c.id === conflictId);
  if (!target) return brief;

  const winner = choice === "A" ? target.claimA : target.claimB;
  const loser = choice === "A" ? target.claimB : target.claimA;

  const updatedConflicts: CrossDocumentConflict[] = conflicts.map((c) =>
    c.id === conflictId
      ? {
          ...c,
          resolutionStatus: choice === "A" ? "accepted_a" : "accepted_b",
          supersededSourceId: loser.sourceId,
        }
      : c
  );

  const updatedRequirements: VerifiedRequirement[] = brief.requirements.map(
    (req) => {
      const sameSlot = target.slot ? req.slot === target.slot : false;
      const matchesWinnerQuote = quotesMatchLoose(req.exactQuote, winner.quote);
      const matchesLoserQuote = quotesMatchLoose(req.exactQuote, loser.quote);

      if (
        req.sourceId === winner.sourceId &&
        (matchesWinnerQuote || (sameSlot && req.supersededByConflictId === conflictId))
      ) {
        const span = req.quoteSpan;
        return {
          ...req,
          status: "confirmed",
          supersededByConflictId: undefined,
          verificationBadge: span
            ? `Accepted (${winner.sourceName}) · chars ${span.start}–${span.end}`
            : `Accepted (${winner.sourceName})`,
          clarifyingQuestion: "",
        };
      }

      if (
        req.sourceId === loser.sourceId &&
        (matchesLoserQuote || (sameSlot && req.verificationBadge.startsWith("Conflict")))
      ) {
        return {
          ...req,
          status: "unclear",
          supersededByConflictId: conflictId,
          verificationBadge: `Superseded by ${winner.sourceName}`,
        };
      }

      return req;
    }
  );

  // If no requirement matched the winning quote (e.g. model-only conflict), ensure winner is captured
  const slotToCheck = target.slot;
  const slotStillHasUnresolvedConflict =
    slotToCheck !== undefined &&
    updatedConflicts.some(
      (c) =>
        c.slot === slotToCheck &&
        (c.resolutionStatus ?? "unresolved") === "unresolved"
    );

  const updatedMissingSlots = brief.missingSlots.map((m) => {
    if (
      slotToCheck &&
      m.slot === slotToCheck &&
      !slotStillHasUnresolvedConflict
    ) {
      return {
        ...m,
        isResolved: true,
        userAnswer: winner.summary?.trim() || winner.quote,
        sourceId: winner.sourceId,
        sourceName: winner.sourceName,
        sourceType: winner.sourceType,
        startChar: winner.offsets?.startChar ?? null,
        endChar: winner.offsets?.endChar ?? null,
      };
    }
    return m;
  });

  const updatedDetectedSlots = { ...brief.detectedSlots };
  if (
    slotToCheck &&
    slotToCheck !== "other" &&
    winner.offsets &&
    !slotStillHasUnresolvedConflict
  ) {
    updatedDetectedSlots[slotToCheck] = {
      exactQuote: winner.quote,
      quoteSpan: {
        start: winner.offsets.startChar,
        end: winner.offsets.endChar,
      },
      verified: true,
      sourceId: winner.sourceId,
      sourceName: winner.sourceName,
      sourceType: winner.sourceType,
      startChar: winner.offsets.startChar,
      endChar: winner.offsets.endChar,
    };
  }

  return {
    ...brief,
    conflicts: updatedConflicts,
    requirements: updatedRequirements,
    missingSlots: updatedMissingSlots,
    detectedSlots: updatedDetectedSlots,
  };
}

/**
 * Pass 4: Checks all 7 mandatory core slots in fixed order and populates
 * `missingSlots` for any unmentioned, unverified, or non-confirmed slot.
 */
export function evaluateCompleteness(
  rawText: string,
  detectedSlots: Record<CoreSlot, string>,
  requirements: VerifiedRequirement[],
  sources?: DiscoverySource[]
): {
  missingSlots: MissingSlotItem[];
  verifiedDetectedSlots: Record<CoreSlot, VerifiedSlotDetection>;
} {
  const missingSlots: MissingSlotItem[] = [];
  const verifiedDetectedSlots = {} as Record<CoreSlot, VerifiedSlotDetection>;
  const { effectiveSources, defaultSource } = buildEffectiveSources(
    rawText,
    sources,
    "initial"
  );

  for (const slot of CORE_SLOTS) {
    const rawQuote = detectedSlots[slot] ?? "";
    const trimmed = rawQuote.trim();
    const matched =
      trimmed.length > 0
        ? findQuoteInSources(effectiveSources, rawQuote)
        : null;
    const confirmedInSlot = requirements.find(
      (req) =>
        req.slot === slot &&
        req.status === "confirmed" &&
        !req.supersededByConflictId
    );
    const quoteSpan =
      matched?.span ?? confirmedInSlot?.quoteSpan ?? null;

    const verified =
      (trimmed.length > 0 && matched !== null) ||
      Boolean(confirmedInSlot && confirmedInSlot.quoteVerified);

    const provenanceSource = matched?.source ?? (confirmedInSlot?.sourceId
      ? effectiveSources.find((s) => s.sourceId === confirmedInSlot.sourceId) ?? defaultSource
      : undefined);

    verifiedDetectedSlots[slot] = {
      exactQuote: matched ? rawQuote : (confirmedInSlot?.exactQuote ?? rawQuote),
      quoteSpan,
      verified,
      sourceId: provenanceSource?.sourceId,
      sourceName: provenanceSource?.label,
      sourceType: provenanceSource?.sourceType,
      startChar: quoteSpan?.start ?? null,
      endChar: quoteSpan?.end ?? null,
    };

    const isSlotCovered = verified && Boolean(confirmedInSlot);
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
        sourceId: relatedUnclear?.sourceId,
        sourceName: relatedUnclear?.sourceName,
        sourceType: relatedUnclear?.sourceType,
        startChar: relatedUnclear?.startChar ?? null,
        endChar: relatedUnclear?.endChar ?? null,
      });
    }
  }

  return { missingSlots, verifiedDetectedSlots };
}

function verifyCandidatePass1(
  sources: DiscoverySource[],
  defaultSource: DiscoverySource,
  candidate: RawCandidateExtraction
): VerifiedRequirement {
  const match = findQuoteInSources(
    sources,
    candidate.exactQuote,
    candidate.sourceId
  );
  const quoteSpan = match?.span ?? null;
  const resolvedSource =
    match?.source ??
    (candidate.sourceId
      ? sources.find((s) => s.sourceId === candidate.sourceId)
      : undefined) ??
    defaultSource;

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
        sourceId: resolvedSource.sourceId,
        sourceName: resolvedSource.label,
        sourceType: resolvedSource.sourceType,
        startChar: null,
        endChar: null,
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
      sourceId: resolvedSource.sourceId,
      sourceName: resolvedSource.label,
      sourceType: resolvedSource.sourceType,
      startChar: quoteSpan.start,
      endChar: quoteSpan.end,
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
    sourceId: resolvedSource.sourceId,
    sourceName: resolvedSource.label,
    sourceType: resolvedSource.sourceType,
    startChar: quoteSpan?.start ?? null,
    endChar: quoteSpan?.end ?? null,
  };
}

const EMBEDDED_AUDIENCE_PATTERNS: readonly RegExp[] = [
  /\b(?:built for|made for|designed for|used by|aimed at|targeting|serving|for)\s+(?:our\s+|the\s+)?(?:\d[\d,]*\+?\s+)?(?:staff|employees|team members|doctors|patients|customers|clients|users|admins|students|teachers|engineers|managers|leads|founders|shoppers|buyers|members|families|clinics|merchants|vendors|operators|agents|drivers|riders|distributors)(?:\s+(?:across|in|at|from)\s+[A-Z][\w-]*(?:\s*(?:,|and|&)\s*[A-Z][\w-]*)*)?/i,
  /\b\d[\d,]*\+?\s+(?:staff|employees|users|customers|patients|students|teachers|members|engineers|operators|agents|doctors|clinics|distributors)(?:\s+(?:across|in|at|from)\s+[A-Z][\w-]*(?:\s*(?:,|and|&)\s*[A-Z][\w-]*)*)?/i,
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
 * requirements or source texts when `targetUsers` was omitted.
 */
function augmentEmbeddedTargetUsers(
  sources: DiscoverySource[],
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
  const existingSlotMatch =
    existingSlotQuote.length > 0
      ? findQuoteInSources(sources, existingSlotQuote)
      : null;

  if (hasConfirmedTargetUsers && existingSlotMatch !== null) {
    return { requirements, detectedSlots };
  }

  let matchedQuote: string | null = null;
  let matchedSpan: QuoteSpan | null = null;
  let matchedSource: DiscoverySource | null = null;

  for (const req of requirements) {
    if (req.status !== "confirmed") continue;
    const candidate = extractAudienceSnippet(req.exactQuote);
    if (!candidate) continue;
    if (findDisqualifyingVagueTerm(candidate, candidate) !== null) continue;
    const match = findQuoteInSources(sources, candidate, req.sourceId);
    if (match) {
      matchedQuote = match.source.text.slice(match.span.start, match.span.end);
      matchedSpan = match.span;
      matchedSource = match.source;
      break;
    }
  }

  if (!matchedSpan) {
    for (const src of sources) {
      const candidate = extractAudienceSnippet(src.text);
      if (
        candidate &&
        findDisqualifyingVagueTerm(candidate, candidate) === null
      ) {
        const span = findQuoteSpan(src.text, candidate);
        if (span) {
          matchedQuote = src.text.slice(span.start, span.end);
          matchedSpan = span;
          matchedSource = src;
          break;
        }
      }
    }
  }

  if (!matchedQuote || !matchedSpan || !matchedSource) {
    return { requirements, detectedSlots };
  }

  const updatedDetectedSlots: Record<CoreSlot, string> = {
    ...detectedSlots,
    targetUsers: existingSlotMatch ? detectedSlots.targetUsers : matchedQuote,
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
    sourceId: matchedSource.sourceId,
    sourceName: matchedSource.label,
    sourceType: matchedSource.sourceType,
    startChar: matchedSpan.start,
    endChar: matchedSpan.end,
  };

  return {
    requirements: [...requirements, embeddedReq],
    detectedSlots: updatedDetectedSlots,
  };
}

function verifyDeliverablePass5(
  sources: DiscoverySource[],
  defaultSource: DiscoverySource,
  deliverable: RawDeliverableExtraction,
  requirements: VerifiedRequirement[],
  sourceOrigin: SourceOrigin
): DeliverableItem {
  const match = findQuoteInSources(
    sources,
    deliverable.exactQuote,
    deliverable.sourceId
  );
  const quoteSpan = match?.span ?? null;
  const resolvedSource =
    match?.source ??
    (deliverable.sourceId
      ? sources.find((s) => s.sourceId === deliverable.sourceId)
      : undefined) ??
    defaultSource;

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
      sourceId: resolvedSource.sourceId,
      sourceName: resolvedSource.label,
      sourceType: resolvedSource.sourceType,
      startChar: null,
      endChar: null,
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
      sourceId: resolvedSource.sourceId,
      sourceName: resolvedSource.label,
      sourceType: resolvedSource.sourceType,
      startChar: quoteSpan.start,
      endChar: quoteSpan.end,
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
      sourceId: resolvedSource.sourceId,
      sourceName: resolvedSource.label,
      sourceType: resolvedSource.sourceType,
      startChar: quoteSpan.start,
      endChar: quoteSpan.end,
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
    sourceId: resolvedSource.sourceId,
    sourceName: resolvedSource.label,
    sourceType: resolvedSource.sourceType,
    startChar: quoteSpan.start,
    endChar: quoteSpan.end,
  };
}

function verifyAssumption(
  sources: DiscoverySource[],
  defaultSource: DiscoverySource,
  assumption: RawAssumptionExtraction,
  sourceOrigin: SourceOrigin
): VerifiedAssumption {
  const match = findQuoteInSources(
    sources,
    assumption.exactQuote,
    assumption.sourceId
  );
  const quoteSpan = match?.span ?? null;
  const resolvedSource =
    match?.source ??
    (assumption.sourceId
      ? sources.find((s) => s.sourceId === assumption.sourceId)
      : undefined) ??
    defaultSource;

  return {
    id: assumption.id,
    statement: assumption.statement,
    exactQuote: assumption.exactQuote,
    quoteSpan,
    isQuoteVerified: quoteSpan !== null,
    verificationBadge: quoteSpan
      ? `Verified quote · chars ${quoteSpan.start}–${quoteSpan.end}`
      : "Needs confirmation",
    sourceOrigin,
    sourceId: resolvedSource.sourceId,
    sourceName: resolvedSource.label,
    sourceType: resolvedSource.sourceType,
    startChar: quoteSpan?.start ?? null,
    endChar: quoteSpan?.end ?? null,
  };
}

function markConflictingRequirements(
  requirements: VerifiedRequirement[],
  crossConflicts: CrossDocumentConflict[]
): VerifiedRequirement[] {
  if (crossConflicts.length === 0) return requirements;

  return requirements.map((req) => {
    for (const conflict of crossConflicts) {
      const matchesA =
        req.sourceId === conflict.claimA.sourceId &&
        quotesMatchLoose(req.exactQuote, conflict.claimA.quote);
      const matchesB =
        req.sourceId === conflict.claimB.sourceId &&
        quotesMatchLoose(req.exactQuote, conflict.claimB.quote);

      if (matchesA || matchesB) {
        return {
          ...req,
          status: "unclear",
          verificationBadge: `Conflict detected in ${conflict.topic}`,
          clarifyingQuestion: conflict.recommendedResolution,
        };
      }
    }
    return req;
  });
}

/**
 * Runs the multi-pass deterministic verification pipeline over the raw Gemini
 * extraction payload across one or multiple discovery sources and returns a
 * quote-grounded `VerifiedBrief`.
 */
export function verifyBrief(
  rawText: string,
  rawResponse: RawExtractionResponse,
  options?: {
    sourceOrigin?: SourceOrigin;
    sources?: DiscoverySource[];
    isOfflineDemoFallback?: boolean;
    briefId?: string;
  }
): VerifiedBrief {
  const sourceOrigin: SourceOrigin = options?.sourceOrigin ?? "initial";
  const { effectiveSources, isMultiSource, defaultSource } =
    buildEffectiveSources(rawText, options?.sources, sourceOrigin);

  const combinedRawText =
    rawText.trim().length > 0
      ? rawText
      : effectiveSources.map((s) => s.text).join("\n\n");

  // Pass 1: Per-source character-span substring matcher
  const pass1Requirements = rawResponse.candidates.map((candidate) => ({
    ...verifyCandidatePass1(effectiveSources, defaultSource, candidate),
    sourceOrigin,
  }));

  // Pass 2: Subjective buzzword & unbounded scope scanner
  const pass2Requirements = scanVagueLanguage(pass1Requirements);

  // Pass 3: Intra-slot contradiction detector
  const pass3Requirements = detectConflicts(pass2Requirements);

  // Cross-source reconciliation across distinct discovery documents
  const crossConflicts = isMultiSource
    ? reconcileCrossSourceConflicts(
        effectiveSources,
        pass3Requirements,
        rawResponse.conflicts ?? []
      )
    : [];

  const conflictMarkedRequirements = markConflictingRequirements(
    pass3Requirements,
    crossConflicts
  );

  // Dual-tag embedded Target Users / Audience when mentioned inline
  const augmented = augmentEmbeddedTargetUsers(
    effectiveSources,
    conflictMarkedRequirements,
    rawResponse.detectedSlots,
    sourceOrigin
  );

  // Pass 4: 7-slot completeness gate
  const { missingSlots, verifiedDetectedSlots } = evaluateCompleteness(
    combinedRawText,
    augmented.detectedSlots,
    augmented.requirements,
    effectiveSources
  );

  // Pass 5: Deliverables & assumptions verification (synced with downgrades)
  const deliverables = rawResponse.deliverablesChecklist.map((item) =>
    verifyDeliverablePass5(
      effectiveSources,
      defaultSource,
      item,
      augmented.requirements,
      sourceOrigin
    )
  );

  const assumptions: VerifiedAssumption[] = (rawResponse.assumptions ?? []).map(
    (assump) =>
      verifyAssumption(effectiveSources, defaultSource, assump, sourceOrigin)
  );

  const projectType = rawResponse.projectType ?? inferProjectType(combinedRawText);
  const rawDomainChecks = evaluateDomainChecks(
    combinedRawText,
    projectType,
    augmented.requirements
  );

  const domainChecks = rawDomainChecks.map((dc) => {
    if (!dc.evidenceQuote) return dc;
    const match = findQuoteInSources(effectiveSources, dc.evidenceQuote);
    if (!match) return dc;
    return {
      ...dc,
      sourceId: match.source.sourceId,
      sourceName: match.source.label,
      sourceType: match.source.sourceType,
      startChar: match.span.start,
      endChar: match.span.end,
    };
  });

  const resolvedTitle =
    rawResponse.projectTitle.trim() || "Untitled Project Brief";

  return {
    briefId:
      options?.briefId?.trim() ||
      (sourceOrigin === "initial"
        ? generateUniqueBriefId(resolvedTitle)
        : undefined),
    projectTitle: resolvedTitle,
    projectType,
    projectTypeOverridden: false,
    rawText: combinedRawText,
    sources: isMultiSource ? effectiveSources : options?.sources,
    requirements: augmented.requirements,
    deliverables,
    assumptions: assumptions.length > 0 ? assumptions : undefined,
    conflicts: crossConflicts,
    missingSlots,
    detectedSlots: verifiedDetectedSlots,
    domainChecks,
    modelUsed: rawResponse.modelUsed,
    isOfflineDemoFallback: options?.isOfflineDemoFallback,
    analyzedAt: new Date().toISOString(),
  };
}

export function inferSourceTypeFromLabel(
  label: string,
  text?: string
): DiscoverySourceType {
  const lower = label.toLowerCase();
  if (lower.endsWith(".eml") || lower.includes("email")) return "email";
  if (lower.endsWith(".pdf") || lower.includes("spec") || lower.includes("prd")) {
    return "spec";
  }
  if (
    lower.includes("transcript") ||
    lower.includes("call") ||
    lower.includes("meeting") ||
    (text && /\[\d{1,2}:\d{2}\b|\bSpeaker\s+\d+:/i.test(text))
  ) {
    return "transcript";
  }
  return "note";
}

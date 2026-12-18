import type {
  ComplexitySize,
  SignOffSyncState,
  VerifiedBrief,
} from "../types/brief";
import {
  computeEffortBand,
  inferDeliverableComplexity,
} from "./feasibilitySimulator";

export const SAMPLE_SCOPE_CREEP_MESSAGE =
  "Hey team! Quick ask while you're building this week — can we also add multi-currency EUR & GBP invoicing, an AI support chatbot widget on the dashboard, and automated weekly PDF report exports before next Friday? Shouldn't be too hard!";

export interface OutOfScopeAddition {
  id: string;
  title: string;
  sourceSnippet: string;
  complexity: ComplexitySize;
  estimatedMinDays: number;
  estimatedMaxDays: number;
  estimatedLikelyDays: number;
  storyPoints: number;
  heuristicTags: string[];
  reason: string;
}

export interface MatchedInScopeItem {
  clause: string;
  matchedBaselineTitle: string;
}

export interface ScopeCreepAnalysis {
  verdict: "Scope Creep Detected" | "Within Locked Scope";
  clientMessage: string;
  outOfScopeAdditions: OutOfScopeAddition[];
  matchedInScopeItems: MatchedInScopeItem[];
  totalExtraMinDays: number;
  totalExtraMaxDays: number;
  totalExtraLikelyDays: number;
  changeRequestReply: string;
  analyzedVia: "deterministic" | "hybrid-ai" | "offline-fallback";
  modelUsed?: string;
}

const STOPWORDS = new Set([
  "the",
  "a",
  "an",
  "and",
  "or",
  "to",
  "for",
  "with",
  "on",
  "in",
  "at",
  "of",
  "by",
  "from",
  "can",
  "we",
  "you",
  "also",
  "add",
  "include",
  "plus",
  "just",
  "quickly",
  "quick",
  "ask",
  "while",
  "building",
  "this",
  "week",
  "before",
  "next",
  "friday",
  "monday",
  "please",
  "team",
  "hey",
  "hi",
  "need",
  "want",
  "would",
  "like",
  "shouldnt",
  "shouldn't",
  "too",
  "hard",
  "feature",
  "features",
  "item",
  "make",
  "sure",
  "our",
  "your",
  "into",
  "new",
]);

const CHITCHAT_ONLY_PATTERN =
  /^(?:hey\b|hi\b|hello\b|thanks?\b|thank you\b|quick ask\b|shouldn'?t be too hard|not too hard|let me know|thoughts\??|cheers\b)/i;

const FEATURE_SIGNAL_PATTERN =
  /\b(add|also|build|create|include|integrate|support|export|import|chatbot|widget|currency|multi-currency|invoic(?:e|ing)|report|pdf|dashboard|sso|oauth|auth|webhook|slack|stripe|razorpay|kyc|analytics|mobile|ios|android|push|notification|api|sync|portal|role|permission|workflow|automation|crm|erp|search|filter|tracking)\b/i;

function tokenizeMeaningful(text: string): Set<string> {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/s$/, "").trim())
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));
  return new Set(tokens);
}

function cleanRequestClause(raw: string): string {
  return raw
    .replace(/^(?:hey\s+\w+[!.,]?\s*)/i, "")
    .replace(
      /^(?:quick ask while you'?re [^—–-]+[—–-]\s*)/i,
      ""
    )
    .replace(
      /^(?:can we\s+(?:also\s+)?(?:add|include|build|get)|please\s+(?:also\s+)?(?:add|include)|we\s+(?:also\s+)?need(?:\s+to\s+add)?|also\s+(?:add|include)|and\s+)/i,
      ""
    )
    .replace(/\b(?:before next \w+|by friday|asap)\b[?.!]*$/i, "")
    .replace(/^[•\-*\s]+/, "")
    .replace(/[?.!]+$/, "")
    .trim();
}

function splitMessageIntoRequestClauses(message: string): string[] {
  const normalized = message
    .replace(/\r\n?/g, "\n")
    .replace(/[—–]/g, "\n")
    .replace(/\bshouldn'?t be too hard[!.]*/gi, "");

  const roughSegments = normalized
    .split(/\n+|;|,(?=\s*(?:and\s+)?[a-z])/i)
    .flatMap((part) => part.split(/\s*,\s*|\band\s+(?=(?:an?|the|multi|auto|custom|live|real|role|pdf|ai)\b)/i));

  const cleaned: string[] = [];
  const seen = new Set<string>();

  for (const seg of roughSegments) {
    const trimmed = seg.trim();
    if (!trimmed || CHITCHAT_ONLY_PATTERN.test(trimmed)) continue;

    const candidate = cleanRequestClause(trimmed);
    if (candidate.length < 6) continue;
    if (!FEATURE_SIGNAL_PATTERN.test(trimmed) && !FEATURE_SIGNAL_PATTERN.test(candidate)) {
      continue;
    }

    const normKey = candidate.toLowerCase();
    if (seen.has(normKey)) continue;
    seen.add(normKey);
    cleaned.push(candidate);
  }

  return cleaned;
}

function computeTokenOverlap(
  candidateTokens: Set<string>,
  baselineTokens: Set<string>
): number {
  if (candidateTokens.size === 0 || baselineTokens.size === 0) return 0;
  let shared = 0;
  for (const tok of candidateTokens) {
    if (baselineTokens.has(tok)) shared++;
  }
  return shared / candidateTokens.size;
}

function buildChangeRequestReply(
  brief: VerifiedBrief,
  additions: OutOfScopeAddition[],
  totalMin: number,
  totalMax: number,
  signOffState?: SignOffSyncState | null
): string {
  const approverFirst =
    signOffState?.approvedBy?.split(/\s+/)[0] ||
    brief.requirements
      .find((r) => r.slot === "approvalOwner" && !r.supersededByConflictId)
      ?.statement.split(/\s+/)[0]
      .replace(/[^a-zA-Z]/g, "") ||
    "";

  const greeting = approverFirst ? `Hi ${approverFirst},` : "Hi team,";
  const baselineRef = signOffState?.approvedAt
    ? `our locked scope baseline approved on ${new Date(
        signOffState.approvedAt
      ).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}`
    : `our confirmed Phase 1 baseline for ${brief.projectTitle}`;

  const lines: string[] = [];
  lines.push(
    `Subject: Change Request / Phase 2 Quote for New Requests — ${brief.projectTitle}`
  );
  lines.push("");
  lines.push(greeting);
  lines.push("");
  lines.push(
    `Thanks for sending these ideas over! We checked them against ${baselineRef}, and the following ${
      additions.length === 1 ? "item falls" : "items fall"
    } outside the locked Phase 1 deliverables:`
  );
  lines.push("");

  for (const add of additions) {
    lines.push(
      `- ${add.title} [${add.complexity} · est. ${add.estimatedMinDays}–${add.estimatedMaxDays} dev-days]`
    );
  }

  lines.push("");
  lines.push(
    `Total estimated additional effort: ${totalMin}–${totalMax} dev-days.`
  );
  lines.push("");
  lines.push("To keep your current launch date protected, we recommend one of two options:");
  lines.push(
    `1. Option A (Recommended — Protect Launch Date): Keep the locked Phase 1 scope unchanged and schedule these ${
      additions.length === 1 ? "addition" : "additions"
    } as a dedicated Phase 2 Change Request right after launch.`
  );
  lines.push(
    `2. Option B (Include in Current Build): Approve the +${totalMin}–${totalMax} dev-day Change Order and extend the target launch date accordingly.`
  );
  lines.push("");
  lines.push("Let us know which option you prefer and we will proceed immediately.");
  lines.push("");
  lines.push("Best regards,");

  return lines.join("\n");
}

/**
 * Compares a mid-sprint client message against the locked v1 baseline
 * (deterministically, with optional AI-extracted candidates merged in) to flag
 * out-of-scope additions, estimate extra dev-days, and draft a Change Request reply.
 */
export function evaluateScopeCreep(
  baselineBrief: VerifiedBrief,
  clientMessage: string,
  options?: {
    aiExtractedItems?: Array<{ title: string; exactQuote: string }>;
    signOffState?: SignOffSyncState | null;
    analyzedVia?: "deterministic" | "hybrid-ai" | "offline-fallback";
    modelUsed?: string;
  }
): ScopeCreepAnalysis {
  const projectType = baselineBrief.projectType ?? "General Software";
  const baselineEntries = [
    ...baselineBrief.deliverables.map((d) => ({
      title: d.item,
      tokens: tokenizeMeaningful(`${d.item} ${d.exactQuote}`),
    })),
    ...baselineBrief.requirements
      .filter((r) => r.status === "confirmed" && !r.supersededByConflictId)
      .map((r) => ({
        title: r.statement,
        tokens: tokenizeMeaningful(`${r.statement} ${r.exactQuote}`),
      })),
  ];

  // Combine deterministic clause extraction with any AI-extracted deliverables/requirements
  const rawClauses = splitMessageIntoRequestClauses(clientMessage);
  const candidatePool: Array<{ title: string; snippet: string }> = rawClauses.map(
    (c) => ({
      title: c.charAt(0).toUpperCase() + c.slice(1),
      snippet: c,
    })
  );

  for (const aiItem of options?.aiExtractedItems ?? []) {
    const normTitle = aiItem.title.trim().toLowerCase();
    if (!normTitle) continue;
    const alreadyCovered = candidatePool.some(
      (c) =>
        c.title.toLowerCase().includes(normTitle) ||
        normTitle.includes(c.title.toLowerCase())
    );
    if (!alreadyCovered) {
      candidatePool.push({
        title: aiItem.title.trim(),
        snippet: aiItem.exactQuote || aiItem.title.trim(),
      });
    }
  }

  const outOfScopeAdditions: OutOfScopeAddition[] = [];
  const matchedInScopeItems: MatchedInScopeItem[] = [];

  candidatePool.forEach((cand, idx) => {
    const candTokens = tokenizeMeaningful(`${cand.title} ${cand.snippet}`);
    let bestOverlap = 0;
    let bestBaselineTitle = "";

    for (const base of baselineEntries) {
      const score = computeTokenOverlap(candTokens, base.tokens);
      if (score > bestOverlap) {
        bestOverlap = score;
        bestBaselineTitle = base.title;
      }
    }

    if (bestOverlap >= 0.45 && bestBaselineTitle) {
      matchedInScopeItems.push({
        clause: cand.title,
        matchedBaselineTitle: bestBaselineTitle,
      });
      return;
    }

    const { size, tags } = inferDeliverableComplexity(
      `${cand.title} ${cand.snippet}`,
      projectType
    );
    const effort = computeEffortBand(size, projectType);

    outOfScopeAdditions.push({
      id: `creep-${idx + 1}`,
      title: cand.title,
      sourceSnippet: cand.snippet,
      complexity: size,
      estimatedMinDays: effort.minDays,
      estimatedMaxDays: effort.maxDays,
      estimatedLikelyDays: effort.likelyDays,
      storyPoints: effort.storyPoints,
      heuristicTags: tags,
      reason:
        bestOverlap > 0 && bestBaselineTitle
          ? `Extends beyond locked "${bestBaselineTitle}" (new uncontracted functionality)`
          : "Not included in locked baseline deliverables or confirmed requirements",
    });
  });

  const roundHalf = (v: number) => Math.round(v * 2) / 2;
  const totalExtraMinDays = roundHalf(
    outOfScopeAdditions.reduce((s, a) => s + a.estimatedMinDays, 0)
  );
  const totalExtraMaxDays = roundHalf(
    outOfScopeAdditions.reduce((s, a) => s + a.estimatedMaxDays, 0)
  );
  const totalExtraLikelyDays = roundHalf(
    outOfScopeAdditions.reduce((s, a) => s + a.estimatedLikelyDays, 0)
  );

  const changeRequestReply =
    outOfScopeAdditions.length > 0
      ? buildChangeRequestReply(
          baselineBrief,
          outOfScopeAdditions,
          totalExtraMinDays,
          totalExtraMaxDays,
          options?.signOffState
        )
      : "";

  return {
    verdict:
      outOfScopeAdditions.length > 0
        ? "Scope Creep Detected"
        : "Within Locked Scope",
    clientMessage,
    outOfScopeAdditions,
    matchedInScopeItems,
    totalExtraMinDays,
    totalExtraMaxDays,
    totalExtraLikelyDays,
    changeRequestReply,
    analyzedVia: options?.analyzedVia ?? "deterministic",
    modelUsed: options?.modelUsed,
  };
}

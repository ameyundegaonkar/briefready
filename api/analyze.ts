import type { VercelRequest, VercelResponse } from "@vercel/node";
import { GoogleGenAI, Type, type Schema } from "@google/genai";

const CORE_SLOTS = [
  "goal",
  "deliverables",
  "targetUsers",
  "timeline",
  "budget",
  "constraints",
  "approvalOwner",
] as const;

const REQUIREMENT_SLOTS = [...CORE_SLOTS, "other"] as const;

const PROJECT_TYPES = [
  "Website",
  "Web App",
  "Mobile App",
  "Automation Tool",
  "General Software",
] as const;

const DISCOVERY_SOURCE_TYPES = ["email", "transcript", "spec", "note"] as const;

type CoreSlot = (typeof CORE_SLOTS)[number];
type RequirementSlot = (typeof REQUIREMENT_SLOTS)[number];
type ProjectType = (typeof PROJECT_TYPES)[number];
type DiscoverySourceType = (typeof DISCOVERY_SOURCE_TYPES)[number];
type ProposedStatus = "confirmed" | "unclear";

interface IncomingDiscoverySource {
  sourceId: string;
  label: string;
  sourceType: DiscoverySourceType;
  orderIndex: number;
  createdAt?: string;
  text: string;
}

interface RawCandidateExtraction {
  id: string;
  slot: RequirementSlot;
  statement: string;
  exactQuote: string;
  proposedStatus: ProposedStatus;
  clarifyingQuestion: string;
  sourceId?: string;
}

interface RawDeliverableExtraction {
  id: string;
  item: string;
  exactQuote: string;
  sourceId?: string;
}

interface RawAssumptionExtraction {
  id: string;
  statement: string;
  exactQuote: string;
  sourceId?: string;
}

interface RawConflictClaim {
  sourceId: string;
  quote: string;
}

interface RawConflictExtraction {
  id: string;
  topic: string;
  slot?: RequirementSlot;
  severity: "high" | "medium" | "low";
  claimA: RawConflictClaim;
  claimB: RawConflictClaim;
  recommendedResolution: string;
}

interface RawExtractionResponse {
  projectTitle: string;
  projectType: ProjectType;
  candidates: RawCandidateExtraction[];
  deliverablesChecklist: RawDeliverableExtraction[];
  detectedSlots: Record<CoreSlot, string>;
  assumptions: RawAssumptionExtraction[];
  conflicts: RawConflictExtraction[];
}

interface ReplyContextInput {
  projectTitle?: string;
  projectType?: string;
  openQuestions?: Array<{ slot?: string; label?: string; question?: string }>;
  existingConfirmed?: Array<{ slot?: string; statement?: string }>;
}

const MAX_TOTAL_CHARS = 100_000;
const MAX_RAW_TEXT_LENGTH = MAX_TOTAL_CHARS;
const MAX_MULTI_SOURCE_TOTAL_LENGTH = MAX_TOTAL_CHARS;
const MAX_MULTI_SOURCE_COUNT = 12;
const PER_ATTEMPT_TIMEOUT_MS = 6_000;
const LARGE_INPUT_PER_ATTEMPT_TIMEOUT_MS = 12_000;
const LARGE_INPUT_THRESHOLD_CHARS = 40_000;
const SERVER_CACHE_MAX_ENTRIES = 64;

interface ModelErrorEntry {
  model: string;
  attempt: number;
  status: number | null;
  error: string;
}

const serverResponseCache = new Map<
  string,
  {
    payload: RawExtractionResponse & {
      modelUsed: string;
      modelErrors?: ModelErrorEntry[];
    };
    cachedAt: number;
  }
>();

function hashCacheInput(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${input.length}:${(h >>> 0).toString(36)}`;
}

function getServerCachedResponse(
  key: string
):
  | (RawExtractionResponse & {
      modelUsed: string;
      modelErrors?: ModelErrorEntry[];
    })
  | null {
  const hit = serverResponseCache.get(key);
  if (!hit) return null;
  const p = hit.payload;
  if (
    !p ||
    typeof p.projectTitle !== "string" ||
    !Array.isArray(p.candidates) ||
    !Array.isArray(p.deliverablesChecklist) ||
    !isRecord(p.detectedSlots)
  ) {
    serverResponseCache.delete(key);
    return null;
  }
  // Move to end for simple LRU refresh (1 hour TTL)
  if (Date.now() - hit.cachedAt > 3_600_000) {
    serverResponseCache.delete(key);
    return null;
  }
  serverResponseCache.delete(key);
  serverResponseCache.set(key, hit);
  return hit.payload;
}

function setServerCachedResponse(
  key: string,
  payload: RawExtractionResponse & { modelUsed: string }
): void {
  if (serverResponseCache.size >= SERVER_CACHE_MAX_ENTRIES) {
    const oldestKey = serverResponseCache.keys().next().value;
    if (oldestKey) serverResponseCache.delete(oldestKey);
  }
  serverResponseCache.set(key, { payload, cachedAt: Date.now() });
}

export const DEFAULT_GEMINI_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.0-flash",
] as const;

export function buildModelFallbackChain(
  configuredModel = process.env.GEMINI_MODEL
): string[] {
  const custom = typeof configuredModel === "string" ? configuredModel.trim() : "";
  const rawList = custom
    ? [custom, ...DEFAULT_GEMINI_MODELS]
    : [...DEFAULT_GEMINI_MODELS];
  const seen = new Set<string>();
  const chain: string[] = [];
  for (const model of rawList) {
    if (!model || seen.has(model)) continue;
    seen.add(model);
    chain.push(model);
  }
  return chain;
}

const SYSTEM_INSTRUCTION = `You are BriefReady, a strict requirements extraction engine for messy client notes, emails, Slack threads, meeting transcripts, and specification documents.

CRITICAL GROUNDING RULES:
1. Extract ONLY explicit facts directly stated in the provided text or source documents.
2. Never infer, assume, extrapolate, or invent any unmentioned details, dates, budgets, metrics, stakeholders, or deliverables.
3. Every "exactQuote", every non-empty "detectedSlots" value, every assumption "exactQuote", and every conflict claim "quote" MUST be copied verbatim, character-for-character, from its source text (matching exact casing, punctuation, and whitespace).
4. When multiple sources are provided with "sourceId", you MUST assign each candidate, deliverable, assumption, and conflict claim the exact "sourceId" of the document containing that verbatim quote. In single-document mode without labeled sources, set "sourceId" to "src-primary".
5. Preserve ALL UTF-8 currency symbols (₹, €, £, ¥, $) verbatim in every quote, statement, and detectedSlot value. NEVER convert "₹" or any currency symbol into a bullet ("•") or placeholder.
6. Dual-tag embedded audience/users: if a sentence describes a deliverable or requirement AND also embeds explicit target users/audience (for example, "built for 320 staff across Bengaluru and Hyderabad" or "for families in South Mumbai"), you MUST ALSO populate "detectedSlots.targetUsers" with that verbatim quote AND emit a candidate with slot "targetUsers" grounded in that exact quote.
7. If a core slot (goal, deliverables, targetUsers, timeline, budget, constraints, approvalOwner) is not explicitly mentioned, its value in "detectedSlots" MUST be an empty string "".
8. Classify "projectType" strictly as one of: "Website", "Web App", "Mobile App", "Automation Tool", or "General Software" based ONLY on explicit evidence.
9. Evaluate clarity strictly: if a requirement relies on subjective, ambiguous, or unmeasurable wording (for example: "modern", "clean", "fast", "ASAP", "soon", "user-friendly", "scalable", "etc.", "nice", "intuitive", "roughly", "around", "similar to", "like ..."), you MUST set "proposedStatus" to "unclear" and write a concrete, targeted "clarifyingQuestion" that resolves the ambiguity.
10. Set "proposedStatus" to "confirmed" ONLY when the statement is specific, unambiguous, and directly supported by the verbatim quote. For confirmed items, set "clarifyingQuestion" to "".
11. Extract explicit assumptions, prerequisites, or dependencies mentioned in the text into "assumptions" with verbatim "exactQuote" and "sourceId" (or return [] if none are explicitly stated).
12. Cross-Document Conflicts: whenever multiple sources state contradictory timelines, budgets, tech stacks/integrations, onboarding flows, or scope rules, emit an item in "conflicts" identifying the "topic", "slot", "severity" ("high" | "medium" | "low"), verbatim "claimA" ({ sourceId, quote }), verbatim "claimB" ({ sourceId, quote }), and a concise "recommendedResolution". Return [] when no cross-document contradictions exist.
13. For "projectTitle", provide a concise title derived strictly from what is mentioned (or "Untitled Project Brief" if no clear subject is stated).
14. Populate "deliverablesChecklist" only with explicit tangible outputs or deliverables named in the text, each paired with its verbatim "exactQuote" and "sourceId".
15. Assign unique sequential IDs such as "req-1", "req-2", "deliv-1", "assump-1", and "conflict-1".`;

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    projectTitle: {
      type: Type.STRING,
      description:
        "Short project title derived from explicit topics in the source text.",
    },
    projectType: {
      type: Type.STRING,
      enum: [...PROJECT_TYPES],
      description: "Primary software/project category detected from source text.",
    },
    candidates: {
      type: Type.ARRAY,
      description:
        "List of extracted candidate requirements grounded verbatim in source text.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Unique identifier such as req-1, req-2.",
          },
          slot: {
            type: Type.STRING,
            enum: [...REQUIREMENT_SLOTS],
            description: "Target project brief slot for this requirement.",
          },
          statement: {
            type: Type.STRING,
            description:
              "Concise normalized statement of the explicit requirement without adding new facts.",
          },
          proposedStatus: {
            type: Type.STRING,
            enum: ["confirmed", "unclear"],
            description:
              "confirmed if concrete and unambiguous; unclear if vague, subjective, or incomplete.",
          },
          exactQuote: {
            type: Type.STRING,
            description:
              "Character-for-character verbatim substring copied from the specified sourceId.",
          },
          clarifyingQuestion: {
            type: Type.STRING,
            description:
              "Targeted question if proposedStatus is unclear; empty string if confirmed.",
          },
          sourceId: {
            type: Type.STRING,
            description:
              "The sourceId of the document containing exactQuote (or src-primary in single-doc mode).",
          },
        },
        required: [
          "id",
          "slot",
          "statement",
          "proposedStatus",
          "exactQuote",
          "clarifyingQuestion",
          "sourceId",
        ],
      },
    },
    deliverablesChecklist: {
      type: Type.ARRAY,
      description: "Explicit deliverables mentioned in the source documents.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Unique identifier such as deliv-1, deliv-2.",
          },
          item: {
            type: Type.STRING,
            description: "Explicit deliverable name or output.",
          },
          exactQuote: {
            type: Type.STRING,
            description:
              "Character-for-character verbatim substring copied from the specified sourceId.",
          },
          sourceId: {
            type: Type.STRING,
            description:
              "The sourceId of the document containing exactQuote (or src-primary in single-doc mode).",
          },
        },
        required: ["id", "item", "exactQuote", "sourceId"],
      },
    },
    assumptions: {
      type: Type.ARRAY,
      description:
        "Explicit client assumptions or prerequisites stated in the source documents.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          statement: { type: Type.STRING },
          exactQuote: { type: Type.STRING },
          sourceId: { type: Type.STRING },
        },
        required: ["id", "statement", "exactQuote", "sourceId"],
      },
    },
    conflicts: {
      type: Type.ARRAY,
      description:
        "Cross-document contradictions detected between different sources.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          topic: { type: Type.STRING },
          slot: {
            type: Type.STRING,
            enum: [...REQUIREMENT_SLOTS],
          },
          severity: {
            type: Type.STRING,
            enum: ["high", "medium", "low"],
          },
          claimA: {
            type: Type.OBJECT,
            properties: {
              sourceId: { type: Type.STRING },
              quote: { type: Type.STRING },
            },
            required: ["sourceId", "quote"],
          },
          claimB: {
            type: Type.OBJECT,
            properties: {
              sourceId: { type: Type.STRING },
              quote: { type: Type.STRING },
            },
            required: ["sourceId", "quote"],
          },
          recommendedResolution: { type: Type.STRING },
        },
        required: [
          "id",
          "topic",
          "slot",
          "severity",
          "claimA",
          "claimB",
          "recommendedResolution",
        ],
      },
    },
    detectedSlots: {
      type: Type.OBJECT,
      description:
        "Verbatim quote from the source text for each core slot, or empty string if unmentioned.",
      properties: {
        goal: { type: Type.STRING },
        deliverables: { type: Type.STRING },
        targetUsers: { type: Type.STRING },
        timeline: { type: Type.STRING },
        budget: { type: Type.STRING },
        constraints: { type: Type.STRING },
        approvalOwner: { type: Type.STRING },
      },
      required: [...CORE_SLOTS],
    },
  },
  required: [
    "projectTitle",
    "projectType",
    "candidates",
    "deliverablesChecklist",
    "assumptions",
    "conflicts",
    "detectedSlots",
  ],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRequirementSlot(value: unknown): value is RequirementSlot {
  return (
    typeof value === "string" &&
    (REQUIREMENT_SLOTS as readonly string[]).includes(value)
  );
}

function isProjectType(value: unknown): value is ProjectType {
  return (
    typeof value === "string" &&
    (PROJECT_TYPES as readonly string[]).includes(value)
  );
}

function isDiscoverySourceType(value: unknown): value is DiscoverySourceType {
  return (
    typeof value === "string" &&
    (DISCOVERY_SOURCE_TYPES as readonly string[]).includes(value)
  );
}

function isProposedStatus(value: unknown): value is ProposedStatus {
  return value === "confirmed" || value === "unclear";
}

function isConflictSeverity(value: unknown): value is "high" | "medium" | "low" {
  return value === "high" || value === "medium" || value === "low";
}

function sanitizeIncomingText(input: string): string {
  return input
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function redactSecrets(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED_KEY]")
    .replace(/([?&]key=)[^&\s"']+/gi, "$1[REDACTED_KEY]");
}

function sanitizeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : "Unknown extraction error.";
  const cleaned = redactSecrets(raw);
  const firstLine = cleaned.split(/\r?\n/)[0]?.trim() ?? "";
  if (!firstLine || /\bat\s+\S+\s+\(/.test(firstLine)) {
    return "Extraction failed due to an unexpected upstream error.";
  }
  return firstLine.slice(0, 260);
}

function extractErrorDetails(err: unknown): string {
  const parts: string[] = [];
  if (err instanceof Error && err.message) {
    parts.push(err.message);
  }
  if (isRecord(err)) {
    if (err.errorDetails !== undefined) {
      try {
        parts.push(`errorDetails=${JSON.stringify(err.errorDetails)}`);
      } catch {
        // ignore serialization issue
      }
    }
    if (err.details !== undefined) {
      try {
        parts.push(`details=${JSON.stringify(err.details)}`);
      } catch {
        // ignore serialization issue
      }
    }
    if (isRecord(err.error)) {
      try {
        parts.push(`error=${JSON.stringify(err.error)}`);
      } catch {
        // ignore serialization issue
      }
    }
  }
  const combined = redactSecrets(
    parts.filter(Boolean).join(" | ") || String(err)
  ).replace(/\s+/g, " ");
  return combined.slice(0, 600);
}

function extractErrorStatus(err: unknown): number | null {
  if (isRecord(err) && typeof err.status === "number") {
    return err.status;
  }
  if (isRecord(err) && typeof err.statusCode === "number") {
    return err.statusCode;
  }
  if (isRecord(err) && typeof err.code === "number") {
    return err.code;
  }
  const msg = err instanceof Error ? err.message : String(err);
  const match = /\b(400|404|429|503|500|502|504)\b/.exec(msg);
  return match ? Number.parseInt(match[1], 10) : null;
}

function isInvalidArgumentError(err: unknown): boolean {
  const status = extractErrorStatus(err);
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return status === 400 || msg.includes("invalid_argument");
}

function isModelNotFoundError(err: unknown): boolean {
  const status = extractErrorStatus(err);
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    status === 404 ||
    msg.includes("not_found") ||
    msg.includes("is not found") ||
    msg.includes("not supported for generatecontent")
  );
}

function isRateLimitError(err: unknown): boolean {
  const status = extractErrorStatus(err);
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    status === 429 ||
    msg.includes("resource_exhausted") ||
    msg.includes("rate limit") ||
    msg.includes("quota")
  );
}

function isTimeoutError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("model_timeout") ||
    msg.includes("timed out") ||
    msg.includes("timeout") ||
    msg.includes("aborted")
  );
}

function isFailoverEligibleError(err: unknown): boolean {
  const status = extractErrorStatus(err);
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    isModelNotFoundError(err) ||
    isRateLimitError(err) ||
    isTimeoutError(err) ||
    isInvalidArgumentError(err) ||
    status === 503 ||
    status === 502 ||
    status === 504 ||
    msg.includes("unavailable") ||
    msg.includes("overloaded")
  );
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  model: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new Error(
          `MODEL_TIMEOUT: Gemini model "${model}" exceeded ${timeoutMs}ms limit.`
        )
      );
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

function parseIncomingSources(rawSources: unknown): IncomingDiscoverySource[] {
  if (!Array.isArray(rawSources)) return [];
  const normalized: IncomingDiscoverySource[] = [];
  rawSources.forEach((entry, idx) => {
    if (!isRecord(entry)) return;
    const text =
      typeof entry.text === "string" ? sanitizeIncomingText(entry.text) : "";
    if (!text.trim()) return;
    const sourceId =
      typeof entry.sourceId === "string" && entry.sourceId.trim()
        ? entry.sourceId.trim()
        : `src-${idx + 1}`;
    const label =
      typeof entry.label === "string" && entry.label.trim()
        ? entry.label.trim()
        : `Source ${idx + 1}`;
    const sourceType: DiscoverySourceType = isDiscoverySourceType(
      entry.sourceType
    )
      ? entry.sourceType
      : "note";
    const orderIndex =
      typeof entry.orderIndex === "number" && Number.isFinite(entry.orderIndex)
        ? entry.orderIndex
        : idx;
    normalized.push({
      sourceId,
      label,
      sourceType,
      orderIndex,
      createdAt:
        typeof entry.createdAt === "string" ? entry.createdAt : undefined,
      text,
    });
  });
  return normalized.sort((a, b) => a.orderIndex - b.orderIndex);
}

function parseRequestPayload(body: unknown): {
  rawText: string | null;
  sources: IncomingDiscoverySource[];
  replyContext: ReplyContextInput | null;
} {
  let obj: unknown = body;
  if (typeof body === "string") {
    try {
      obj = JSON.parse(body);
    } catch {
      return { rawText: null, sources: [], replyContext: null };
    }
  }

  if (!isRecord(obj)) {
    return { rawText: null, sources: [], replyContext: null };
  }

  const sources = parseIncomingSources(obj.sources);
  let rawText: string | null = null;
  if (typeof obj.rawText === "string") {
    rawText = sanitizeIncomingText(obj.rawText);
  } else if (typeof obj.text === "string") {
    rawText = sanitizeIncomingText(obj.text);
  } else if (sources.length > 0) {
    rawText = sources.map((s) => s.text).join("\n\n");
  }

  const replyContext = isRecord(obj.replyContext)
    ? (obj.replyContext as ReplyContextInput)
    : null;

  return { rawText, sources, replyContext };
}

function buildUserContents(
  rawText: string,
  sources: IncomingDiscoverySource[],
  replyContext: ReplyContextInput | null
): string {
  if (replyContext) {
    const openQuestions = Array.isArray(replyContext.openQuestions)
      ? replyContext.openQuestions
          .filter((q) => isRecord(q) && typeof q.question === "string")
          .map(
            (q, idx) =>
              `${idx + 1}. [${typeof q.slot === "string" ? q.slot : "other"}] (${
                typeof q.label === "string" ? q.label : "Open Item"
              }) ${q.question}`
          )
      : [];

    const existingConfirmed = Array.isArray(replyContext.existingConfirmed)
      ? replyContext.existingConfirmed
          .filter((c) => isRecord(c) && typeof c.statement === "string")
          .map(
            (c) =>
              `- [${typeof c.slot === "string" ? c.slot : "other"}] ${c.statement}`
          )
      : [];

    return [
      `CLIENT FOLLOW-UP REPLY EXTRACTION MODE`,
      `Project: ${replyContext.projectTitle ?? "Existing Brief"} (${
        replyContext.projectType ?? "General Software"
      })`,
      ``,
      `IMPORTANT: Extract ONLY claims stated in the CLIENT REPLY TEXT below. Every exactQuote and detectedSlots value MUST be copied verbatim from the CLIENT REPLY TEXT (never copy from the context sections). Map answers to the corresponding slot (budget, timeline, deliverables, targetUsers, constraints, approvalOwner, goal).`,
      ``,
      `v1 Unresolved Questions for Context:`,
      openQuestions.length > 0 ? openQuestions.join("\n") : "(None)",
      ``,
      `v1 Existing Confirmed Items for Context:`,
      existingConfirmed.length > 0 ? existingConfirmed.join("\n") : "(None)",
      ``,
      `--- BEGIN CLIENT REPLY TEXT ---`,
      rawText,
      `--- END CLIENT REPLY TEXT ---`,
    ].join("\n");
  }

  if (sources.length > 1) {
    const blocks = sources.map(
      (src, index) =>
        [
          `=== SOURCE #${index + 1} | sourceId: "${src.sourceId}" | name: "${src.label}" | type: "${src.sourceType}" ===`,
          src.text,
          `=== END SOURCE #${index + 1} ===`,
        ].join("\n")
    );

    return [
      `MULTI-SOURCE DISCOVERY WORKSPACE MODE (${sources.length} sources)`,
      `Extract every explicit requirement, deliverable, and assumption across all sources below.`,
      `For EVERY item, set "sourceId" to the exact sourceId where its verbatim "exactQuote" appears.`,
      `Identify any contradictory timelines, budgets, tech stacks/integrations, onboarding modes, or deliverables across different sources and list them in "conflicts" with verbatim quotes from each source.`,
      ``,
      blocks.join("\n\n"),
    ].join("\n");
  }

  if (sources.length === 1) {
    const src = sources[0];
    return [
      `SINGLE SOURCE (${src.label} | sourceId: "${src.sourceId}" | type: "${src.sourceType}")`,
      `Set "sourceId" to "${src.sourceId}" on every extracted item.`,
      ``,
      src.text,
    ].join("\n");
  }

  return rawText;
}

function normalizeCandidate(
  value: unknown,
  index: number
): RawCandidateExtraction | null {
  if (!isRecord(value)) {
    return null;
  }

  const statement =
    typeof value.statement === "string" ? value.statement.trim() : "";
  if (!statement) {
    return null;
  }

  const id =
    typeof value.id === "string" && value.id.trim().length > 0
      ? value.id.trim()
      : `req-${index + 1}`;
  const slot: RequirementSlot = isRequirementSlot(value.slot)
    ? value.slot
    : "other";
  const proposedStatus: ProposedStatus = isProposedStatus(value.proposedStatus)
    ? value.proposedStatus
    : "unclear";
  const exactQuote =
    typeof value.exactQuote === "string" ? value.exactQuote : "";
  const clarifyingQuestion =
    typeof value.clarifyingQuestion === "string"
      ? value.clarifyingQuestion
      : "";
  const sourceId =
    typeof value.sourceId === "string" && value.sourceId.trim().length > 0
      ? value.sourceId.trim()
      : undefined;

  return {
    id,
    slot,
    statement,
    proposedStatus,
    exactQuote,
    clarifyingQuestion,
    sourceId,
  };
}

function normalizeDeliverable(
  value: unknown,
  index: number
): RawDeliverableExtraction | null {
  if (!isRecord(value)) {
    return null;
  }

  const item = typeof value.item === "string" ? value.item.trim() : "";
  if (!item) {
    return null;
  }

  const id =
    typeof value.id === "string" && value.id.trim().length > 0
      ? value.id.trim()
      : `deliv-${index + 1}`;
  const exactQuote =
    typeof value.exactQuote === "string" ? value.exactQuote : "";
  const sourceId =
    typeof value.sourceId === "string" && value.sourceId.trim().length > 0
      ? value.sourceId.trim()
      : undefined;

  return { id, item, exactQuote, sourceId };
}

function normalizeAssumption(
  value: unknown,
  index: number
): RawAssumptionExtraction | null {
  if (!isRecord(value)) {
    return null;
  }
  const statement =
    typeof value.statement === "string" ? value.statement.trim() : "";
  if (!statement) return null;
  const id =
    typeof value.id === "string" && value.id.trim().length > 0
      ? value.id.trim()
      : `assump-${index + 1}`;
  const exactQuote =
    typeof value.exactQuote === "string" ? value.exactQuote : "";
  const sourceId =
    typeof value.sourceId === "string" && value.sourceId.trim().length > 0
      ? value.sourceId.trim()
      : undefined;
  return { id, statement, exactQuote, sourceId };
}

function normalizeConflict(
  value: unknown,
  index: number
): RawConflictExtraction | null {
  if (!isRecord(value)) return null;
  if (!isRecord(value.claimA) || !isRecord(value.claimB)) return null;

  const quoteA =
    typeof value.claimA.quote === "string" ? value.claimA.quote : "";
  const quoteB =
    typeof value.claimB.quote === "string" ? value.claimB.quote : "";
  const sourceIdA =
    typeof value.claimA.sourceId === "string"
      ? value.claimA.sourceId.trim()
      : "";
  const sourceIdB =
    typeof value.claimB.sourceId === "string"
      ? value.claimB.sourceId.trim()
      : "";

  if (!quoteA.trim() || !quoteB.trim() || !sourceIdA || !sourceIdB) {
    return null;
  }

  const id =
    typeof value.id === "string" && value.id.trim().length > 0
      ? value.id.trim()
      : `conflict-${index + 1}`;
  const topic =
    typeof value.topic === "string" && value.topic.trim().length > 0
      ? value.topic.trim()
      : "Scope Conflict";
  const slot: RequirementSlot | undefined = isRequirementSlot(value.slot)
    ? value.slot
    : undefined;
  const severity = isConflictSeverity(value.severity)
    ? value.severity
    : "medium";
  const recommendedResolution =
    typeof value.recommendedResolution === "string" &&
    value.recommendedResolution.trim().length > 0
      ? value.recommendedResolution.trim()
      : "Confirm which source takes precedence with the client.";

  return {
    id,
    topic,
    slot,
    severity,
    claimA: { sourceId: sourceIdA, quote: quoteA },
    claimB: { sourceId: sourceIdB, quote: quoteB },
    recommendedResolution,
  };
}

function normalizeDetectedSlots(value: unknown): Record<CoreSlot, string> {
  const slots = {} as Record<CoreSlot, string>;
  const record = isRecord(value) ? value : {};
  for (const slot of CORE_SLOTS) {
    const slotValue = record[slot];
    slots[slot] = typeof slotValue === "string" ? slotValue : "";
  }
  return slots;
}

function parseAndValidateExtraction(text: string): RawExtractionResponse {
  const cleanedText = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleanedText);
  } catch {
    throw new Error("Model response was not valid JSON.");
  }

  if (!isRecord(parsed)) {
    throw new Error("Model response must be a JSON object.");
  }

  const projectTitle =
    typeof parsed.projectTitle === "string" &&
    parsed.projectTitle.trim().length > 0
      ? parsed.projectTitle.trim()
      : "Untitled Project Brief";

  const projectType: ProjectType = isProjectType(parsed.projectType)
    ? parsed.projectType
    : "General Software";

  const rawCandidates = Array.isArray(parsed.candidates)
    ? parsed.candidates
    : [];
  const rawDeliverables = Array.isArray(parsed.deliverablesChecklist)
    ? parsed.deliverablesChecklist
    : [];
  const rawAssumptions = Array.isArray(parsed.assumptions)
    ? parsed.assumptions
    : [];
  const rawConflicts = Array.isArray(parsed.conflicts) ? parsed.conflicts : [];

  return {
    projectTitle,
    projectType,
    candidates: rawCandidates
      .map(normalizeCandidate)
      .filter((item): item is RawCandidateExtraction => item !== null),
    deliverablesChecklist: rawDeliverables
      .map(normalizeDeliverable)
      .filter((item): item is RawDeliverableExtraction => item !== null),
    assumptions: rawAssumptions
      .map(normalizeAssumption)
      .filter((item): item is RawAssumptionExtraction => item !== null),
    conflicts: rawConflicts
      .map(normalizeConflict)
      .filter((item): item is RawConflictExtraction => item !== null),
    detectedSlots: normalizeDetectedSlots(parsed.detectedSlots),
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res.status(405).json({ error: "Method not allowed. Use POST." });
    }

    const { rawText, sources, replyContext } = parseRequestPayload(req.body);
    const hasMultiSources = sources.length > 0;

    if (!hasMultiSources && (rawText === null || rawText.trim().length === 0)) {
      return res.status(400).json({
        error: "Request body must include a non-empty 'rawText' string or 'sources' array.",
      });
    }

    if (sources.length > MAX_MULTI_SOURCE_COUNT) {
      return res.status(400).json({
        error: `Too many sources provided (maximum ${MAX_MULTI_SOURCE_COUNT} sources per analysis).`,
      });
    }

    if (hasMultiSources) {
      const totalChars = sources.reduce((sum, src) => sum + src.text.length, 0);
      if (totalChars > MAX_MULTI_SOURCE_TOTAL_LENGTH) {
        return res.status(400).json({
          error: `Combined sources exceed maximum length of ${MAX_MULTI_SOURCE_TOTAL_LENGTH} characters.`,
        });
      }
    } else if (rawText && rawText.length > MAX_RAW_TEXT_LENGTH) {
      return res.status(400).json({
        error: `rawText exceeds maximum length of ${MAX_RAW_TEXT_LENGTH} characters.`,
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim().length === 0) {
      return res.status(500).json({
        error: "Server configuration error: GEMINI_API_KEY is not configured.",
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const contents = buildUserContents(rawText ?? "", sources, replyContext);
    const modelChain = buildModelFallbackChain(process.env.GEMINI_MODEL);
    const cacheKey = hashCacheInput(`${modelChain[0]}::${contents}`);
    const cachedHit = getServerCachedResponse(cacheKey);
    if (cachedHit) {
      console.info(
        `[BriefReady /api/analyze] Cache hit (model=${cachedHit.modelUsed})`
      );
      return res.status(200).json({ ...cachedHit, cached: true });
    }

    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null =
      null;
    let modelUsed: string | null = null;
    let lastError: unknown = null;
    const modelErrors: ModelErrorEntry[] = [];
    const attemptTimeoutMs =
      contents.length > LARGE_INPUT_THRESHOLD_CHARS
        ? LARGE_INPUT_PER_ATTEMPT_TIMEOUT_MS
        : PER_ATTEMPT_TIMEOUT_MS;

    for (const model of modelChain) {
      const maxAttempts = 2;
      let includeResponseSchema = true;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const generateConfig: Record<string, unknown> = {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          temperature: 0.1,
        };
        if (includeResponseSchema) {
          generateConfig.responseSchema = RESPONSE_SCHEMA;
        }

        const requestPayloadMeta = {
          model,
          contentsLength: contents.length,
          configKeys: Object.keys(generateConfig),
          responseMimeType: generateConfig.responseMimeType,
          hasResponseSchema: includeResponseSchema,
          responseSchemaKeys: includeResponseSchema
            ? Object.keys(RESPONSE_SCHEMA.properties ?? {})
            : [],
          temperature: generateConfig.temperature,
        };

        try {
          response = await withTimeout(
            ai.models.generateContent({
              model,
              contents,
              config: generateConfig,
            }),
            attemptTimeoutMs,
            model
          );
          modelUsed = model;
          break;
        } catch (err) {
          lastError = err;
          const status = extractErrorStatus(err);
          const errorDetails = extractErrorDetails(err);
          const safeError = sanitizeErrorMessage(err);

          console.warn(
            "[BriefReady /api/analyze] Gemini attempt failed:",
            JSON.stringify({
              requestPayload: requestPayloadMeta,
              attempt: attempt + 1,
              maxAttempts,
              status: status ?? "unknown",
              errorBody: errorDetails,
            })
          );

          // If a model rejects responseSchema with 400 INVALID_ARGUMENT, retry once with JSON mime-type only
          if (
            includeResponseSchema &&
            isInvalidArgumentError(err) &&
            attempt < maxAttempts - 1
          ) {
            includeResponseSchema = false;
            continue;
          }

          modelErrors.push({
            model,
            attempt: attempt + 1,
            status,
            error: safeError,
          });

          // 404, 429, or persistent 400 fail over immediately to the next model in the chain
          if (
            isModelNotFoundError(err) ||
            isRateLimitError(err) ||
            isInvalidArgumentError(err)
          ) {
            break;
          }

          if (!isFailoverEligibleError(err)) {
            throw err;
          }

          if (attempt < maxAttempts - 1) {
            await new Promise((resolve) => setTimeout(resolve, 350));
          }
        }
      }
      if (response) break;
    }

    if (!response || !modelUsed) {
      console.warn(
        "[BriefReady /api/analyze] All Gemini fallback models failed:",
        JSON.stringify(modelErrors)
      );
      if (isRateLimitError(lastError)) {
        return res.status(429).json({
          error:
            "Gemini API rate limit reached across all fallback models (429). Please wait a few seconds or use Cached Snapshot (Demo Mode).",
          attemptedModels: modelChain,
          modelErrors,
        });
      }
      return res.status(503).json({
        error: `All Gemini fallback models failed (${sanitizeErrorMessage(lastError)}).`,
        attemptedModels: modelChain,
        modelErrors,
      });
    }

    const responseText = response.text;
    if (!responseText) {
      return res.status(502).json({
        error: "Extraction failed: empty response received from Gemini.",
        modelUsed,
        modelErrors,
      });
    }

    const validated = parseAndValidateExtraction(responseText);
    const resultPayload = {
      ...validated,
      modelUsed,
      ...(modelErrors.length > 0 ? { modelErrors } : {}),
    };
    setServerCachedResponse(cacheKey, resultPayload);

    if (modelErrors.length > 0) {
      console.info(
        `[BriefReady /api/analyze] Succeeded with model=${modelUsed} after ${modelErrors.length} prior failure(s)`
      );
    } else {
      console.info(`[BriefReady /api/analyze] Succeeded with model=${modelUsed}`);
    }
    return res.status(200).json(resultPayload);
  } catch (error) {
    if (isRateLimitError(error)) {
      return res.status(429).json({
        error:
          "Gemini API rate limit reached (429). Please wait a few seconds and retry, or try a built-in sample brief.",
      });
    }
    return res.status(500).json({
      error: `Failed to analyze brief: ${sanitizeErrorMessage(error)}`,
    });
  }
}

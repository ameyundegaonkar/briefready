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

type CoreSlot = (typeof CORE_SLOTS)[number];
type RequirementSlot = (typeof REQUIREMENT_SLOTS)[number];
type ProjectType = (typeof PROJECT_TYPES)[number];
type ProposedStatus = "confirmed" | "unclear";

interface RawCandidateExtraction {
  id: string;
  slot: RequirementSlot;
  statement: string;
  exactQuote: string;
  proposedStatus: ProposedStatus;
  clarifyingQuestion: string;
}

interface RawDeliverableExtraction {
  id: string;
  item: string;
  exactQuote: string;
}

interface RawExtractionResponse {
  projectTitle: string;
  projectType: ProjectType;
  candidates: RawCandidateExtraction[];
  deliverablesChecklist: RawDeliverableExtraction[];
  detectedSlots: Record<CoreSlot, string>;
}

interface ReplyContextInput {
  projectTitle?: string;
  projectType?: string;
  openQuestions?: Array<{ slot?: string; label?: string; question?: string }>;
  existingConfirmed?: Array<{ slot?: string; statement?: string }>;
}

const MAX_RAW_TEXT_LENGTH = 15000;
const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-3-flash-preview",
] as const;

const SYSTEM_INSTRUCTION = `You are BriefReady, a strict requirements extraction engine for messy client notes, emails, Slack threads, and meeting transcripts.

CRITICAL GROUNDING RULES:
1. Extract ONLY explicit facts directly stated in the provided rawText.
2. Never infer, assume, extrapolate, or invent any unmentioned details, dates, budgets, metrics, stakeholders, or deliverables.
3. Every "exactQuote" field and every non-empty "detectedSlots" value MUST be copied verbatim, character-for-character, from rawText (matching exact casing, punctuation, and whitespace).
4. Preserve ALL UTF-8 currency symbols (₹, €, £, ¥, $) verbatim in every "exactQuote", "statement", and "detectedSlots" value. NEVER convert "₹" or any currency symbol into a bullet ("•") or placeholder.
5. Dual-tag embedded audience/users: if a sentence describes a deliverable or requirement AND also embeds explicit target users/audience (for example, "built for 320 staff across Bengaluru and Hyderabad" or "for families in South Mumbai"), you MUST ALSO populate "detectedSlots.targetUsers" with that verbatim quote AND emit a candidate with slot "targetUsers" grounded in that exact quote.
6. If a core slot (goal, deliverables, targetUsers, timeline, budget, constraints, approvalOwner) is not explicitly mentioned in rawText, its value in "detectedSlots" MUST be an empty string "".
7. Classify "projectType" strictly as one of: "Website", "Web App", "Mobile App", "Automation Tool", or "General Software" based ONLY on explicit evidence in rawText.
8. Evaluate clarity strictly: if a requirement relies on subjective, ambiguous, or unmeasurable wording (for example: "modern", "clean", "fast", "ASAP", "soon", "user-friendly", "scalable", "etc.", "nice", "intuitive", "roughly", "around", "similar to", "like ..."), you MUST set "proposedStatus" to "unclear" and write a concrete, targeted "clarifyingQuestion" that resolves the ambiguity.
9. Set "proposedStatus" to "confirmed" ONLY when the statement is specific, unambiguous, and directly supported by the verbatim quote. For confirmed items, set "clarifyingQuestion" to "".
10. For "projectTitle", provide a concise title derived strictly from what is mentioned in rawText (or "Untitled Project Brief" if no clear subject is stated).
11. Populate "deliverablesChecklist" only with explicit tangible outputs or deliverables named in rawText, each paired with its verbatim "exactQuote".
12. Assign unique sequential IDs such as "req-1", "req-2" for candidates and "deliv-1", "deliv-2" for deliverablesChecklist.`;

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    projectTitle: {
      type: Type.STRING,
      description:
        "Short project title derived from explicit topics in rawText.",
    },
    projectType: {
      type: Type.STRING,
      format: "enum",
      enum: [...PROJECT_TYPES],
      description: "Primary software/project category detected from rawText.",
    },
    candidates: {
      type: Type.ARRAY,
      description:
        "List of extracted candidate requirements grounded verbatim in rawText.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Unique identifier such as req-1, req-2.",
          },
          slot: {
            type: Type.STRING,
            format: "enum",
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
            format: "enum",
            enum: ["confirmed", "unclear"],
            description:
              "confirmed if concrete and unambiguous; unclear if vague, subjective, or incomplete.",
          },
          exactQuote: {
            type: Type.STRING,
            description:
              "Character-for-character verbatim substring copied from rawText.",
          },
          clarifyingQuestion: {
            type: Type.STRING,
            description:
              "Targeted question if proposedStatus is unclear; empty string if confirmed.",
          },
        },
        required: [
          "id",
          "slot",
          "statement",
          "proposedStatus",
          "exactQuote",
          "clarifyingQuestion",
        ],
      },
    },
    deliverablesChecklist: {
      type: Type.ARRAY,
      description: "Explicit deliverables mentioned in rawText.",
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
              "Character-for-character verbatim substring copied from rawText.",
          },
        },
        required: ["id", "item", "exactQuote"],
      },
    },
    detectedSlots: {
      type: Type.OBJECT,
      description:
        "Verbatim quote from rawText for each core slot, or empty string if unmentioned.",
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

function isProposedStatus(value: unknown): value is ProposedStatus {
  return value === "confirmed" || value === "unclear";
}

function sanitizeIncomingText(input: string): string {
  return input
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function sanitizeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : "Unknown extraction error.";
  const firstLine = raw.split(/\r?\n/)[0]?.trim() ?? "";
  if (!firstLine || /\bat\s+\S+\s+\(/.test(firstLine)) {
    return "Extraction failed due to an unexpected upstream error.";
  }
  return firstLine.slice(0, 220);
}

function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.toLowerCase().includes("rate limit") ||
    msg.toLowerCase().includes("quota")
  );
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    isRateLimitError(err) ||
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.toLowerCase().includes("overloaded")
  );
}

function parseRequestPayload(body: unknown): {
  rawText: string | null;
  replyContext: ReplyContextInput | null;
} {
  let obj: unknown = body;
  if (typeof body === "string") {
    try {
      obj = JSON.parse(body);
    } catch {
      return { rawText: null, replyContext: null };
    }
  }

  if (!isRecord(obj)) {
    return { rawText: null, replyContext: null };
  }

  let rawText: string | null = null;
  if (typeof obj.rawText === "string") {
    rawText = sanitizeIncomingText(obj.rawText);
  } else if (typeof obj.text === "string") {
    rawText = sanitizeIncomingText(obj.text);
  }

  const replyContext = isRecord(obj.replyContext)
    ? (obj.replyContext as ReplyContextInput)
    : null;

  return { rawText, replyContext };
}

function buildUserContents(
  rawText: string,
  replyContext: ReplyContextInput | null
): string {
  if (!replyContext) {
    return rawText;
  }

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

  return {
    id,
    slot,
    statement,
    proposedStatus,
    exactQuote,
    clarifyingQuestion,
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

  return { id, item, exactQuote };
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
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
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

  return {
    projectTitle,
    projectType,
    candidates: rawCandidates
      .map(normalizeCandidate)
      .filter((item): item is RawCandidateExtraction => item !== null),
    deliverablesChecklist: rawDeliverables
      .map(normalizeDeliverable)
      .filter((item): item is RawDeliverableExtraction => item !== null),
    detectedSlots: normalizeDetectedSlots(parsed.detectedSlots),
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res.status(405).json({ error: "Method not allowed. Use POST." });
    }

    const { rawText, replyContext } = parseRequestPayload(req.body);
    if (rawText === null || rawText.trim().length === 0) {
      return res.status(400).json({
        error: "Request body must include a non-empty 'rawText' string.",
      });
    }

    if (rawText.length > MAX_RAW_TEXT_LENGTH) {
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
    const contents = buildUserContents(rawText, replyContext);
    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null =
      null;
    let lastError: unknown = null;

    for (const model of GEMINI_MODELS) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          response = await ai.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
              responseMimeType: "application/json",
              responseSchema: RESPONSE_SCHEMA,
              temperature: 0.1,
            },
          });
          break;
        } catch (err) {
          lastError = err;
          if (!isTransientError(err)) {
            throw err;
          }
          if (attempt < 2) {
            const backoffMs = 600 * Math.pow(2, attempt);
            await new Promise((resolve) => setTimeout(resolve, backoffMs));
          }
        }
      }
      if (response) break;
    }

    if (!response) {
      if (isRateLimitError(lastError)) {
        return res.status(429).json({
          error:
            "Gemini API rate limit reached (429). Please wait a few seconds and retry, or try a built-in sample brief.",
        });
      }
      throw (
        lastError ??
        new Error("All Gemini fallback models are temporarily busy.")
      );
    }

    const responseText = response.text;
    if (!responseText) {
      return res.status(502).json({
        error: "Extraction failed: empty response received from Gemini.",
      });
    }

    const validated = parseAndValidateExtraction(responseText);
    return res.status(200).json(validated);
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

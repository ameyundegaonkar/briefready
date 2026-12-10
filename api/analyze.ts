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

type CoreSlot = (typeof CORE_SLOTS)[number];
type RequirementSlot = (typeof REQUIREMENT_SLOTS)[number];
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
  candidates: RawCandidateExtraction[];
  deliverablesChecklist: RawDeliverableExtraction[];
  detectedSlots: Record<CoreSlot, string>;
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
4. If a core slot (goal, deliverables, targetUsers, timeline, budget, constraints, approvalOwner) is not explicitly mentioned in rawText, its value in "detectedSlots" MUST be an empty string "".
5. Evaluate clarity strictly: if a requirement relies on subjective, ambiguous, or unmeasurable wording (for example: "modern", "clean", "fast", "ASAP", "soon", "user-friendly", "scalable", "etc.", "nice", "intuitive", "roughly", "around"), you MUST set "proposedStatus" to "unclear" and write a concrete, targeted "clarifyingQuestion" that resolves the ambiguity.
6. Set "proposedStatus" to "confirmed" ONLY when the statement is specific, unambiguous, and directly supported by the verbatim quote. For confirmed items, set "clarifyingQuestion" to "".
7. For "projectTitle", provide a concise title derived strictly from what is mentioned in rawText (or "Untitled Project Brief" if no clear subject is stated).
8. Populate "deliverablesChecklist" only with explicit tangible outputs or deliverables named in rawText, each paired with its verbatim "exactQuote".
9. Assign unique sequential IDs such as "req-1", "req-2" for candidates and "deliv-1", "deliv-2" for deliverablesChecklist.`;

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    projectTitle: {
      type: Type.STRING,
      description:
        "Short project title derived from explicit topics in rawText.",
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

function isProposedStatus(value: unknown): value is ProposedStatus {
  return value === "confirmed" || value === "unclear";
}

function sanitizeIncomingText(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function sanitizeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : "Unknown extraction error.";
  const firstLine = raw.split(/\r?\n/)[0]?.trim() ?? "";
  if (!firstLine || /\bat\s+\S+\s+\(/.test(firstLine)) {
    return "Extraction failed due to an unexpected upstream error.";
  }
  return firstLine.slice(0, 220);
}

function parseRawTextBody(body: unknown): string | null {
  if (typeof body === "string") {
    try {
      const parsed: unknown = JSON.parse(body);
      if (isRecord(parsed)) {
        if (typeof parsed.rawText === "string") {
          return sanitizeIncomingText(parsed.rawText);
        }
        if (typeof parsed.text === "string") {
          return sanitizeIncomingText(parsed.text);
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  if (isRecord(body)) {
    if (typeof body.rawText === "string") {
      return sanitizeIncomingText(body.rawText);
    }
    if (typeof body.text === "string") {
      return sanitizeIncomingText(body.text);
    }
  }

  return null;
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
  const exactQuote = typeof value.exactQuote === "string" ? value.exactQuote : "";
  const clarifyingQuestion =
    typeof value.clarifyingQuestion === "string" ? value.clarifyingQuestion : "";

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
  const exactQuote = typeof value.exactQuote === "string" ? value.exactQuote : "";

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

  const rawCandidates = Array.isArray(parsed.candidates) ? parsed.candidates : [];
  const rawDeliverables = Array.isArray(parsed.deliverablesChecklist)
    ? parsed.deliverablesChecklist
    : [];

  return {
    projectTitle,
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

    const rawText = parseRawTextBody(req.body);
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
    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null =
      null;
    let lastError: unknown = null;

    for (const model of GEMINI_MODELS) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          response = await ai.models.generateContent({
            model,
            contents: rawText,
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
          const msg = err instanceof Error ? err.message : String(err);
          const isTransient =
            msg.includes("503") ||
            msg.includes("UNAVAILABLE") ||
            msg.includes("429") ||
            msg.includes("overloaded");
          if (!isTransient) throw err;
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 800));
          }
        }
      }
      if (response) break;
    }

    if (!response) {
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
    return res.status(500).json({
      error: `Failed to analyze brief: ${sanitizeErrorMessage(error)}`,
    });
  }
}

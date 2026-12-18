import type { VercelRequest, VercelResponse } from "@vercel/node";

interface SignOffSyncRecord {
  briefId: string;
  approved: boolean;
  approvedBy: string;
  approvedRole?: string;
  approvedAt: string;
  checkedDeliverableIds: string[];
  clientNotes: string;
  lockedBaseline?: Record<string, unknown>;
  updatedAt: string;
}

// In-memory fallback store when Redis/KV env vars are absent in local dev
const memoryStore = new Map<string, SignOffSyncRecord>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getKvConfig(): { url: string; token: string } | null {
  const kvUrl =
    process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL ?? "";
  const kvToken =
    process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? "";

  if (kvUrl.trim() && kvToken.trim()) {
    return {
      url: kvUrl.trim().replace(/\/+$/, ""),
      token: kvToken.trim(),
    };
  }
  return null;
}

function buildKvKey(briefId: string): string {
  const safe = briefId.trim().replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 96);
  return `signoff:${safe}`;
}

const SIGNOFF_TTL_SECONDS = 604800; // 7 days

async function kvGet(briefId: string): Promise<SignOffSyncRecord | null> {
  const cfg = getKvConfig();
  if (!cfg) {
    return memoryStore.get(briefId) ?? null;
  }

  const key = encodeURIComponent(buildKvKey(briefId));
  const resp = await fetch(`${cfg.url}/get/${key}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
    },
  });

  if (!resp.ok) {
    throw new Error(`KV read failed (HTTP ${resp.status})`);
  }

  const data = (await resp.json()) as { result?: unknown };
  if (typeof data.result !== "string" || !data.result) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(data.result);
    return isRecord(parsed) ? (parsed as unknown as SignOffSyncRecord) : null;
  } catch {
    return null;
  }
}

async function kvSet(briefId: string, record: SignOffSyncRecord): Promise<void> {
  const cfg = getKvConfig();
  if (!cfg) {
    memoryStore.set(briefId, record);
    return;
  }

  const key = buildKvKey(briefId);
  // Store strictly under signoff:${briefId} with a 7-day TTL (ex: 604800)
  const resp = await fetch(`${cfg.url}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      "SET",
      key,
      JSON.stringify(record),
      "EX",
      SIGNOFF_TTL_SECONDS,
    ]),
  });

  if (!resp.ok) {
    throw new Error(`KV write failed (HTTP ${resp.status})`);
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const hasKv = getKvConfig() !== null;

  try {
    if (req.method === "GET") {
      const rawId = req.query?.briefId;
      const briefId =
        typeof rawId === "string"
          ? rawId.trim()
          : Array.isArray(rawId)
            ? rawId[0]?.trim()
            : "";

      if (!briefId || briefId.length > 160) {
        return res.status(400).json({
          error: "Valid query parameter 'briefId' is required.",
        });
      }

      const state = await kvGet(briefId);
      return res.status(200).json({
        briefId,
        state,
        storage: hasKv ? "upstash-redis" : "memory-fallback",
      });
    }

    if (req.method === "POST") {
      let body: unknown = req.body;
      if (typeof body === "string") {
        try {
          body = JSON.parse(body);
        } catch {
          return res.status(400).json({ error: "Invalid JSON body." });
        }
      }

      if (!isRecord(body)) {
        return res.status(400).json({ error: "Request body must be an object." });
      }

      const briefId =
        typeof body.briefId === "string" ? body.briefId.trim() : "";
      if (!briefId || briefId.length > 160) {
        return res.status(400).json({ error: "Valid 'briefId' is required." });
      }

      const record: SignOffSyncRecord = {
        briefId,
        approved: Boolean(body.approved),
        approvedBy:
          typeof body.approvedBy === "string" ? body.approvedBy.trim() : "",
        approvedRole:
          typeof body.approvedRole === "string" && body.approvedRole.trim()
            ? body.approvedRole.trim()
            : undefined,
        approvedAt:
          typeof body.approvedAt === "string" && body.approvedAt.trim()
            ? body.approvedAt.trim()
            : new Date().toISOString(),
        checkedDeliverableIds: Array.isArray(body.checkedDeliverableIds)
          ? body.checkedDeliverableIds.filter(
              (id): id is string => typeof id === "string"
            )
          : [],
        clientNotes:
          typeof body.clientNotes === "string"
            ? body.clientNotes.slice(0, 4000)
            : "",
        lockedBaseline: isRecord(body.lockedBaseline)
          ? body.lockedBaseline
          : undefined,
        updatedAt: new Date().toISOString(),
      };

      await kvSet(briefId, record);

      return res.status(200).json({
        ok: true,
        state: record,
        storage: hasKv ? "upstash-redis" : "memory-fallback",
      });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed. Use GET or POST." });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to process sign-off request.";
    return res.status(500).json({ error: message });
  }
}

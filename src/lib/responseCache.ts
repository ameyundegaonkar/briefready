import type {
  DiscoverySource,
  RawExtractionResponse,
  VerifiedBrief,
} from "../types/brief";
import { sanitizeVerifiedBrief } from "./briefSanitizer";

const SESSION_CACHE_PREFIX = "briefready_analysis_cache_v1_";
const MAX_MEMORY_ENTRIES = 40;

const memoryBriefCache = new Map<string, VerifiedBrief>();
const memoryRawCache = new Map<string, RawExtractionResponse>();

export function computeFastInputHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${input.length}_${(hash >>> 0).toString(36)}`;
}

export function buildAnalysisCacheKey(
  rawText: string,
  sources: DiscoverySource[] = []
): string {
  if (sources.length > 0) {
    const serialized = sources
      .map((s) => `${s.sourceType}:${s.label}:${s.text.trim()}`)
      .join("\n---\n");
    return `multi_${computeFastInputHash(serialized)}`;
  }
  return `single_${computeFastInputHash(rawText.trim())}`;
}

export function getCachedClientBrief(key: string): VerifiedBrief | null {
  const mem = memoryBriefCache.get(key);
  if (mem) {
    const validatedMem = sanitizeVerifiedBrief(mem);
    if (validatedMem) {
      return validatedMem;
    }
    memoryBriefCache.delete(key);
  }

  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      const storageKey = `${SESSION_CACHE_PREFIX}${key}`;
      const raw = window.sessionStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      const sanitized = sanitizeVerifiedBrief(parsed);
      if (sanitized) {
        memoryBriefCache.set(key, sanitized);
        return sanitized;
      }
      // Auto-discard incompatible cached entry
      window.sessionStorage.removeItem(storageKey);
    }
  } catch {
    // Ignore storage parse errors
  }

  return null;
}

export function setCachedClientBrief(key: string, brief: VerifiedBrief): void {
  if (memoryBriefCache.size >= MAX_MEMORY_ENTRIES) {
    const oldest = memoryBriefCache.keys().next().value;
    if (oldest) memoryBriefCache.delete(oldest);
  }
  memoryBriefCache.set(key, brief);

  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.setItem(
        `${SESSION_CACHE_PREFIX}${key}`,
        JSON.stringify(brief)
      );
    }
  } catch {
    // Ignore sessionStorage quota limits
  }
}

export function getCachedRawReply(key: string): RawExtractionResponse | null {
  const mem = memoryRawCache.get(key);
  if (!mem) return null;
  if (
    typeof mem.projectTitle !== "string" ||
    !Array.isArray(mem.candidates) ||
    !Array.isArray(mem.deliverablesChecklist) ||
    typeof mem.detectedSlots !== "object" ||
    mem.detectedSlots === null
  ) {
    memoryRawCache.delete(key);
    return null;
  }
  return mem;
}

export function setCachedRawReply(
  key: string,
  raw: RawExtractionResponse
): void {
  if (memoryRawCache.size >= MAX_MEMORY_ENTRIES) {
    const oldest = memoryRawCache.keys().next().value;
    if (oldest) memoryRawCache.delete(oldest);
  }
  memoryRawCache.set(key, raw);
}

import type { SignOffSyncState } from "../types/brief";
import { sanitizeSignOffSyncState } from "./briefSanitizer";

const LOCAL_SIGNOFF_PREFIX = "briefready_signoff_sync_v1_";

function readLocalSignOffState(briefId: string): SignOffSyncState | null {
  try {
    const raw = window.localStorage.getItem(`${LOCAL_SIGNOFF_PREFIX}${briefId}`);
    if (!raw) return null;
    return sanitizeSignOffSyncState(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeLocalSignOffState(state: SignOffSyncState): void {
  try {
    window.localStorage.setItem(
      `${LOCAL_SIGNOFF_PREFIX}${state.briefId}`,
      JSON.stringify(state)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchSignOffState(
  briefId: string
): Promise<{
  state: SignOffSyncState | null;
  storage: "upstash-redis" | "memory-fallback" | "local";
}> {
  const cleanId = typeof briefId === "string" ? briefId.trim() : "";
  if (!cleanId) {
    return { state: null, storage: "local" };
  }
  const local = readLocalSignOffState(cleanId);

  try {
    const res = await fetch(
      `/api/signoff?briefId=${encodeURIComponent(cleanId)}`,
      { method: "GET" }
    );

    const contentType = res.headers.get("content-type") ?? "";
    if (!res.ok || !contentType.includes("application/json")) {
      return { state: local, storage: "local" };
    }

    const data = (await res.json()) as {
      state?: SignOffSyncState | null;
      storage?: "upstash-redis" | "memory-fallback";
    };

    const serverState = sanitizeSignOffSyncState(data.state);
    if (serverState) {
      // Pick the newer record if local cache is ahead of an ephemeral memory store
      if (
        local &&
        new Date(local.updatedAt).getTime() >
          new Date(serverState.updatedAt).getTime()
      ) {
        return { state: local, storage: "local" };
      }
      writeLocalSignOffState(serverState);
      return {
        state: serverState,
        storage: data.storage ?? "memory-fallback",
      };
    }

    return {
      state: local,
      storage: local ? "local" : data.storage ?? "memory-fallback",
    };
  } catch {
    return { state: local, storage: "local" };
  }
}

export async function saveSignOffState(
  state: SignOffSyncState
): Promise<{
  state: SignOffSyncState;
  storage: "upstash-redis" | "memory-fallback" | "local";
}> {
  const cleanId = typeof state.briefId === "string" ? state.briefId.trim() : "";
  if (!cleanId) {
    throw new Error("A unique briefId is required to save client sign-off.");
  }
  const record: SignOffSyncState = {
    ...state,
    briefId: cleanId,
    updatedAt: new Date().toISOString(),
  };

  // Always mirror locally for instant same-browser sync
  writeLocalSignOffState(record);

  try {
    const res = await fetch("/api/signoff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
    });

    const contentType = res.headers.get("content-type") ?? "";
    if (!res.ok || !contentType.includes("application/json")) {
      return { state: record, storage: "local" };
    }

    const data = (await res.json()) as {
      state?: SignOffSyncState;
      storage?: "upstash-redis" | "memory-fallback";
    };
    const saved = data.state ?? record;
    writeLocalSignOffState(saved);
    return { state: saved, storage: data.storage ?? "memory-fallback" };
  } catch {
    return { state: record, storage: "local" };
  }
}

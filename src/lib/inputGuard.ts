export const MAX_BRIEF_CHARS = 100_000;

export const LOW_SIGNAL_WARNING =
  "Not enough project context detected to extract a brief. Paste a client message, email, or call note (at least a few sentences), or try one of the sample briefs.";

export type PreflightResult =
  | { ok: true }
  | { ok: false; reason: "empty" | "too_long" | "low_signal"; message: string };

const KEYBOARD_MASH_PATTERN =
  /(?:asdf|qwer|zxcv|hjkl|yuio|bnm|fghj|rtyu|dfgh|cvbn)/i;

/**
 * Lightweight pre-flight guardrail rejecting empty, over-length, or
 * gibberish/too-short inputs before calling the backend extraction API.
 */
export function checkInputPreflight(rawText: string): PreflightResult {
  const trimmed = rawText.trim();
  if (trimmed.length === 0) {
    return { ok: false, reason: "empty", message: "" };
  }

  if (rawText.length > MAX_BRIEF_CHARS) {
    return {
      ok: false,
      reason: "too_long",
      message: `Input exceeds ${MAX_BRIEF_CHARS.toLocaleString()} characters. Trim to ${MAX_BRIEF_CHARS.toLocaleString()} chars before extracting.`,
    };
  }

  if (trimmed.length < 20) {
    return {
      ok: false,
      reason: "low_signal",
      message: LOW_SIGNAL_WARNING,
    };
  }

  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length < 4) {
    return {
      ok: false,
      reason: "low_signal",
      message: LOW_SIGNAL_WARNING,
    };
  }

  const letters = trimmed.match(/\p{L}/gu) ?? [];
  if (letters.length < 10) {
    return {
      ok: false,
      reason: "low_signal",
      message: LOW_SIGNAL_WARNING,
    };
  }

  const noSpace = trimmed.replace(/\s+/g, "");
  if (/(.)\1{5,}/.test(noSpace)) {
    return {
      ok: false,
      reason: "low_signal",
      message: LOW_SIGNAL_WARNING,
    };
  }

  const uniqueChars = new Set(noSpace.toLowerCase()).size;
  if (uniqueChars < 5) {
    return {
      ok: false,
      reason: "low_signal",
      message: LOW_SIGNAL_WARNING,
    };
  }

  const latinWords = words
    .map((w) => w.replace(/[^a-zA-Z]/g, ""))
    .filter((w) => w.length >= 4);

  if (latinWords.length > 0) {
    const gibberishCount = latinWords.filter(
      (w) => KEYBOARD_MASH_PATTERN.test(w) || !/[aeiouy]/i.test(w)
    ).length;
    if (gibberishCount / latinWords.length >= 0.75) {
      return {
        ok: false,
        reason: "low_signal",
        message: LOW_SIGNAL_WARNING,
      };
    }
  }

  return { ok: true };
}

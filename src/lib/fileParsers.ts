import type { DiscoverySourceType } from "../types/brief";

export type SupportedFileType = "txt" | "eml" | "pdf";

export interface ParsedBriefFile {
  text: string;
  fileName: string;
  fileType: SupportedFileType;
  inferredSourceType: DiscoverySourceType;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function normalizeLineEndings(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

export function normalizePdfLigatures(text: string): string {
  return text
    .replace(/\uFB03/g, "ffi")
    .replace(/\uFB04/g, "ffl")
    .replace(/\uFB00/g, "ff")
    .replace(/\uFB01/g, "fi")
    .replace(/\uFB02/g, "fl");
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === "string" ? reader.result : "");
    };
    reader.onerror = () => {
      reject(new Error(`Unable to read "${file.name}".`));
    };
    reader.readAsText(file);
  });
}

function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
      } else {
        reject(new Error(`Unable to read binary data from "${file.name}".`));
      }
    };
    reader.onerror = () => {
      reject(new Error(`Unable to read "${file.name}".`));
    };
    reader.readAsArrayBuffer(file);
  });
}

function decodeQuotedPrintable(input: string): string {
  return input
    .replace(/=\r?\n/g, "")
    .replace(/=([0-9A-Fa-f]{2})/g, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16))
    );
}

function decodeBase64Utf8(input: string): string {
  try {
    const cleaned = input.replace(/\s+/g, "");
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  } catch {
    return input;
  }
}

function decodeMimeBody(
  rawBody: string,
  transferEncoding: string
): string {
  const encoding = transferEncoding.toLowerCase().trim();
  if (encoding.includes("quoted-printable")) {
    return decodeQuotedPrintable(rawBody);
  }
  if (encoding.includes("base64")) {
    return decodeBase64Utf8(rawBody);
  }
  return rawBody;
}

function stripHtmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<(?:br|\/p|\/div|\/li|\/tr|\/h[1-6])\s*\/?>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "- ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function parseHeaders(headerBlock: string): Record<string, string> {
  const unfolded = headerBlock.replace(/\r?\n[ \t]+/g, " ");
  const headers: Record<string, string> = {};
  for (const line of unfolded.split(/\r?\n/)) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim().toLowerCase();
    const val = line.slice(colonIdx + 1).trim();
    if (key && !headers[key]) {
      headers[key] = val;
    }
  }
  return headers;
}

function extractBoundary(contentType: string): string | null {
  const match = /boundary\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(contentType);
  return match ? (match[1] ?? match[2] ?? null) : null;
}

function extractBodyFromMimeEntity(rawEntity: string): string {
  const normalized = rawEntity.replace(/\r\n/g, "\n");
  const sepIdx = normalized.indexOf("\n\n");
  if (sepIdx === -1) {
    return normalized.trim();
  }

  const headerBlock = normalized.slice(0, sepIdx);
  const bodyBlock = normalized.slice(sepIdx + 2);
  const headers = parseHeaders(headerBlock);
  const contentType = (headers["content-type"] ?? "text/plain").toLowerCase();
  const transferEncoding = headers["content-transfer-encoding"] ?? "";

  if (contentType.includes("multipart/")) {
    const boundary = extractBoundary(headers["content-type"] ?? "");
    if (boundary) {
      const escapedBoundary = boundary.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const parts = bodyBlock.split(new RegExp(`--${escapedBoundary}(?:--)?\\n?`));

      let htmlFallback = "";
      for (const part of parts) {
        const trimmed = part.trim();
        if (!trimmed || trimmed === "--") continue;
        const partSep = trimmed.indexOf("\n\n");
        const partHeader = partSep !== -1 ? trimmed.slice(0, partSep) : "";
        const partHeaders = parseHeaders(partHeader);
        const partCt = (partHeaders["content-type"] ?? "text/plain").toLowerCase();

        if (partCt.includes("multipart/")) {
          const nested = extractBodyFromMimeEntity(trimmed);
          if (nested) return nested;
        } else if (partCt.includes("text/plain")) {
          const plain = extractBodyFromMimeEntity(trimmed);
          if (plain) return plain;
        } else if (partCt.includes("text/html") && !htmlFallback) {
          htmlFallback = extractBodyFromMimeEntity(trimmed);
        }
      }
      if (htmlFallback) return htmlFallback;
    }
  }

  const decoded = decodeMimeBody(bodyBlock, transferEncoding);
  if (contentType.includes("text/html")) {
    return stripHtmlToPlainText(decoded);
  }
  return decoded.trim();
}

export async function parseTxtFile(file: File): Promise<string> {
  const raw = await readFileAsText(file);
  return normalizeLineEndings(raw);
}

export function parseEmlContent(rawInput: string): string {
  const raw = normalizeLineEndings(rawInput);
  const sepIdx = raw.indexOf("\n\n");
  const headerBlock = sepIdx !== -1 ? raw.slice(0, sepIdx) : raw;
  const headers = parseHeaders(headerBlock);

  const metaLines: string[] = [];
  if (headers.subject) metaLines.push(`Subject: ${headers.subject}`);
  if (headers.from) metaLines.push(`From: ${headers.from}`);
  if (headers.date) metaLines.push(`Date: ${headers.date}`);

  const body = extractBodyFromMimeEntity(raw);
  if (metaLines.length === 0) {
    return normalizeLineEndings(body);
  }
  return normalizeLineEndings(`${metaLines.join("\n")}\n\n${body}`);
}

export async function parseEmlFile(file: File): Promise<string> {
  const raw = await readFileAsText(file);
  return parseEmlContent(raw);
}

export async function parsePdfFile(file: File): Promise<string> {
  const [{ GlobalWorkerOptions, getDocument }, { default: pdfWorkerUrl }, buffer] =
    await Promise.all([
      import("pdfjs-dist"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
      readFileAsArrayBuffer(file),
    ]);

  GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  const loadingTask = getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const pageTexts: string[] = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = "";
    let lastY: number | null = null;

    for (const item of content.items) {
      if (!("str" in item)) continue;
      const textItem = item as { str: string; transform?: number[]; hasEOL?: boolean };
      const y = textItem.transform?.[5] ?? null;

      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        if (currentLine.trim()) {
          lines.push(currentLine.trim());
        }
        currentLine = textItem.str;
      } else {
        currentLine =
          currentLine && textItem.str && !currentLine.endsWith(" ") && !textItem.str.startsWith(" ")
            ? `${currentLine} ${textItem.str}`
            : `${currentLine}${textItem.str}`;
      }

      if (textItem.hasEOL) {
        if (currentLine.trim()) {
          lines.push(currentLine.trim());
        }
        currentLine = "";
        lastY = null;
      } else if (y !== null) {
        lastY = y;
      }
    }

    if (currentLine.trim()) {
      lines.push(currentLine.trim());
    }

    const pageStr = lines.join("\n").trim();
    if (pageStr) {
      pageTexts.push(pageStr);
    }
  }

  return normalizePdfLigatures(normalizeLineEndings(pageTexts.join("\n\n")));
}

export function inferSourceTypeFromFile(
  fileType: SupportedFileType,
  fileName: string,
  text: string
): DiscoverySourceType {
  if (fileType === "eml") return "email";
  if (fileType === "pdf") return "spec";
  const lowerName = fileName.toLowerCase();
  if (
    lowerName.includes("transcript") ||
    lowerName.includes("call") ||
    lowerName.includes("meeting") ||
    /\[\d{1,2}:\d{2}\b|\bSpeaker\s+\d+:|^(?:Priya|Arjun|Client|Founder):/im.test(
      text
    )
  ) {
    return "transcript";
  }
  if (lowerName.includes("spec") || lowerName.includes("prd")) {
    return "spec";
  }
  if (lowerName.includes("email")) {
    return "email";
  }
  return "note";
}

export async function parseBriefFile(file: File): Promise<ParsedBriefFile> {
  if (file.size === 0) {
    throw new Error(`"${file.name}" is empty (0 bytes).`);
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("File exceeds the 10 MB upload limit.");
  }

  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith(".txt")) {
    const text = await parseTxtFile(file);
    if (!text.trim()) {
      throw new Error(`"${file.name}" contains no readable text.`);
    }
    return {
      text,
      fileName: file.name,
      fileType: "txt",
      inferredSourceType: inferSourceTypeFromFile("txt", file.name, text),
    };
  }
  if (lowerName.endsWith(".eml")) {
    const text = await parseEmlFile(file);
    if (!text.trim()) {
      throw new Error(`"${file.name}" contains no readable email body text.`);
    }
    return {
      text,
      fileName: file.name,
      fileType: "eml",
      inferredSourceType: "email",
    };
  }
  if (lowerName.endsWith(".pdf")) {
    const text = await parsePdfFile(file);
    if (!text.trim()) {
      throw new Error(
        `No readable text found in "${file.name}" — it looks like a scanned or image-only PDF. Paste the text directly or upload a text-based PDF.`
      );
    }
    return {
      text,
      fileName: file.name,
      fileType: "pdf",
      inferredSourceType: "spec",
    };
  }

  throw new Error(
    "Unsupported file type. Please upload a .txt, .eml, or .pdf file."
  );
}

export async function parseBriefFiles(files: File[]): Promise<{
  parsed: ParsedBriefFile[];
  errors: Array<{ fileName: string; message: string }>;
}> {
  const results = await Promise.all(
    files.map(async (file) => {
      try {
        const result = await parseBriefFile(file);
        return { ok: true as const, result };
      } catch (err) {
        return {
          ok: false as const,
          fileName: file.name,
          message:
            err instanceof Error
              ? err.message
              : `Unable to read "${file.name}".`,
        };
      }
    })
  );

  const parsed: ParsedBriefFile[] = [];
  const errors: Array<{ fileName: string; message: string }> = [];

  for (const entry of results) {
    if (entry.ok) {
      parsed.push(entry.result);
    } else {
      errors.push({ fileName: entry.fileName, message: entry.message });
    }
  }

  return { parsed, errors };
}

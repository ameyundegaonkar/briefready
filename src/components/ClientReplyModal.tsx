import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  GitCompareArrows,
  Loader2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { normalizeLineEndings, parseBriefFile } from "../lib/fileParsers";
import {
  getRecommendedSampleReply,
  SAMPLE_CLIENT_REPLIES,
  type SampleReplyPreset,
} from "../lib/sampleCache";
import type { VerifiedBrief } from "../types/brief";

interface ClientReplyModalProps {
  isOpen: boolean;
  v1Brief: VerifiedBrief;
  isSyncing: boolean;
  error: string | null;
  onClose: () => void;
  onSubmitReply: (replyText: string) => void;
}

export function ClientReplyModal({
  isOpen,
  v1Brief,
  isSyncing,
  error,
  onClose,
  onSubmitReply,
}: ClientReplyModalProps) {
  const [replyText, setReplyText] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isPresetMenuOpen, setIsPresetMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const presetMenuRef = useRef<HTMLDivElement | null>(null);

  const recommendedPreset = getRecommendedSampleReply(v1Brief);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isPresetMenuOpen) {
          setIsPresetMenuOpen(false);
        } else if (!isSyncing) {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, isSyncing, isPresetMenuOpen, onClose]);

  useEffect(() => {
    if (!isPresetMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        presetMenuRef.current &&
        !presetMenuRef.current.contains(e.target as Node)
      ) {
        setIsPresetMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isPresetMenuOpen]);

  if (!isOpen) return null;

  const handleFile = async (file: File) => {
    setFileError(null);
    setIsParsingFile(true);
    try {
      const parsed = await parseBriefFile(file);
      setReplyText(parsed.text);
    } catch (err) {
      setFileError(
        err instanceof Error ? err.message : "Failed to parse reply file."
      );
    } finally {
      setIsParsingFile(false);
    }
  };

  const applySampleReply = (preset: SampleReplyPreset) => {
    setFileError(null);
    setReplyText(preset.replyText);
    setIsPresetMenuOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reply-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-4 print:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSyncing) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#E6E5E0] bg-white shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
        <div className="flex items-start justify-between gap-3 border-b border-[#E6E5E0] px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4 text-[#18181B]" />
              <h2
                id="reply-modal-title"
                className="text-base font-semibold tracking-tight text-[#18181B]"
              >
                Paste Client Reply (v1 → v2 Re-Sync)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Paste, upload, or load a sample follow-up reply for{" "}
              <span className="font-medium text-[#18181B]">
                {v1Brief.projectTitle}
              </span>
              . Every resolved pillar and updated item is verified against exact
              character offsets in the reply.
            </p>
          </div>
          <button
            type="button"
            disabled={isSyncing}
            onClick={onClose}
            aria-label="Close client reply modal"
            className="rounded-md p-1.5 text-[#64748B] hover:bg-[#FAF9F6] hover:text-[#18181B] disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {/* Action bar: Sample Client Reply + File Upload */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E5E0] bg-[#FAF9F6] px-3.5 py-2.5">
            <div ref={presetMenuRef} className="relative flex items-center">
              <div className="inline-flex rounded-full border border-[#E6E5E0] bg-white">
                <button
                  type="button"
                  disabled={isSyncing || isParsingFile}
                  onClick={() => applySampleReply(recommendedPreset)}
                  title={recommendedPreset.description}
                  className="inline-flex items-center gap-1.5 rounded-l-full px-3 py-1 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#64748B]" />
                  Load Sample Client Reply
                </button>
                <button
                  type="button"
                  disabled={isSyncing || isParsingFile}
                  aria-label="Choose a sample client reply preset"
                  aria-expanded={isPresetMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setIsPresetMenuOpen((open) => !open)}
                  className="inline-flex items-center rounded-r-full border-l border-[#E6E5E0] px-2 py-1 text-[#64748B] transition-colors hover:bg-[#FAF9F6] hover:text-[#18181B] disabled:opacity-50"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>

              {isPresetMenuOpen && (
                <div
                  role="menu"
                  className="absolute left-0 top-full z-20 mt-1.5 w-80 max-w-[calc(100vw-3rem)] overflow-hidden rounded-xl border border-[#E6E5E0] bg-white p-1.5 shadow-lg"
                >
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Sample Client Reply Presets
                  </div>
                  {SAMPLE_CLIENT_REPLIES.map((preset) => {
                    const isRecommended = preset.id === recommendedPreset.id;
                    const isLoaded = replyText === preset.replyText;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        role="menuitem"
                        onClick={() => applySampleReply(preset)}
                        className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                          isLoaded
                            ? "bg-[#FAF9F6] text-[#18181B]"
                            : "text-[#64748B] hover:bg-[#FAF9F6] hover:text-[#18181B]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-medium text-[#18181B]">
                              {preset.label}
                            </span>
                            {isRecommended && (
                              <span className="rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#059669]">
                                Match
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#64748B]">
                            {preset.description}
                          </p>
                        </div>
                        {isLoaded && (
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden text-[11px] text-slate-500 sm:inline">
                or upload <code className="font-mono">.txt/.eml/.pdf</code>
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.eml,.pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFile(f);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                disabled={isParsingFile || isSyncing}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E5E0] bg-white px-3 py-1 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F6] disabled:opacity-50"
              >
                {isParsingFile ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#64748B]" />
                ) : (
                  <Upload className="h-3.5 w-3.5 text-[#64748B]" />
                )}
                Upload Reply File
              </button>
            </div>
          </div>

          {(fileError || error) && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200/80 bg-[#FFF1F2] p-3 text-xs text-[#E11D48]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{fileError ?? error}</span>
            </div>
          )}

          <textarea
            rows={10}
            value={replyText}
            onChange={(e) => setReplyText(normalizeLineEndings(e.target.value))}
            placeholder={`Paste the client's reply here, or click "Load Sample Client Reply" above...`}
            className="w-full rounded-lg border border-[#E6E5E0] bg-[#FAF9F6]/60 p-3.5 text-[13px] leading-relaxed text-[#18181B] placeholder:text-[#64748B]/70 focus:border-[#18181B] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E5E0] bg-[#FAF9F6] px-5 py-3">
          <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
            {replyText.length.toLocaleString()} / 15,000 chars
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSyncing}
              onClick={onClose}
              className="rounded-full border border-[#E6E5E0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#18181B]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                isSyncing ||
                replyText.trim().length < 5 ||
                replyText.length > 15000
              }
              onClick={() => onSubmitReply(replyText)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#27272A] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
            >
              {isSyncing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Verifying Reply &amp; Syncing v2...
                </>
              ) : (
                <>
                  <GitCompareArrows className="h-3.5 w-3.5" />
                  Verify Reply &amp; Sync v2
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

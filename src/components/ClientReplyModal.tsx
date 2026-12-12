import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  GitCompareArrows,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { normalizeLineEndings, parseBriefFile } from "../lib/fileParsers";

interface ClientReplyModalProps {
  isOpen: boolean;
  projectTitle: string;
  isSyncing: boolean;
  error: string | null;
  onClose: () => void;
  onSubmitReply: (replyText: string) => void;
}

export function ClientReplyModal({
  isOpen,
  projectTitle,
  isSyncing,
  error,
  onClose,
  onSubmitReply,
}: ClientReplyModalProps) {
  const [replyText, setReplyText] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSyncing) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, isSyncing, onClose]);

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
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4 text-indigo-600" />
              <h2
                id="reply-modal-title"
                className="text-base font-bold text-slate-900"
              >
                Paste Client Reply (v1 → v2 Re-Sync)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Paste or upload the client&apos;s follow-up message for{" "}
              <span className="font-semibold text-slate-700">
                {projectTitle}
              </span>
              . Every resolved pillar and updated scope item is verified against
              exact character offsets in the reply.
            </p>
          </div>
          <button
            type="button"
            disabled={isSyncing}
            onClick={onClose}
            aria-label="Close client reply modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {/* Upload bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3.5 py-2.5">
            <span className="text-xs text-slate-600">
              Have a reply saved as <code className="font-mono">.txt</code>,{" "}
              <code className="font-mono">.eml</code>, or{" "}
              <code className="font-mono">.pdf</code>?
            </span>
            <div>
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {isParsingFile ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                ) : (
                  <Upload className="h-3.5 w-3.5 text-indigo-600" />
                )}
                Upload Reply File
              </button>
            </div>
          </div>

          {(fileError || error) && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{fileError ?? error}</span>
            </div>
          )}

          <textarea
            rows={10}
            value={replyText}
            onChange={(e) => setReplyText(normalizeLineEndings(e.target.value))}
            placeholder={`Example:\n"Approved budget is ₹45,000 fixed. Launch date is December 18, and Priya Sharma will handle final sign-off. Also please include WordPress CMS so our team can edit copy."`}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 font-mono text-xs leading-relaxed text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3">
          <span className="font-mono text-[11px] text-slate-500">
            {replyText.length.toLocaleString()} / 15,000 chars
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSyncing}
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300"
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

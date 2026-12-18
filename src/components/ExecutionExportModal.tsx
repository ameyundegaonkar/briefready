import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Github,
  Loader2,
  Terminal,
  X,
} from "lucide-react";
import {
  buildExecutionCsv,
  buildExecutionWorkItems,
  buildGhCliScript,
  createGitHubIssuesViaApi,
  type GitHubIssueCreateResult,
} from "../lib/executionExport";
import type { VerifiedBrief } from "../types/brief";

interface ExecutionExportModalProps {
  isOpen: boolean;
  brief: VerifiedBrief;
  initialTab?: ExecutionTab;
  onClose: () => void;
  onNotify: (message: string, tone?: "success" | "info" | "error") => void;
}

export type ExecutionTab = "csv" | "github";

function slugifyTitle(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "briefready-issues"
  );
}

export function ExecutionExportModal({
  isOpen,
  brief,
  initialTab = "csv",
  onClose,
  onNotify,
}: ExecutionExportModalProps) {
  const [activeTab, setActiveTab] = useState<ExecutionTab>(initialTab);
  const [ownerRepo, setOwnerRepo] = useState("");
  const [githubToken, setGithubToken] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [createdIssues, setCreatedIssues] = useState<GitHubIssueCreateResult[]>(
    []
  );
  const [apiErrors, setApiErrors] = useState<
    Array<{ title: string; message: string }>
  >([]);
  const [topError, setTopError] = useState<string | null>(null);
  const [copiedCli, setCopiedCli] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setGithubToken("");
      setTopError(null);
      setProgressText(null);
      return;
    }
    setActiveTab(initialTab);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isCreating) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isCreating, onClose, initialTab]);

  if (!isOpen) return null;

  const workItems = buildExecutionWorkItems(brief);
  const csvText = buildExecutionCsv(brief);
  const ghCliScript = buildGhCliScript(brief, ownerRepo);

  const handleDownloadCsv = () => {
    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slugifyTitle(brief.projectTitle)}-linear-jira.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify("Linear / Jira CSV downloaded");
  };

  const handleCopyCli = async () => {
    try {
      await navigator.clipboard.writeText(ghCliScript);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = ghCliScript;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedCli(true);
    window.setTimeout(() => setCopiedCli(false), 1800);
    onNotify("gh CLI commands copied");
  };

  const handleDownloadCliScript = () => {
    const blob = new Blob([ghCliScript], { type: "text/x-shellscript" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slugifyTitle(brief.projectTitle)}-create-issues.sh`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify("GitHub CLI script downloaded");
  };

  const handleCreateGitHubIssues = async () => {
    if (isCreating) return;
    setTopError(null);
    setCreatedIssues([]);
    setApiErrors([]);
    setIsCreating(true);
    try {
      const result = await createGitHubIssuesViaApi({
        ownerRepo,
        token: githubToken,
        items: workItems,
        onProgress: (done, total, title) => {
          setProgressText(
            done < total
              ? `Creating issue ${done + 1} of ${total}: ${title}`
              : `Finished (${total}/${total})`
          );
        },
      });
      setCreatedIssues(result.created);
      setApiErrors(result.errors);
      if (result.created.length > 0) {
        onNotify(
          `Created ${result.created.length} GitHub ${
            result.created.length === 1 ? "issue" : "issues"
          }`
        );
      }
    } catch (err) {
      setTopError(
        err instanceof Error ? err.message : "Failed to create GitHub issues."
      );
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="execution-export-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-2.5 backdrop-blur-xs sm:p-4 print:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isCreating) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#DCE1E7] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.12)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#DCE1E7] px-5 py-4">
          <div>
            <h2
              id="execution-export-title"
              className="text-base font-semibold tracking-tight text-[#0F172A]"
            >
              Export to Execution
            </h2>
            <p className="mt-0.5 text-xs text-[#334155]">
              Convert {workItems.length} verified{" "}
              {workItems.length === 1 ? "deliverable" : "deliverables"} (with
              Phase 1/2 split, estimates, and exact quote provenance) into
              sprint-ready tasks.
            </p>
          </div>
          <button
            type="button"
            disabled={isCreating}
            onClick={onClose}
            aria-label="Close export to execution modal"
            className="rounded-md p-1.5 text-[#64748B] hover:bg-[#F4F6F9] hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center gap-2 border-b border-[#DCE1E7] bg-[#F4F6F9]/80 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab("csv")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "csv"
                ? "bg-[#0F172A] text-white"
                : "border border-[#DCE1E7] bg-white text-[#334155] hover:text-[#0F172A]"
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Linear / Jira CSV
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("github")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "github"
                ? "bg-[#0F172A] text-white"
                : "border border-[#DCE1E7] bg-white text-[#334155] hover:text-[#0F172A]"
            }`}
          >
            <Github className="h-3.5 w-3.5" />
            GitHub Issues (CLI &amp; Direct API)
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === "csv" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DCE1E7] bg-[#F8FAFC] px-4 py-3">
                <div className="text-xs text-[#334155]">
                  Columns:{" "}
                  <span className="font-mono text-[11px] font-semibold text-[#0F172A]">
                    Title, Description, Acceptance Criteria, Priority, Phase,
                    Estimate (Days), Source Provenance
                  </span>
                </div>
                <button
                  type="button"
                  disabled={workItems.length === 0}
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Linear / Jira CSV
                </button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[#DCE1E7]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="border-b border-[#DCE1E7] bg-[#F4F6F9] text-[11px] font-semibold text-[#334155]">
                    <tr>
                      <th className="px-3 py-2">Title</th>
                      <th className="px-3 py-2">Phase</th>
                      <th className="px-3 py-2">Priority</th>
                      <th className="px-3 py-2">Estimate</th>
                      <th className="px-3 py-2">Source Provenance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE1E7]/70">
                    {workItems.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-3 py-2.5 font-medium text-[#0F172A]">
                          {item.title}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              item.phase === "Phase 1 (MVP)"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-amber-200 bg-amber-50 text-amber-800"
                            }`}
                          >
                            {item.phase}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-[#334155]">
                          {item.priority}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] tabular-nums text-[#0F172A]">
                          {item.estimateDays}d
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[10px] text-[#64748B]">
                          {item.sourceProvenance}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Direct REST API Creator */}
              <div className="space-y-3 rounded-xl border border-[#DCE1E7] bg-[#F8FAFC] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Github className="h-4 w-4 text-[#0F172A]" />
                    <h3 className="text-xs font-semibold text-[#0F172A]">
                      Create Real GitHub Issues via REST API
                    </h3>
                  </div>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                    Token stays in browser memory only
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#334155]">
                      Repository (`owner/repo`)
                    </label>
                    <input
                      type="text"
                      value={ownerRepo}
                      onChange={(e) => setOwnerRepo(e.target.value)}
                      placeholder="e.g., acme-labs/swiftcart-portal"
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#334155]">
                      GitHub Personal Access Token (`repo` scope)
                    </label>
                    <input
                      type="password"
                      value={githubToken}
                      onChange={(e) => setGithubToken(e.target.value)}
                      placeholder="ghp_... or github_pat_..."
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
                    />
                  </div>
                </div>

                {topError && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{topError}</span>
                  </div>
                )}

                {progressText && (
                  <div className="flex items-center gap-2 text-xs font-medium text-[#0F172A]">
                    {isCreating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{progressText}</span>
                  </div>
                )}

                {createdIssues.length > 0 && (
                  <div className="space-y-1 rounded-lg border border-emerald-200 bg-emerald-50/80 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Created {createdIssues.length} issues:
                    </div>
                    <ul className="space-y-1 pl-5">
                      {createdIssues.map((iss) => (
                        <li key={iss.number} className="list-disc">
                          <a
                            href={iss.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-emerald-800 underline underline-offset-2"
                          >
                            #{iss.number} {iss.title}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {apiErrors.length > 0 && (
                  <div className="space-y-1 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                    {apiErrors.map((err, idx) => (
                      <div key={idx}>
                        <strong>{err.title}:</strong> {err.message}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={
                      isCreating ||
                      workItems.length === 0 ||
                      !ownerRepo.trim() ||
                      !githubToken.trim()
                    }
                    onClick={() => void handleCreateGitHubIssues()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isCreating ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Creating Issues...
                      </>
                    ) : (
                      <>
                        <Github className="h-3.5 w-3.5" />
                        Create {workItems.length} GitHub Issues
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Ready-to-run gh CLI Script */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                    <Terminal className="h-3.5 w-3.5" />
                    <span>Or Run Ready-to-Use `gh issue create` Commands</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleCopyCli()}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-white px-3 py-1 text-[11px] font-medium text-[#0F172A] hover:bg-[#F4F6F9]"
                    >
                      {copiedCli ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          Copied CLI
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy CLI Commands
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadCliScript}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DCE1E7] bg-white px-3 py-1 text-[11px] font-medium text-[#0F172A] hover:bg-[#F4F6F9]"
                    >
                      <Download className="h-3 w-3" />
                      Download `.sh`
                    </button>
                  </div>
                </div>
                <pre className="max-h-[200px] overflow-auto rounded-lg border border-[#DCE1E7] bg-[#0F172A] p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                  {ghCliScript}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

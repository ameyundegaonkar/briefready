import {
  DISCOVERY_SOURCE_TYPE_LABELS,
  type DeliverableItem,
  type VerifiedBrief,
} from "../types/brief";
import {
  formatWorkingWindowLabel,
  simulateBriefFeasibility,
} from "./feasibilitySimulator";

export interface ExecutionWorkItem {
  id: string;
  title: string;
  description: string;
  acceptanceCriteria: string;
  priority: "High" | "Medium" | "Low";
  phase: "Phase 1 (MVP)" | "Phase 2 (Defer)";
  estimateDays: number;
  estimateRange: string;
  sourceProvenance: string;
  labels: string[];
}

export interface GitHubIssueCreateResult {
  title: string;
  number: number;
  url: string;
}

export function buildSafeCsvFilename(projectTitle: string): string {
  const slug = projectTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return `${slug || "briefready"}-linear-jira.csv`;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeShellSingleQuote(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

function formatProvenance(
  brief: VerifiedBrief,
  deliverable?: DeliverableItem
): string {
  if (!deliverable) {
    return `${brief.projectTitle} (Confirmed Requirement)`;
  }
  const typeLabel = deliverable.sourceType
    ? DISCOVERY_SOURCE_TYPE_LABELS[deliverable.sourceType]
    : "Message";
  const sourceName = deliverable.sourceName || "Client Message";
  if (deliverable.quoteSpan) {
    const start = deliverable.startChar ?? deliverable.quoteSpan.start;
    const end = deliverable.endChar ?? deliverable.quoteSpan.end;
    return `[${typeLabel}] ${sourceName} · chars ${start}–${end}`;
  }
  return `[${typeLabel}] ${sourceName}`;
}

/**
 * Compiles verified deliverables + feasibility simulation into structured
 * engineering execution tasks ready for CSV or GitHub Issues export.
 */
export function buildExecutionWorkItems(
  brief: VerifiedBrief
): ExecutionWorkItem[] {
  const sim = simulateBriefFeasibility(brief);
  const delivById = new Map(brief.deliverables.map((d) => [d.id, d]));

  const constraintSummary = brief.requirements
    .filter((r) => r.slot === "constraints" && r.status === "confirmed" && !r.supersededByConflictId)
    .map((r) => r.statement)
    .slice(0, 2)
    .join(" ");

  return sim.items.map((item) => {
    const deliv = delivById.get(item.id);
    const provenance = formatProvenance(brief, deliv);
    const isPhase1 = item.phase === "phase1";
    const priority: ExecutionWorkItem["priority"] = !isPhase1
      ? "Low"
      : item.size === "S"
        ? "Medium"
        : "High";

    const descriptionParts = [
      `Project: ${brief.projectTitle} (${brief.projectType ?? "General Software"})`,
      `Target Launch Window: ${formatWorkingWindowLabel(sim.timeline.grossWorkingDays)} (${sim.timeline.netBuildDays} net build + ${sim.timeline.bufferDays} QA buffer)`,
      item.exactQuote ? `Client Quote: "${item.exactQuote}"` : "",
      constraintSummary ? `Key Constraints: ${constraintSummary}` : "",
    ].filter(Boolean);

    const criteriaParts = [
      item.isVerified
        ? `Quote-verified scope (${item.minDays}–${item.maxDays} dev-days / ${item.storyPoints} pts).`
        : `Pending final client clarification before build.`,
      item.heuristicTags.length > 0
        ? `Scope drivers: ${item.heuristicTags.join(", ")}.`
        : "",
    ].filter(Boolean);

    return {
      id: item.id,
      title: item.item,
      description: descriptionParts.join("\n"),
      acceptanceCriteria: criteriaParts.join(" "),
      priority,
      phase: isPhase1 ? "Phase 1 (MVP)" : "Phase 2 (Defer)",
      estimateDays: item.likelyDays,
      estimateRange: `${item.minDays}–${item.maxDays} dev-days`,
      sourceProvenance: provenance,
      labels: [
        isPhase1 ? "phase-1-mvp" : "phase-2-backlog",
        `size-${item.size.toLowerCase()}`,
        "briefready",
      ],
    };
  });
}

/**
 * Generates an RFC-4180 CSV formatted for direct Linear or Jira issue import.
 */
export function buildExecutionCsv(brief: VerifiedBrief): string {
  const items = buildExecutionWorkItems(brief);
  const headers = [
    "Title",
    "Description",
    "Acceptance Criteria",
    "Priority",
    "Phase",
    "Estimate (Days)",
    "Source Provenance",
  ];

  const rows = items.map((item) =>
    [
      item.title,
      item.description,
      item.acceptanceCriteria,
      item.priority,
      item.phase,
      item.estimateDays,
      item.sourceProvenance,
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  return [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
}

export function buildIssueMarkdownBody(item: ExecutionWorkItem): string {
  return [
    `## Overview`,
    item.description,
    ``,
    `## Acceptance Criteria`,
    `- [ ] ${item.acceptanceCriteria}`,
    ``,
    `## Planning Metadata`,
    `- **Phase:** ${item.phase}`,
    `- **Priority:** ${item.priority}`,
    `- **Estimated Effort:** ${item.estimateRange} (${item.estimateDays} likely dev-days)`,
    `- **Source Provenance:** \`${item.sourceProvenance}\``,
  ].join("\n");
}

/**
 * Generates a bash script of `gh issue create` commands for all deliverables.
 */
export function buildGhCliScript(
  brief: VerifiedBrief,
  ownerRepo?: string
): string {
  const items = buildExecutionWorkItems(brief);
  const repoFlag =
    ownerRepo && ownerRepo.trim()
      ? ` --repo ${escapeShellSingleQuote(ownerRepo.trim())}`
      : "";

  const lines = [
    `#!/usr/bin/env bash`,
    `# Generated by BriefReady for ${brief.projectTitle}`,
    `set -euo pipefail`,
    ``,
  ];

  for (const item of items) {
    const body = buildIssueMarkdownBody(item);
    const labelStr = item.labels.join(",");
    lines.push(
      `gh issue create${repoFlag} --title ${escapeShellSingleQuote(
        item.title
      )} --label ${escapeShellSingleQuote(labelStr)} --body ${escapeShellSingleQuote(
        body
      )}`
    );
  }

  return lines.join("\n");
}

/**
 * Creates GitHub Issues directly from the browser using the user's transient
 * Personal Access Token (never persisted or sent to BriefReady servers).
 */
export async function createGitHubIssuesViaApi(params: {
  ownerRepo: string;
  token: string;
  items: ExecutionWorkItem[];
  onProgress?: (completed: number, total: number, currentTitle: string) => void;
}): Promise<{
  created: GitHubIssueCreateResult[];
  errors: Array<{ title: string; message: string }>;
}> {
  const cleanedRepo = params.ownerRepo.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, "");
  const parts = cleanedRepo.split("/").filter(Boolean);
  if (parts.length !== 2) {
    throw new Error('Repository must be formatted as "owner/repo" (e.g., acme/webapp).');
  }

  const token = params.token.trim();
  if (!token) {
    throw new Error("A GitHub Personal Access Token is required.");
  }

  const endpoint = `https://api.github.com/repos/${encodeURIComponent(
    parts[0]
  )}/${encodeURIComponent(parts[1])}/issues`;

  const created: GitHubIssueCreateResult[] = [];
  const errors: Array<{ title: string; message: string }> = [];

  for (let i = 0; i < params.items.length; i++) {
    const item = params.items[i];
    params.onProgress?.(i, params.items.length, item.title);

    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: item.title,
          body: buildIssueMarkdownBody(item),
          labels: item.labels,
        }),
      });

      if (!resp.ok) {
        let msg = `GitHub API HTTP ${resp.status}`;
        try {
          const errJson = (await resp.json()) as { message?: string };
          if (errJson.message) msg = errJson.message;
        } catch {
          // ignore
        }
        errors.push({ title: item.title, message: msg });
        continue;
      }

      const data = (await resp.json()) as {
        number?: number;
        html_url?: string;
        title?: string;
      };
      created.push({
        title: data.title ?? item.title,
        number: data.number ?? i + 1,
        url: data.html_url ?? "",
      });
    } catch (err) {
      errors.push({
        title: item.title,
        message: err instanceof Error ? err.message : "Network error",
      });
    }
  }

  params.onProgress?.(params.items.length, params.items.length, "Done");
  return { created, errors };
}

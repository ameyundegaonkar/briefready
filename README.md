<div align="center">

# BriefReady

### *Turn messy client threads and multi-doc specs into quote-backed, conflict-free, sign-off-ready project plans.*

[![Live Demo](https://img.shields.io/badge/Live_Demo-catto--briefready.vercel.app-10B981?style=for-the-badge&logo=vercel&logoColor=white)](https://catto-briefready.vercel.app/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-ameyundegaonkar%2Fbriefready-0F172A?style=for-the-badge&logo=github&logoColor=white)](https://github.com/ameyundegaonkar/briefready)
[![Hackathon](https://img.shields.io/badge/CodeEncoders_Hackathon-Round_3_Submission-4F46E5?style=for-the-badge)](#team--hackathon-credit)
[![Stack](https://img.shields.io/badge/React_19_%7C_TypeScript-Gemini_%2B_Upstash_Redis-2563EB?style=for-the-badge&logo=react&logoColor=white)](#tech-stack)

**Team Catto** · Built by **Amey Anil Undegaonkar** · CodeEncoders Hackathon (Dec 16–19, 2026)

</div>

---

## Hero & Overview

Client projects rarely start with a clean spec. Discovery arrives scattered across WhatsApp voice-note transcripts, forwarded `.eml` email threads, Slack snippets, and multi-page `.pdf` requirement docs—often hiding vague adjectives (`"fast"`, `"responsive"`, `"scalable"`), missing commercial decisions, or direct contradictions between stakeholders.

**BriefReady** transforms messy single or multi-document client inputs (up to `100,000` characters) into a verified, execution-ready scope specification before kickoff: every confirmed requirement links to exact verbatim character spans (`chars X–Y`), cross-document contradictions are resolved interactively, delivery feasibility is simulated in 0ms, client sign-offs sync live via Upstash Redis, and approved work exports directly to Linear/Jira CSV or GitHub Issues.

---

## Screenshots

| Landing Screen & 1-Click Round 3 Demo | Cross-Document Conflict Resolver |
| :---: | :---: |
| ![BriefReady Landing Screen & Quick Tour](docs/screenshots/landing.png) | ![Cross-Document Conflict Resolver](docs/screenshots/conflicts.png) |
| *Zero-login workspace with `.txt`/`.eml`/`.pdf` dropzone, 5 preset briefs, **Try Full Round 3 Demo →**, and a calm 4-step Quick Tour.* | *Color-coded `[Email]`, `[Transcript]`, and `[PDF Spec]` provenance badges with side-by-side **Accept Source A / B** resolution.* |

| Feasibility & MVP Trade-Off Simulator | Live Client Sign-Off & Execution Handoff |
| :---: | :---: |
| ![Feasibility & MVP Simulator](docs/screenshots/simulator.png) | ![Client Approval & Execution Export](docs/screenshots/signoff-export.png) |
| *0ms deterministic capacity gauge, expandable **How is this calculated?** breakdown, `S/M/L` effort pills, and Phase 1 vs. Phase 2 toggles.* | *Shareable `#signoff=` client approval page synced via `/api/signoff`, RFC-4180 Linear/Jira CSV, GitHub Issues export, and Scope-Creep Shield.* |

---

## Round 3 Highlights (The 3 Committed Improvements)

### 1. Multi-Source Discovery Queue & Cross-Document Conflict Resolver
- **Multi-Format Ingestion ([`src/lib/fileParsers.ts`](src/lib/fileParsers.ts))**: Drag-and-drop or queue multiple `.txt`, `.eml` (MIME multipart + quoted-printable/base64 + HTML stripping), and multi-page `.pdf` files (`pdfjs-dist` with Unicode ligature normalization) up to **`100,000` combined characters** across up to `12` sources, plus pasted text notes.
- **Per-Source Provenance ([`src/lib/verifier.ts`](src/lib/verifier.ts))**: Every requirement, deliverable, assumption, and open check retains its `sourceId`, `sourceName`, `sourceType` (`[Email]`, `[Transcript]`, `[PDF Spec]`, `[Note]`), and exact `[startChar, endChar]` offsets inside that specific document.
- **Interactive Conflict Resolution ([`src/components/CrossDocumentConflictsPanel.tsx`](src/components/CrossDocumentConflictsPanel.tsx))**: Detects cross-source contradictions across timelines, budgets, payment gateways, and scope rules, letting users click **Accept Source A** or **Accept Source B** before kickoff—plus a **1-Click `Load Multi-Doc Conflict Sample`** / **`Try Full Round 3 Demo →`** preset for instant evaluation.

### 2. Deterministic Scope-to-Timeline Feasibility & MVP Trade-Off Simulator
- **Instant 0ms Capacity Engine ([`src/lib/feasibilitySimulator.ts`](src/lib/feasibilitySimulator.ts))**: Estimates `S / M / L` developer-day bands and story points from scope keywords and the active project profile multiplier (`Website ×0.75`, `Automation Tool ×0.85`, `Web App ×1.0`, `Mobile App ×1.2`, `General Software ×1.0`), reserving a 20% QA/release buffer against the client's extracted target deadline.
- **Transparent Math Breakdown ([`src/components/FeasibilitySimulatorPanel.tsx`](src/components/FeasibilitySimulatorPanel.tsx))**: Includes an expandable **"How is this calculated?"** formula panel, clear `S (1.5–2.5d)` / `M (3–5d)` / `L (6–10d)` pills, explicit Target Days origin badge (`Extracted from client brief` vs. `Custom override` + **Reset**), live Phase 1 (MVP) vs. Phase 2 (Defer) toggles, and a celebratory payoff callout when deferring deliverables flips status to `On Track`.
- **Client Trade-Off Proposal Email**: Generates a ready-to-copy client email detailing exact working-day budgets (`3 weeks (15 working days)`), Phase 1 deliverables, and Phase 2 fast-follow items.

### 3. Stateful Client Sign-Off Sync, Execution Handoff Export & Scope-Creep Shield
- **Stateful `#signoff=` Sync via Upstash Redis ([`api/signoff.ts`](api/signoff.ts), [`src/lib/signoffSync.ts`](src/lib/signoffSync.ts), [`src/components/SignOffView.tsx`](src/components/SignOffView.tsx))**:
  - Compresses reviewable scope payloads into compact `#signoff=` URLs (`lz-string`, excluding raw 100k source text) with a unique per-session `briefId` (`${slug}-${uuid8}`) preventing cross-browser sample collisions.
  - Persists client approvals, checked deliverables, notes, and locked baselines strictly under `signoff:${briefId}` in Upstash Redis (`bom1` / REST API) with a **7-day TTL (`EX 604800`)** and automatic `memory-fallback` when Redis env vars are absent.
  - Polls status automatically every 5 seconds and supports manual **Refresh Status**, printable PDF layout (`@media print`), and a timestamped approval receipt.
- **Execution Handoff Export ([`src/lib/executionExport.ts`](src/lib/executionExport.ts), [`src/components/ExecutionExportModal.tsx`](src/components/ExecutionExportModal.tsx))**: Exports RFC-4180 CSV (`Title, Description, Acceptance Criteria, Priority, Phase, Estimate (Days), Source Provenance`) for Linear/Jira import, generates `gh issue create` CLI scripts, or creates real GitHub Issues via client-side REST API (PAT never sent to or stored on server).
- **Mid-Sprint Scope-Creep Shield ([`src/lib/scopeCreepShield.ts`](src/lib/scopeCreepShield.ts), [`src/components/ScopeCreepShieldPanel.tsx`](src/components/ScopeCreepShieldPanel.tsx))**: Compares post-approval client requests against the locked `v1` baseline (`evaluateScopeCreep`), estimates extra dev-days, and drafts a polite **Change Request / Phase 2 Quote** reply (with a 1-click **Load Sample Scope-Creep Message**).

---

## Complete Features List (Round 2 + Round 3)

- **Zero-Login Immediate Workspace**: Opens straight into the split-pane editor with local `localStorage` persistence (`briefready_workspace_v3`) and one-click **Reset**.
- **Quote-Grounded Extraction & Verification**: Maps every confirmed requirement and deliverable verbatim to normalized character offsets (`chars X–Y`) in source text; bidirectional click-to-highlight scrolls smoothly to the exact matched substring.
- **Ambiguity & Conflict Guardrails**: Deterministically downgrades unquantified buzzwords (`"fast"`, `"modern"`, `"scalable"`, `"ASAP"`, `"etc."`) unless backed by numeric thresholds (`< 2s`, `500ms`, `99.9%`), syncs Deliverables Checklist checkboxes with verifier downgrades, and dual-tags embedded Target Users.
- **7-Pillar Readiness & Project-Type Scope Profiles**: Evaluates `goal`, `deliverables`, `targetUsers`, `timeline`, `budget`, `constraints`, and `approvalOwner` while classifying `Website`, `Web App`, `Mobile App`, `Automation Tool`, or `General Software` (`src/lib/projectProfiles.ts`) to inject domain blind-spot checks.
- **Live Client Reply Re-Sync (`Original Brief` → `Updated Brief` → `What Changed`)**: Paste follow-up client replies (`src/components/ClientReplyModal.tsx`, `src/lib/replySync.ts`) with built-in sample replies to compute **Newly Answered**, **Updated Details**, and **Still Waiting on Client**.
- **Curated Follow-Up Builder & Tone Switcher**: Reorder, edit, toggle, or add custom clarifying questions (`src/lib/questions.ts`) and format outreach for **WhatsApp** or **Formal Email** (`src/lib/summaryFormatter.ts`).
- **Progressive Guidance & Calm 4-Step Quick Tour**: Contextual **Next Step** strip (`src/components/OutputToolbar.tsx`), `Try Full Round 3 Demo →` empty-state CTA (`src/components/EmptyStateBlueprint.tsx`), and an unobtrusive 4-step spotlight tour (`src/components/SpotlightTour.tsx`).

---

## Technical Architecture & Data Flow

```text
+------------------------------------------------------------------------------+
|                       BriefReady React 19 Workspace                          |
|  InputPane (.txt/.eml/.pdf, <=100k chars, Multi-Source Queue)                |
|  <-> OutputToolbar (v1 / v2 / Diff / Simulator, Next-Step Hint, Stale Link)  |
+--------------------------------------+---------------------------------------+
                                       | POST /api/analyze
                                       v
+------------------------------------------------------------------------------+
|             POST /api/analyze (Vercel Node Serverless Function)              |
|  - Validation (<=100k chars, <=12 sources), injection guard, adaptive timeout |
|    (6s standard / 12s for >40k chars), and in-memory response cache          |
|  - Model fallback chain: GEMINI_MODEL -> gemini-3.8-flash                    |
|    -> gemini-3.5-flash-lite -> gemini-3.0-flash                              |
+--------------------------------------+---------------------------------------+
                                       | Structured RawExtractionResponse
                                       v
+------------------------------------------------------------------------------+
|               Deterministic Verification & Planning Engine (src/lib/)        |
|  1. verifier.ts             -> Per-source offset matcher, buzzwords, cross-  |
|                                doc conflicts, unique session briefId         |
|  2. feasibilitySimulator.ts -> 0ms S/M/L effort bands & Phase 1/2 math       |
|  3. replySync.ts / shield   -> Immutable v1->v2 diff & scope-creep checks    |
+-------------------+--------------------------------------+-------------------+
                    | GET / POST /api/signoff              | Client Export
                    v                                      v
+---------------------------------------+  +-----------------------------------+
|  /api/signoff (Upstash Redis `bom1`)  |  |        Execution Handoff          |
|  - Key: signoff:${briefId} (EX 604800)|  |  - RFC-4180 Linear / Jira CSV     |
|  - Returns storage: "upstash-redis"   |  |  - gh CLI Script & GitHub Issues  |
|    or automatic "memory-fallback"     |  |  - WhatsApp/Email & Markdown/PDF  |
+---------------------------------------+  +-----------------------------------+
```

### Tech Stack
- **Frontend**: React 19, TypeScript 5.7, Vite 6, Tailwind CSS 3, Lucide Icons
- **AI Extraction**: `@google/genai` (`gemini-3.8-flash` primary + resilient multi-model fallback chain)
- **Parsing & Compression**: `pdfjs-dist` (client-side PDF extraction), `lz-string` (compact `#signoff=` URL payloads)
- **Serverless & Persistence**: Vercel Node Functions (`api/analyze.ts`, `api/signoff.ts`, `@vercel/node`), Upstash Redis REST API (`KV_REST_API_*` / `UPSTASH_REDIS_REST_*`)

---

## Getting Started (Local Setup)

1. **Clone the repository and install dependencies:**

   ```bash
   git clone https://github.com/ameyundegaonkar/briefready.git
   cd briefready
   npm install
   ```

2. **Configure environment variables:**

   Create a `.env.local` file in the project root (see `.env.example`):

   ```env
   # Required for live AI extraction in api/analyze.ts
   GEMINI_API_KEY=your_gemini_api_key_here

   # Optional: override primary extraction model (prepended to fallback chain)
   GEMINI_MODEL=gemini-3.8-flash

   # Optional: Upstash Redis / Vercel KV for persistent /api/signoff sync
   # (Automatically falls back to in-memory storage if omitted)
   UPSTASH_REDIS_REST_URL=your_upstash_rest_url
   UPSTASH_REDIS_REST_TOKEN=your_upstash_rest_token
   # Or Vercel KV equivalents read by api/signoff.ts:
   # KV_REST_API_URL=...
   # KV_REST_API_TOKEN=...
   ```

3. **Start the local development server:**

   For full frontend + serverless API routes (`/api/analyze` and `/api/signoff`):

   ```bash
   npx vercel dev
   ```

   For frontend-only UI development (using cached sample demos / offline snapshots):

   ```bash
   npm run dev
   ```

4. **Type-check and build for production:**

   ```bash
   npm run typecheck
   npm run build
   ```

---

## Reliability, Testing & Edge-Case Guards

- **Cross-Browser `briefId` Isolation**: Every extraction mints a unique `${slug}-${uuid8}` identifier (`generateUniqueBriefId` in `src/lib/signoffCodec.ts`) stored in workspace `localStorage`; clicking **Reset** or switching samples clears locked baselines and generates a fresh `briefId` on next analysis so Incognito sessions never collide in Redis.
- **`#signoff=` Fallback & Stale-Link Detection**: Malformed hashes, missing `briefId` values, or unapproved links past the 7-day TTL render a safe fallback card (*"This approval link is invalid or expired"*) with **Return to Workspace**, while all React hooks execute before early route returns to prevent ErrorBoundary crashes. Editing deliverables, conflict resolutions, or target days after copying a link triggers a **Scope changed since link was generated** banner.
- **`100,000`-Character & Upload Guardrails**: Enforces `100,000` max chars across `src/lib/inputGuard.ts`, `src/components/InputPane.tsx`, `src/components/ClientReplyModal.tsx`, and `api/analyze.ts`; rejects 0-byte files and scanned/image-only PDFs with zero readable text; deduplicates repeated filenames; truncates oversized pastes cleanly; and locks double-submits while in flight.
- **CSV & Cache Integrity**: `buildExecutionCsv` escapes `"`, `,`, `\r`, and `\n` strictly per RFC 4180 and sanitizes filenames via `buildSafeCsvFilename`; `src/lib/responseCache.ts` (`sessionStorage` + memory) and `src/lib/briefSanitizer.ts` validate/migrate cached objects on read and discard corrupted entries automatically (`ErrorBoundary.tsx` clears all `briefready_*` storage keys on recovery).
- **Automated Verification Suites**: Verified across 8 TypeScript/Node test suites covering deterministic quote spans, buzzword/currency/Unicode normalization (`₹`, smart quotes, ZWSP), multi-doc conflicts, 0ms feasibility math, `v1 → v2` reply sync, model fallback & `400`/`429` handling, `/api/signoff` Upstash/memory persistence & `604800`s TTL, RFC-4180 CSV export, and Scope-Creep Shield, alongside `tsc --noEmit && vite build`.

---

## Product Roadmap (Post-Hackathon)

1. **Optional Workspace Auth & Cloud Project History**: Authenticated team workspaces storing past client briefs, signed baselines, and multi-project templates.
2. **Direct OAuth Issue Sync for Linear, Jira & GitHub**: One-click bi-directional issue sync and status webhooks without manual PAT entry.
3. **OCR Fallback for Scanned PDFs**: Client-side or cloud OCR pipeline when uploaded `.pdf` specifications contain rasterized scans.
4. **Team-Level Velocity Calibration**: Historical estimation feedback loop adjusting `S / M / L` day bands per engineering team's actual sprint velocity.

---

## Team & Hackathon Credit

Built with care by **Team Catto** (**Amey Anil Undegaonkar**) for the **CodeEncoders Hackathon (December 16–19, 2026)**.

<div align="center">

# BriefReady

### *Turn messy client messages into a clear, quote-backed project plan.*

[![Live Demo](https://img.shields.io/badge/Live_Demo-catto--briefready.vercel.app-10B981?style=for-the-badge&logo=vercel&logoColor=white)](https://catto-briefready.vercel.app/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-ameyundegaonkar%2Fbriefready-0F172A?style=for-the-badge&logo=github&logoColor=white)](https://github.com/ameyundegaonkar/briefready)
[![Stack](https://img.shields.io/badge/Stack-React_19_%7C_TypeScript_%7C_Gemini_API-2563EB?style=for-the-badge&logo=react&logoColor=white)](#tech-stack)

**Team Catto** · Built by **Amey Anil Undegaonkar**

</div>

---

## Why BriefReady?

Client discovery starts in messy places—long WhatsApp threads, forwarded emails, Slack snippets, and PDF attachments. BriefReady converts unstructured client messages into a verified project scope before work begins:

- **Zero Invented Requirements:** Every confirmed detail is verified deterministically against exact character positions (`chars X–Y`) in the original message.
- **No Hidden Ambiguity:** Unquantified terms (`"fast"`, `"scalable"`, `"responsive"`, `"ASAP"`, `"etc."`) are automatically downgraded to **Needs Clearer Details**.
- **End-to-End Kickoff Loop:** Update briefs when clients reply (`Original Brief` → `Updated Brief` → `What Changed`), customize clarifying questions for **WhatsApp** or **Formal Email**, and share a zero-backend `#signoff=` client approval page in one click.

---

## Product Walkthrough & Screenshots

### 1. Clean Start Screen & Interactive Spotlight Tour
Load 5 built-in client scenarios (or drop `.txt`, `.eml`, and `.pdf` files directly) with a 5-step guided Spotlight Tour for first-time visitors.

![Landing Screen & Quick Tour](docs/screenshots/01-landing-tour.png)

### 2. Quote-Backed Project Brief & Exact Character Spans
Every confirmed claim maps back to its verbatim source quote (`chars X–Y`). Clicking any quote highlights the exact span inside the client's message, while missing details and vague wording trigger targeted follow-up questions.

![Verified Project Brief](docs/screenshots/02-verified-brief.png)

### 3. Client Reply Sync & Diff View (`Original Brief` → `Updated Brief` → `What Changed`)
Paste a client's follow-up email or chat reply to compute a quote-backed scope delta—showing **Newly Answered**, **Updated Details** (`Before` vs. `After Reply`), and **Still Waiting on Client**.

![Client Reply Diff View](docs/screenshots/03-reply-resync-diff.png)

### 4. Shareable Client Approval Page (`#signoff=`)
Generate a compressed, read-only `#signoff=` approval page in one click—complete with verified quotes, interactive review checkboxes, print-ready styling, and a timestamped approval receipt.

![Client Approval Page](docs/screenshots/04-approval-page.png)

---

## Core Capabilities

| Capability | What It Does | Implementation |
| --- | --- | --- |
| **Exact Quote Verification** | Maps extracted claims and deliverables to exact `[start, end]` character offsets in normalized source text; rejects ungrounded claims | `src/lib/verifier.ts` |
| **Vague-Language & Injection Guard** | Downgrades subjective buzzwords/conflicts deterministically and strips/guards against prompt-injection instructions in client text | `src/lib/verifier.ts` + `api/analyze.ts` |
| **Multi-Format File Ingestion** | Extracts clean text from `.txt`, `.eml` (stripping MIME headers/HTML), and multi-page `.pdf` uploads right in the browser | `src/lib/fileParsers.ts` via `pdfjs-dist` |
| **Project-Type Scope Profiles** | Classifies briefs (`Web App`, `Website`, `Mobile App`, `Automation Tool`, `General Software`) and injects domain-specific blind-spot checks | `src/lib/projectProfiles.ts` |
| **Client Reply Sync & Diff** | Re-runs grounded extraction on follow-up replies and computes structured `v1 → v2` deltas without mutating the original brief | `src/lib/replySync.ts` |
| **Shareable `#signoff=` Links** | Compresses verified scope payloads into URL-hash state for instant read-only client sign-off with zero database required | `src/lib/signoffCodec.ts` via `lz-string` |
| **Interactive Spotlight Tour** | Auto-guided 5-step DOM spotlight walkthrough with sample loading, keyboard navigation, and instant skip | `src/components/SpotlightTour.tsx` |

---

## System Architecture

```text
+-------------------------------------------------------------------------+
|                       BriefReady React Workspace                        |
|  InputPane (.txt/.eml/.pdf, 5 Samples)  <-->  OutputToolbar & Brief UI  |
+-----------------------------+---------------------------+---------------+
                              |                           ^
                              v                           |
+-----------------------------------------+   +---------------------------+
|    POST /api/analyze (Vercel Node)      |   |   Zero-Backend Handoff    |
|  - Input validation & injection shield  |   |  - WhatsApp / Email tone  |
|  - gemini-2.5-flash JSON extraction     |   |  - Markdown & PDF export  |
|  - Rate-limit (429) backoff & fallback  |   |  - #signoff= (lz-string)  |
+-----------------------------+-----------+   +---------------------------+
                              |                           ^
                              v                           |
+-------------------------------------------------------------------------+
|                Deterministic Verification Engine (src/lib/)             |
|  1. verifier.ts        -> Exact quote offset matcher + buzzword/conflict|
|  2. projectProfiles.ts -> Domain blind-spot checks per project type     |
|  3. riskRadar.ts       -> Essential blocker & decision triage flags     |
|  4. replySync.ts       -> Immutable v1 -> v2 delta computation          |
+-------------------------------------------------------------------------+
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript 5.7, Vite 6, Tailwind CSS 3, Lucide Icons
- **AI Extraction:** `@google/genai` (`gemini-2.5-flash` with flat structured JSON schema)
- **Document & URL Tooling:** `pdfjs-dist` (client-side PDF text extraction), `lz-string` (URL-hash `#signoff=` compression)
- **Backend / Deployment:** Vercel Serverless Functions (`api/analyze.ts`, `@vercel/node`)

---

## Local Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   Create `.env.local` in the project root and add your Gemini API key:

   ```bash
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

3. **Run locally with Vercel serverless API support:**

   ```bash
   npx vercel dev
   ```

   *(For frontend-only UI work with built-in cached samples, you can also run `npm run dev`.)*

4. **Type-check and build for production:**

   ```bash
   npm run build
   ```

---

## Planned Round 3 Upgrades (Next-Generation Roadmap)

1. **Multi-Source Discovery Graph & Chronological Conflict Resolver:**
   Ingest multiple discovery artifacts (Email `.eml`, WhatsApp `.txt`, call notes, and `.pdf` specs) into a unified project timeline that tracks per-source character offsets and automatically flags when newer messages override or contradict earlier scope commitments.

2. **Deterministic Scope-to-Timeline Feasibility & MVP Trade-Off Simulator:**
   Map verified deliverables into phased engineering milestones with effort-band estimates, detect mathematical mismatches between feature scope, budget, and deadlines, and recommend Phase 1 (MVP) vs. Phase 2 scope splits.

3. **Bi-Directional Execution Sync & Mid-Sprint Scope-Creep Shield:**
   Push approved deliverables directly into GitHub Issues, Linear, or Jira with embedded client-quote provenance, and compare mid-sprint client requests against the locked `#signoff=` baseline to flag out-of-scope change requests automatically.

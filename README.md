# BriefReady

A web tool that turns messy client emails, WhatsApp chats, and call notes into a structured, quote-grounded project brief.

- **Live App:** https://catto-briefready.vercel.app/ (no login required)
- **Team:** Catto
- **Event:** CodeEncoders India 2026 — Round 2

![BriefReady Workspace](docs/screenshots/01-workspace-overview.jpg)

## What it does

When clients send project requests over chat or email, details are usually scattered, vague, or missing. Standard AI summaries often guess missing deadlines or treat buzzwords like *"modern"* and *"ASAP"* as confirmed scope.

BriefReady separates what the client actually said from what still needs clarification:
- **Quote verification:** Every extracted requirement and deliverable is checked character-for-character against the raw text (`src/lib/verifier.ts`) and tagged with its exact character range (`chars X–Y`).
- **7 core scope pillars:** Tracks Project Goal, Core Deliverables, Target Users, Timeline, Budget, Technical/Brand Constraints, and Final Approval Owner. Anything unmentioned stays locked as `To be confirmed`.
- **Ambiguity & conflict triage:** Flags vague phrases and contradictory notes (like conflicting deadlines or budgets) and generates editable questions to send back to the client.
- **Source highlighting:** Clicking any card scrolls to and highlights the exact quote in the input text. Double-clicking the text switches back to edit mode.
- **Editing & export:** Edit any extracted line, add or check off deliverables, resolve missing pillars with client notes, and export as Markdown (`.md`), a ready-to-send follow-up message, or print/PDF.

| Ambiguity & Conflict Triage | Client Handoff & Export |
| :---: | :---: |
| ![Ambiguity Triage](docs/screenshots/02-source-grounding-triage.jpg) | ![Export Modal](docs/screenshots/03-client-handoff-export.jpg) |

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Backend:** Vercel Serverless Function (`api/analyze.ts`) to keep `GEMINI_API_KEY` private
- **AI & Verification:** `@google/genai` with JSON schema enforcement and automatic fallback (`gemini-3.5-flash-lite` → `gemini-2.5-flash-lite` → `gemini-3-flash-preview`), paired with a deterministic TypeScript substring/offset verifier (`src/lib/verifier.ts`)

## Changes from our Round 1 plan

- Moved Gemini calls behind a Vercel serverless endpoint (`/api/analyze`) with model fallback so demos stay resilient during rate limits or temporary `503` spikes.
- Split extraction from verification: the LLM proposes candidate claims, and `src/lib/verifier.ts` validates exact substring matches and locks unmentioned pillars in code rather than relying on prompt instructions alone.
- Added bidirectional quote highlighting, inline editing, `localStorage` auto-save, and a 3-tab export drawer (Markdown, follow-up message, and print/PDF).

## Planned for Round 3

1. **Client reply ingestion (v1 → v2 diff):** Paste a client reply email to automatically resolve matching open questions and highlight what changed from the initial brief.
2. **File & chat-log upload (`.pdf`, `.eml`, `.txt`):** Drag-and-drop support for exported WhatsApp logs, raw email files, and RFP PDFs using client-side parsers.
3. **Scope-creep checker & shareable review links:** Compare mid-project client requests against a locked v1 brief to flag out-of-scope additions, plus URL-compressed read-only links for client sign-off without needing accounts or a database.

## Running locally

```bash
git clone https://github.com/ameyu-06/briefready.git
cd briefready
npm install
cp .env.example .env.local   # add your GEMINI_API_KEY
npx vercel dev
```

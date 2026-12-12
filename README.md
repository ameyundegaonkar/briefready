# BriefReady

A web tool that turns messy client emails, WhatsApp chats, call notes, and uploaded `.txt`/`.eml`/`.pdf` threads into a structured, quote-grounded project brief.

- **Live App:** https://catto-briefready.vercel.app/ (no login required)
- **Team:** Catto
- **Event:** CodeEncoders India 2026

![BriefReady Workspace](docs/screenshots/01-workspace-overview.jpg)

## What it does

When clients send project requests over chat or email, details are usually scattered, vague, or missing. Standard AI summaries often guess missing deadlines or treat buzzwords like *"modern"* and *"ASAP"* as confirmed scope.

BriefReady separates what the client actually said from what still needs clarification:
- **Quote verification:** Every extracted requirement and deliverable is checked character-for-character against the source text (`src/lib/verifier.ts`)—preserving UTF-8 currency symbols (`₹`, `€`, `£`, `$`), normalizing smart quotes/dashes/whitespace, and tagging exact character ranges (`chars X–Y`).
- **7 core scope pillars + dual-tag audience detection:** Tracks Project Goal, Core Deliverables, Target Users, Timeline, Budget, Technical/Brand Constraints, and Final Approval Owner. Embedded user context (e.g., *"320 staff across Bengaluru and Hyderabad"*) dual-tags Target Users automatically, while unmentioned pillars stay locked as `To be confirmed`.
- **Project-type scope profiles & multi-format ingestion:** Auto-detects `Website`, `Web App`, `Mobile App`, `Automation Tool`, or `General Software` (with manual override), injects tailored profile checks, and parses `.txt`, `.eml`, and `.pdf` uploads (`pdfjs-dist`) directly in the browser.
- **Ambiguity, deliverables & conflict triage:** Flags vague phrases, unbounded scope (`"like Raft"`, `"etc."`), and contradictory deadlines or budgets—syncing downgraded deliverables as unchecked (`[ ]`) in the checklist.
- **Client Reply Re-Sync (`v1 → v2` Delta Engine):** Paste or upload a client follow-up reply to verify answers against exact reply character offsets while keeping `v1` immutable, with a `v1 Brief` | `v2 Updated Brief` | `v1 → v2 Diff` switcher and two-way quote highlighting across both documents.
- **Curated question builder, tone switcher & shareable sign-off links:** Toggle, reorder, edit, or add custom questions; switch follow-up messages between **Short WhatsApp Check-In** and **Formal Email**; export `.md` or print/PDF; or copy an `lz-string` URL-compressed `#signoff=` link for read-only client review with no backend database.

| Ambiguity & Conflict Triage | Client Handoff & Export |
| :---: | :---: |
| ![Ambiguity Triage](docs/screenshots/02-source-grounding-triage.jpg) | ![Export Modal](docs/screenshots/03-client-handoff-export.jpg) |

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons, `pdfjs-dist`, `lz-string`
- **Backend:** Vercel Serverless Function (`api/analyze.ts`) handling model requests server-side with `429`/`503` exponential retry and fallback without exposing credentials to the browser
- **AI & Verification:** `@google/genai` with JSON schema enforcement and automatic fallback (`gemini-3.5-flash-lite` → `gemini-2.5-flash-lite` → `gemini-3-flash-preview`), paired with a deterministic TypeScript substring/offset verifier (`src/lib/verifier.ts`) and client-side sample brief caching (`src/lib/sampleCache.ts`)

## Future stretch roadmap

1. **Multi-Turn Thread Timeline (`v1 → v2 → v3+`):** Track an ordered revision history across multiple client emails or Slack threads with per-revision audit snapshots.
2. **Webhook & CRM Integrations:** One-click push of verified scope briefs and deliverables checklists into Linear, Jira, Notion, or Slack channels.
3. **Signed PDF & E-Signature Export:** Timestamped client sign-off certificates with cryptographic digest verification over the confirmed scope payload.

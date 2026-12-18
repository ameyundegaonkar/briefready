import type { DiscoverySource } from "../types/brief";

export interface SamplePreset {
  id: string;
  label: string;
  shortLabel?: string;
  sourceType: "Call Notes" | "WhatsApp Chat" | "Client Email";
  description: string;
  rawText: string;
}

export interface MultiSourceSamplePreset {
  id: string;
  label: string;
  description: string;
  sources: DiscoverySource[];
}

export const WORKSPACE_SCENARIOS: readonly SamplePreset[] = [
  {
    id: "b2b-saas-mvp",
    label: "B2B SaaS MVP (Web App)",
    sourceType: "Call Notes",
    description:
      "Founder call notes with timeline contradiction, unbounded scope ('etc.', 'similar to Linear'), and missing budget.",
    rawText: `Call Notes — OpsPulse B2B SaaS MVP (1:1 with Vikram, Co-founder)

- Primary goal: Give early-stage engineering managers a single workspace to triage incident follow-ups and sprint blockers without switching between five tools.
- Target users: Engineering leads and CTOs at 15-80 person SaaS startups.
- Core deliverables mentioned:
  * Issue triage board with keyboard shortcuts (similar to Linear)
  * Slack webhook alerts for P0 incidents
  * Analytics dashboard, notifications, role permissions, etc.
  * Onboarding flow and CSV import
- Constraints: Must run on PostgreSQL + React, and support Google SSO login.
- Timeline notes: Vikram said "we need the MVP live by next Friday for investor demos" at the start of the call, then later added "actually no rush if engineering needs until next month to polish things."
- Approval: Vikram and his co-founder Meera both review releases, though Meera usually handles technical sign-off while Vikram signs off on UX.
- Budget: Did not share numbers yet ("let's talk pricing once we narrow scope").`,
  },
  {
    id: "hinglish-mobile-app",
    label: "FitPulse App (Hinglish Mobile)",
    sourceType: "WhatsApp Chat",
    description:
      "Hinglish WhatsApp chat with ₹45,000 budget, vague UX terms ('fast & user-friendly'), and embedded 500+ studio members audience.",
    rawText: `[10:14 AM] Aarav (FitPulse Studio): bhai hume ek fast & user-friendly mobile app chahiye for our 500+ studio members across Pune and Bengaluru.
[10:15 AM] Aarav (FitPulse Studio): main goal hai ki members khud class slot book kar sake aur QR check-in kare without calling reception.
[10:16 AM] Aarav (FitPulse Studio): deliverables: iOS & Android React Native app with OTP login, class schedule calendar, Razorpay pass renewal, and Responsive layout.
[10:17 AM] Aarav (FitPulse Studio): approved budget ₹45,000 fixed rakha hai abhi ke liye, launch ideally Diwali se pehle ASAP chahiye.
[10:18 AM] Aarav (FitPulse Studio): Apple Developer aur Play Console accounts ka status baad mein confirm karta hoon.`,
  },
  {
    id: "multi-stakeholder-thread",
    label: "Kaveri Launch (Multi-Stakeholder)",
    sourceType: "Client Email",
    description:
      "Multi-stakeholder email thread with firm Shopify 45-SKU scope, November 15 deadline, ₹1,20,000 vs ₹1,50,000 conflict, and competing approvers.",
    rawText: `Subject: Storefront Build — Kaveri Botanicals D2C Launch

Hi team,

Following up with inputs from Rohan (Founder) and Sneha (Marketing Lead):
- Goal: Launch our direct-to-consumer storefront to shift 40% of wholesale skin-care orders to direct online sales.
- Deliverables: A Shopify storefront configured for 45 SKUs across serums, cleansers, and gift kits, plus Razorpay + Stripe checkout and Order Tracking page.
- Target users: Urban skincare buyers aged 24-45 in Tier-1 cities.
- Timeline: Firm November 15 launch date ahead of the holiday gifting campaign.
- Budget notes: Rohan approved ₹1,20,000 fixed project budget, while Sneha noted ₹1,50,000 if custom ingredient quiz is included.
- Approval: Rohan reviews commercial scope and Sneha reviews visual brand sign-off.`,
  },
  {
    id: "dental-website",
    label: "Dental Website (₹ INR Budget)",
    sourceType: "WhatsApp Chat",
    description:
      "Boutique dental clinic website redesign with ₹45,000 fixed budget, 5-page scope, and missing copywriting, CMS, and approval owner.",
    rawText: `WhatsApp Inquiry — BrightSmile Dental Clinic Website

Hi! We want to redesign our clinic website for new patients looking for cosmetic and pediatric dentistry.
- Primary goal: Increase online appointment inquiries from local families by 35%.
- Pages needed: Home, Treatments, Doctors, Blog, and Contact with an online appointment booking form.
- Style note: Should look modern and clean on mobile and desktop.
- Budget: ₹45,000 fixed budget approved for the initial website build.
- Target launch: Go live by November 30 before our winter dental camp.
- Copywriting, domain access, and final approver name are still to be shared once we confirm kickoff.`,
  },
  {
    id: "ops-sync-bot",
    label: "Ops Sync Bot (Automation Tool)",
    sourceType: "Client Email",
    description:
      "RevOps Typeform-to-HubSpot workflow automation brief missing webhook rate limits, retry SLA, and approved budget.",
    rawText: `Subject: Ops Sync Bot — Automated Lead Routing Workflow

Hey team,

We need an automated Ops Sync Bot to stop our sales reps from manually copying Typeform leads into HubSpot and Slack.
- Goal: Route inbound B2B demo requests into HubSpot CRM and alert the assigned rep within seconds.
- Target users: 18 B2B SDRs and RevOps managers.
- Scope: Listen for Typeform submission webhooks, enrich company domain via Clearbit, upsert HubSpot contact & deal records, and post notifications in #inbound-leads.
- Technical note: Must handle API rate limits gracefully with retry logic.
- Timeline: Target pilot launch by December 10 ahead of Q1 pipeline planning.`,
  },
] as const;

export const SAMPLE_PRESETS: readonly SamplePreset[] =
  WORKSPACE_SCENARIOS.slice(0, 3);

export const MULTI_DOC_CONFLICT_PRESET: MultiSourceSamplePreset = {
  id: "multi-doc-swiftcart-conflict",
  label: "Load Multi-Doc Conflict Sample",
  description:
    "3 discovery sources (Client Email, Call Transcript, PDF Spec) with cross-document contradictions on deadline, payment gateway, onboarding model, and budget.",
  sources: [
    {
      sourceId: "src-email-swiftcart",
      label: "Client Kickoff Email.eml",
      sourceType: "email",
      orderIndex: 0,
      createdAt: "2026-12-18T09:15:00.000Z",
      text: `Subject: SwiftCart Wholesale Order Hub — Kickoff Scope
From: Priya Sharma <priya@swiftcartretail.in>
Date: Mon, 15 Dec 2026 09:15:00 +0530

Hi team,

Excited to kick off the SwiftCart Wholesale Order Hub web app!
- Primary goal: Consolidate distributor bulk orders and automated GST invoicing for 420 regional B2B retail partners.
- Launch deadline: We must launch the MVP within 3 weeks (by Jan 15) for our annual distributor summit.
- Payments: Use Razorpay exclusively for all UPI, netbanking, and card settlements.
- Budget & Sign-off: ₹2,50,000 fixed MVP budget approved; Priya Sharma owns commercial budget sign-off.`,
    },
    {
      sourceId: "src-transcript-swiftcart",
      label: "Discovery Call Transcript.txt",
      sourceType: "transcript",
      orderIndex: 1,
      createdAt: "2026-12-18T11:30:00.000Z",
      text: `Call Transcript — SwiftCart Discovery (Priya Sharma & Arjun Mehta, Tech Lead)

[00:04:12] Priya: Our primary users are 420 regional distributors across West and South India placing repeat weekly restock orders.
[00:09:40] Arjun: Key workflows needed in Phase 1: CSV bulk order import, distributor price-tier catalog, and WhatsApp dispatch alerts.
[00:14:05] Priya: Keep access simple: Invite-only onboarding handled by internal ops team—no public self-signup flow.
[00:18:22] Arjun: For technical architecture and QA releases, Arjun Mehta handles technical architecture sign-off.`,
    },
    {
      sourceId: "src-spec-swiftcart",
      label: "Reference Requirements Spec.pdf",
      sourceType: "spec",
      orderIndex: 2,
      createdAt: "2026-12-18T14:45:00.000Z",
      text: `SwiftCart Wholesale Portal — Reference Requirements Spec (v1.2)

1. Delivery Schedule: Phase 1 production release requires a 6-week delivery cycle ending Feb 5.
2. Payment Infrastructure: All marketplace payouts and card billing must integrate with Stripe Connect (no Razorpay dependency).
3. Onboarding Scope: Public self-serve distributor registration with automated GST KYC verification.
4. Technical Constraints: Must run on PostgreSQL + Next.js with role-based access control and < 2s p95 page loads.
5. Budget Ceiling: Approved ceiling up to ₹3,20,000 if Stripe Connect and GST KYC automation are included.
6. Client Prerequisite: Client provides sandbox payment API credentials and historical SKU CSV at kickoff.`,
    },
  ],
};

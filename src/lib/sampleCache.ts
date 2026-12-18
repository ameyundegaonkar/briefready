import type {
  DiscoverySource,
  ProjectType,
  RawExtractionResponse,
  VerifiedBrief,
} from "../types/brief";
import { MULTI_DOC_CONFLICT_PRESET, WORKSPACE_SCENARIOS } from "./presets";

const SAMPLE_RAW_RESPONSES: Record<string, RawExtractionResponse> = {
  "b2b-saas-mvp": {
    projectTitle: "OpsPulse B2B SaaS MVP",
    projectType: "Web App",
    candidates: [
      {
        id: "req-1",
        slot: "goal",
        statement:
          "Give early-stage engineering managers a single workspace to triage incident follow-ups and sprint blockers without switching between five tools.",
        proposedStatus: "confirmed",
        exactQuote:
          "Give early-stage engineering managers a single workspace to triage incident follow-ups and sprint blockers without switching between five tools.",
        clarifyingQuestion: "",
      },
      {
        id: "req-2",
        slot: "targetUsers",
        statement: "Engineering leads and CTOs at 15-80 person SaaS startups.",
        proposedStatus: "confirmed",
        exactQuote:
          "Engineering leads and CTOs at 15-80 person SaaS startups.",
        clarifyingQuestion: "",
      },
      {
        id: "req-3",
        slot: "deliverables",
        statement:
          "Issue triage board with keyboard shortcuts (similar to Linear).",
        proposedStatus: "confirmed",
        exactQuote:
          "Issue triage board with keyboard shortcuts (similar to Linear)",
        clarifyingQuestion: "",
      },
      {
        id: "req-4",
        slot: "deliverables",
        statement: "Slack webhook alerts for P0 incidents.",
        proposedStatus: "confirmed",
        exactQuote: "Slack webhook alerts for P0 incidents",
        clarifyingQuestion: "",
      },
      {
        id: "req-5",
        slot: "deliverables",
        statement: "Analytics dashboard, notifications, role permissions, etc.",
        proposedStatus: "confirmed",
        exactQuote:
          "Analytics dashboard, notifications, role permissions, etc.",
        clarifyingQuestion: "",
      },
      {
        id: "req-6",
        slot: "deliverables",
        statement: "Onboarding flow and CSV import.",
        proposedStatus: "confirmed",
        exactQuote: "Onboarding flow and CSV import",
        clarifyingQuestion: "",
      },
      {
        id: "req-7",
        slot: "constraints",
        statement: "Must run on PostgreSQL + React, and support Google SSO login.",
        proposedStatus: "confirmed",
        exactQuote:
          "Must run on PostgreSQL + React, and support Google SSO login.",
        clarifyingQuestion: "",
      },
      {
        id: "req-8",
        slot: "timeline",
        statement: "MVP live by next Friday for investor demos.",
        proposedStatus: "confirmed",
        exactQuote: "we need the MVP live by next Friday for investor demos",
        clarifyingQuestion: "",
      },
      {
        id: "req-9",
        slot: "timeline",
        statement:
          "No rush if engineering needs until next month to polish things.",
        proposedStatus: "confirmed",
        exactQuote:
          "actually no rush if engineering needs until next month to polish things.",
        clarifyingQuestion: "",
      },
      {
        id: "req-10",
        slot: "approvalOwner",
        statement: "Meera handles technical sign-off.",
        proposedStatus: "confirmed",
        exactQuote: "Meera usually handles technical sign-off",
        clarifyingQuestion: "",
      },
      {
        id: "req-11",
        slot: "approvalOwner",
        statement: "Vikram signs off on UX.",
        proposedStatus: "confirmed",
        exactQuote: "Vikram signs off on UX.",
        clarifyingQuestion: "",
      },
    ],
    deliverablesChecklist: [
      {
        id: "deliv-1",
        item: "Issue triage board with keyboard shortcuts (similar to Linear)",
        exactQuote:
          "Issue triage board with keyboard shortcuts (similar to Linear)",
      },
      {
        id: "deliv-2",
        item: "Slack webhook alerts for P0 incidents",
        exactQuote: "Slack webhook alerts for P0 incidents",
      },
      {
        id: "deliv-3",
        item: "Analytics dashboard, notifications, role permissions, etc.",
        exactQuote:
          "Analytics dashboard, notifications, role permissions, etc.",
      },
      {
        id: "deliv-4",
        item: "Onboarding flow and CSV import",
        exactQuote: "Onboarding flow and CSV import",
      },
    ],
    detectedSlots: {
      goal: "Give early-stage engineering managers a single workspace to triage incident follow-ups and sprint blockers without switching between five tools.",
      deliverables: "Onboarding flow and CSV import",
      targetUsers: "Engineering leads and CTOs at 15-80 person SaaS startups.",
      timeline: "we need the MVP live by next Friday for investor demos",
      budget: "",
      constraints:
        "Must run on PostgreSQL + React, and support Google SSO login.",
      approvalOwner:
        "Meera usually handles technical sign-off while Vikram signs off on UX.",
    },
  },
  "hinglish-mobile-app": {
    projectTitle: "FitPulse Member Booking Mobile App",
    projectType: "Mobile App",
    candidates: [
      {
        id: "req-1",
        slot: "goal",
        statement:
          "Enable members to self-book class slots and perform QR check-in without calling reception.",
        proposedStatus: "confirmed",
        exactQuote:
          "main goal hai ki members khud class slot book kar sake aur QR check-in kare without calling reception.",
        clarifyingQuestion: "",
      },
      {
        id: "req-2",
        slot: "deliverables",
        statement:
          "iOS & Android React Native app with OTP login, class schedule calendar, and Razorpay pass renewal.",
        proposedStatus: "confirmed",
        exactQuote:
          "iOS & Android React Native app with OTP login, class schedule calendar, Razorpay pass renewal",
        clarifyingQuestion: "",
      },
      {
        id: "req-3",
        slot: "deliverables",
        statement: "Fast & user-friendly mobile app with Responsive layout.",
        proposedStatus: "confirmed",
        exactQuote: "fast & user-friendly mobile app chahiye",
        clarifyingQuestion: "",
      },
      {
        id: "req-4",
        slot: "budget",
        statement: "Approved budget is ₹45,000 fixed.",
        proposedStatus: "confirmed",
        exactQuote: "approved budget ₹45,000 fixed",
        clarifyingQuestion: "",
      },
      {
        id: "req-5",
        slot: "timeline",
        statement: "Launch ideally before Diwali ASAP.",
        proposedStatus: "unclear",
        exactQuote: "launch ideally Diwali se pehle ASAP chahiye.",
        clarifyingQuestion:
          "What exact calendar date before Diwali is your hard launch deadline?",
      },
    ],
    deliverablesChecklist: [
      {
        id: "deliv-1",
        item: "iOS & Android React Native app with OTP login & class calendar",
        exactQuote:
          "iOS & Android React Native app with OTP login, class schedule calendar",
      },
      {
        id: "deliv-2",
        item: "Razorpay pass renewal",
        exactQuote: "Razorpay pass renewal",
      },
      {
        id: "deliv-3",
        item: "Responsive layout",
        exactQuote: "Responsive layout.",
      },
    ],
    detectedSlots: {
      goal: "main goal hai ki members khud class slot book kar sake aur QR check-in kare without calling reception.",
      deliverables:
        "iOS & Android React Native app with OTP login, class schedule calendar, Razorpay pass renewal",
      targetUsers: "",
      timeline: "launch ideally Diwali se pehle ASAP chahiye.",
      budget: "approved budget ₹45,000 fixed",
      constraints: "",
      approvalOwner: "",
    },
  },
  "multi-stakeholder-thread": {
    projectTitle: "Kaveri Botanicals D2C Storefront Build",
    projectType: "Web App",
    candidates: [
      {
        id: "req-1",
        slot: "goal",
        statement:
          "Launch direct-to-consumer storefront to shift 40% of wholesale skin-care orders to direct online sales.",
        proposedStatus: "confirmed",
        exactQuote:
          "Launch our direct-to-consumer storefront to shift 40% of wholesale skin-care orders to direct online sales.",
        clarifyingQuestion: "",
      },
      {
        id: "req-2",
        slot: "deliverables",
        statement:
          "Shopify storefront configured for 45 SKUs across serums, cleansers, and gift kits, plus Razorpay + Stripe checkout and Order Tracking page.",
        proposedStatus: "confirmed",
        exactQuote:
          "A Shopify storefront configured for 45 SKUs across serums, cleansers, and gift kits, plus Razorpay + Stripe checkout and Order Tracking page.",
        clarifyingQuestion: "",
      },
      {
        id: "req-3",
        slot: "targetUsers",
        statement: "Urban skincare buyers aged 24-45 in Tier-1 cities.",
        proposedStatus: "confirmed",
        exactQuote: "Urban skincare buyers aged 24-45 in Tier-1 cities.",
        clarifyingQuestion: "",
      },
      {
        id: "req-4",
        slot: "timeline",
        statement:
          "Firm November 15 launch date ahead of the holiday gifting campaign.",
        proposedStatus: "confirmed",
        exactQuote:
          "Firm November 15 launch date ahead of the holiday gifting campaign.",
        clarifyingQuestion: "",
      },
      {
        id: "req-5",
        slot: "budget",
        statement: "Rohan approved ₹1,20,000 fixed project budget.",
        proposedStatus: "confirmed",
        exactQuote: "Rohan approved ₹1,20,000 fixed project budget",
        clarifyingQuestion: "",
      },
      {
        id: "req-6",
        slot: "budget",
        statement: "Sneha noted ₹1,50,000 if custom ingredient quiz is included.",
        proposedStatus: "confirmed",
        exactQuote:
          "Sneha noted ₹1,50,000 if custom ingredient quiz is included.",
        clarifyingQuestion: "",
      },
      {
        id: "req-7",
        slot: "approvalOwner",
        statement: "Rohan reviews commercial scope.",
        proposedStatus: "confirmed",
        exactQuote: "Rohan reviews commercial scope",
        clarifyingQuestion: "",
      },
      {
        id: "req-8",
        slot: "approvalOwner",
        statement: "Sneha reviews visual brand sign-off.",
        proposedStatus: "confirmed",
        exactQuote: "Sneha reviews visual brand sign-off.",
        clarifyingQuestion: "",
      },
    ],
    deliverablesChecklist: [
      {
        id: "deliv-1",
        item: "Shopify storefront configured for 45 SKUs",
        exactQuote: "Shopify storefront configured for 45 SKUs",
      },
      {
        id: "deliv-2",
        item: "Razorpay + Stripe checkout and Order Tracking page",
        exactQuote: "Razorpay + Stripe checkout and Order Tracking page.",
      },
    ],
    detectedSlots: {
      goal: "Launch our direct-to-consumer storefront to shift 40% of wholesale skin-care orders to direct online sales.",
      deliverables:
        "A Shopify storefront configured for 45 SKUs across serums, cleansers, and gift kits, plus Razorpay + Stripe checkout and Order Tracking page.",
      targetUsers: "Urban skincare buyers aged 24-45 in Tier-1 cities.",
      timeline:
        "Firm November 15 launch date ahead of the holiday gifting campaign.",
      budget: "Rohan approved ₹1,20,000 fixed project budget",
      constraints: "",
      approvalOwner:
        "Rohan reviews commercial scope and Sneha reviews visual brand sign-off.",
    },
  },
  "dental-website": {
    projectTitle: "BrightSmile Dental Clinic Website",
    projectType: "Website",
    candidates: [
      {
        id: "den-1",
        slot: "goal",
        statement:
          "Increase online appointment inquiries from local families by 35%.",
        proposedStatus: "confirmed",
        exactQuote:
          "Increase online appointment inquiries from local families by 35%.",
        clarifyingQuestion: "",
      },
      {
        id: "den-2",
        slot: "targetUsers",
        statement: "New patients looking for cosmetic and pediatric dentistry.",
        proposedStatus: "confirmed",
        exactQuote:
          "new patients looking for cosmetic and pediatric dentistry.",
        clarifyingQuestion: "",
      },
      {
        id: "den-3",
        slot: "deliverables",
        statement:
          "5-page website (Home, Treatments, Doctors, Blog, Contact) with an online appointment booking form.",
        proposedStatus: "confirmed",
        exactQuote:
          "Home, Treatments, Doctors, Blog, and Contact with an online appointment booking form.",
        clarifyingQuestion: "",
      },
      {
        id: "den-4",
        slot: "deliverables",
        statement: "Modern and clean design on mobile and desktop.",
        proposedStatus: "confirmed",
        exactQuote: "Should look modern and clean on mobile and desktop.",
        clarifyingQuestion: "",
      },
      {
        id: "den-5",
        slot: "budget",
        statement: "₹45,000 fixed budget approved for the initial website build.",
        proposedStatus: "confirmed",
        exactQuote:
          "₹45,000 fixed budget approved for the initial website build.",
        clarifyingQuestion: "",
      },
      {
        id: "den-6",
        slot: "timeline",
        statement: "Go live by November 30 before the winter dental camp.",
        proposedStatus: "confirmed",
        exactQuote:
          "Go live by November 30 before our winter dental camp.",
        clarifyingQuestion: "",
      },
    ],
    deliverablesChecklist: [
      {
        id: "deliv-den-1",
        item: "5-page clinic site (Home, Treatments, Doctors, Blog, Contact)",
        exactQuote: "Home, Treatments, Doctors, Blog, and Contact",
      },
      {
        id: "deliv-den-2",
        item: "Online appointment booking form",
        exactQuote: "online appointment booking form.",
      },
      {
        id: "deliv-den-3",
        item: "Modern and clean layout across devices",
        exactQuote: "Should look modern and clean on mobile and desktop.",
      },
    ],
    detectedSlots: {
      goal: "Increase online appointment inquiries from local families by 35%.",
      deliverables:
        "Home, Treatments, Doctors, Blog, and Contact with an online appointment booking form.",
      targetUsers: "new patients looking for cosmetic and pediatric dentistry.",
      timeline: "Go live by November 30 before our winter dental camp.",
      budget: "₹45,000 fixed budget approved for the initial website build.",
      constraints: "",
      approvalOwner: "",
    },
  },
  "ops-sync-bot": {
    projectTitle: "Ops Sync Bot — Lead Routing Automation",
    projectType: "Automation Tool",
    candidates: [
      {
        id: "ops-1",
        slot: "goal",
        statement:
          "Route inbound B2B demo requests into HubSpot CRM and alert the assigned rep within seconds.",
        proposedStatus: "confirmed",
        exactQuote:
          "Route inbound B2B demo requests into HubSpot CRM and alert the assigned rep within seconds.",
        clarifyingQuestion: "",
      },
      {
        id: "ops-2",
        slot: "targetUsers",
        statement: "18 B2B SDRs and RevOps managers.",
        proposedStatus: "confirmed",
        exactQuote: "18 B2B SDRs and RevOps managers.",
        clarifyingQuestion: "",
      },
      {
        id: "ops-3",
        slot: "deliverables",
        statement:
          "Listen for Typeform webhooks, enrich domain via Clearbit, upsert HubSpot contact & deal records, and post Slack notifications in #inbound-leads.",
        proposedStatus: "confirmed",
        exactQuote:
          "Listen for Typeform submission webhooks, enrich company domain via Clearbit, upsert HubSpot contact & deal records, and post notifications in #inbound-leads.",
        clarifyingQuestion: "",
      },
      {
        id: "ops-4",
        slot: "constraints",
        statement:
          "Handle API rate limits gracefully with retry logic.",
        proposedStatus: "unclear",
        exactQuote: "Must handle API rate limits gracefully with retry logic.",
        clarifyingQuestion:
          "What exact retry count, backoff schedule, and dead-letter alert channel should trigger on rate-limit failures?",
      },
      {
        id: "ops-5",
        slot: "timeline",
        statement:
          "Target pilot launch by December 10 ahead of Q1 pipeline planning.",
        proposedStatus: "confirmed",
        exactQuote:
          "Target pilot launch by December 10 ahead of Q1 pipeline planning.",
        clarifyingQuestion: "",
      },
    ],
    deliverablesChecklist: [
      {
        id: "deliv-ops-1",
        item: "Typeform submission webhook listener + Clearbit domain enrichment",
        exactQuote:
          "Listen for Typeform submission webhooks, enrich company domain via Clearbit,",
      },
      {
        id: "deliv-ops-2",
        item: "HubSpot contact & deal upsert + #inbound-leads Slack notifications",
        exactQuote:
          "upsert HubSpot contact & deal records, and post notifications in #inbound-leads.",
      },
    ],
    detectedSlots: {
      goal: "Route inbound B2B demo requests into HubSpot CRM and alert the assigned rep within seconds.",
      deliverables:
        "Listen for Typeform submission webhooks, enrich company domain via Clearbit, upsert HubSpot contact & deal records, and post notifications in #inbound-leads.",
      targetUsers: "18 B2B SDRs and RevOps managers.",
      timeline:
        "Target pilot launch by December 10 ahead of Q1 pipeline planning.",
      budget: "",
      constraints: "",
      approvalOwner: "",
    },
  },
};

export function getCachedSampleExtraction(
  rawText: string
): RawExtractionResponse | null {
  const normalized = rawText.replace(/\r\n?/g, "\n").trim();
  for (const preset of WORKSPACE_SCENARIOS) {
    if (preset.rawText.replace(/\r\n?/g, "\n").trim() === normalized) {
      return SAMPLE_RAW_RESPONSES[preset.id] ?? null;
    }
  }
  return null;
}

const MULTI_DOC_CONFLICT_RAW: RawExtractionResponse = {
  projectTitle: "SwiftCart Wholesale Order Hub",
  projectType: "Web App",
  candidates: [
    {
      id: "req-md-1",
      slot: "goal",
      statement:
        "Consolidate distributor bulk orders and automated GST invoicing for 420 regional B2B retail partners.",
      proposedStatus: "confirmed",
      exactQuote:
        "Consolidate distributor bulk orders and automated GST invoicing for 420 regional B2B retail partners.",
      clarifyingQuestion: "",
      sourceId: "src-email-swiftcart",
    },
    {
      id: "req-md-2",
      slot: "targetUsers",
      statement:
        "420 regional distributors across West and South India placing repeat weekly restock orders.",
      proposedStatus: "confirmed",
      exactQuote:
        "420 regional distributors across West and South India placing repeat weekly restock orders.",
      clarifyingQuestion: "",
      sourceId: "src-transcript-swiftcart",
    },
    {
      id: "req-md-3",
      slot: "deliverables",
      statement:
        "CSV bulk order import, distributor price-tier catalog, and WhatsApp dispatch alerts.",
      proposedStatus: "confirmed",
      exactQuote:
        "CSV bulk order import, distributor price-tier catalog, and WhatsApp dispatch alerts.",
      clarifyingQuestion: "",
      sourceId: "src-transcript-swiftcart",
    },
    {
      id: "req-md-4",
      slot: "deliverables",
      statement:
        "Invite-only onboarding handled by internal ops team with no public self-signup flow.",
      proposedStatus: "confirmed",
      exactQuote:
        "Invite-only onboarding handled by internal ops team—no public self-signup flow.",
      clarifyingQuestion: "",
      sourceId: "src-transcript-swiftcart",
    },
    {
      id: "req-md-5",
      slot: "deliverables",
      statement:
        "Public self-serve distributor registration with automated GST KYC verification.",
      proposedStatus: "confirmed",
      exactQuote:
        "Public self-serve distributor registration with automated GST KYC verification.",
      clarifyingQuestion: "",
      sourceId: "src-spec-swiftcart",
    },
    {
      id: "req-md-6",
      slot: "timeline",
      statement: "Launch MVP within 3 weeks (by Jan 15) for distributor summit.",
      proposedStatus: "confirmed",
      exactQuote:
        "We must launch the MVP within 3 weeks (by Jan 15) for our annual distributor summit.",
      clarifyingQuestion: "",
      sourceId: "src-email-swiftcart",
    },
    {
      id: "req-md-7",
      slot: "timeline",
      statement:
        "Phase 1 production release requires a 6-week delivery cycle ending Feb 5.",
      proposedStatus: "confirmed",
      exactQuote:
        "Phase 1 production release requires a 6-week delivery cycle ending Feb 5.",
      clarifyingQuestion: "",
      sourceId: "src-spec-swiftcart",
    },
    {
      id: "req-md-8",
      slot: "constraints",
      statement:
        "Use Razorpay exclusively for all UPI, netbanking, and card settlements.",
      proposedStatus: "confirmed",
      exactQuote:
        "Use Razorpay exclusively for all UPI, netbanking, and card settlements.",
      clarifyingQuestion: "",
      sourceId: "src-email-swiftcart",
    },
    {
      id: "req-md-9",
      slot: "constraints",
      statement:
        "Integrate all marketplace payouts and card billing with Stripe Connect (no Razorpay dependency).",
      proposedStatus: "confirmed",
      exactQuote:
        "All marketplace payouts and card billing must integrate with Stripe Connect (no Razorpay dependency).",
      clarifyingQuestion: "",
      sourceId: "src-spec-swiftcart",
    },
    {
      id: "req-md-10",
      slot: "constraints",
      statement:
        "PostgreSQL + Next.js with role-based access control and < 2s p95 page loads.",
      proposedStatus: "confirmed",
      exactQuote:
        "Must run on PostgreSQL + Next.js with role-based access control and < 2s p95 page loads.",
      clarifyingQuestion: "",
      sourceId: "src-spec-swiftcart",
    },
    {
      id: "req-md-11",
      slot: "budget",
      statement: "₹2,50,000 fixed MVP budget approved in client kickoff email.",
      proposedStatus: "confirmed",
      exactQuote: "₹2,50,000 fixed MVP budget approved",
      clarifyingQuestion: "",
      sourceId: "src-email-swiftcart",
    },
    {
      id: "req-md-12",
      slot: "budget",
      statement:
        "Budget ceiling up to ₹3,20,000 if Stripe Connect and GST KYC automation are included.",
      proposedStatus: "confirmed",
      exactQuote:
        "Approved ceiling up to ₹3,20,000 if Stripe Connect and GST KYC automation are included.",
      clarifyingQuestion: "",
      sourceId: "src-spec-swiftcart",
    },
    {
      id: "req-md-13",
      slot: "approvalOwner",
      statement: "Priya Sharma owns commercial budget sign-off.",
      proposedStatus: "confirmed",
      exactQuote: "Priya Sharma owns commercial budget sign-off.",
      clarifyingQuestion: "",
      sourceId: "src-email-swiftcart",
    },
    {
      id: "req-md-14",
      slot: "approvalOwner",
      statement: "Arjun Mehta handles technical architecture sign-off.",
      proposedStatus: "confirmed",
      exactQuote: "Arjun Mehta handles technical architecture sign-off.",
      clarifyingQuestion: "",
      sourceId: "src-transcript-swiftcart",
    },
  ],
  deliverablesChecklist: [
    {
      id: "deliv-md-1",
      item: "CSV bulk order import",
      exactQuote: "CSV bulk order import",
      sourceId: "src-transcript-swiftcart",
    },
    {
      id: "deliv-md-2",
      item: "Distributor price-tier catalog",
      exactQuote: "distributor price-tier catalog",
      sourceId: "src-transcript-swiftcart",
    },
    {
      id: "deliv-md-3",
      item: "WhatsApp dispatch alerts",
      exactQuote: "WhatsApp dispatch alerts.",
      sourceId: "src-transcript-swiftcart",
    },
    {
      id: "deliv-md-4",
      item: "Role-based access control on PostgreSQL + Next.js",
      exactQuote: "PostgreSQL + Next.js with role-based access control",
      sourceId: "src-spec-swiftcart",
    },
  ],
  assumptions: [
    {
      id: "assump-md-1",
      statement:
        "Client provides sandbox payment API credentials and historical SKU CSV at kickoff.",
      exactQuote:
        "Client provides sandbox payment API credentials and historical SKU CSV at kickoff.",
      sourceId: "src-spec-swiftcart",
    },
  ],
  conflicts: [
    {
      id: "conflict-md-timeline",
      topic: "Launch Timeline",
      slot: "timeline",
      severity: "high",
      claimA: {
        sourceId: "src-email-swiftcart",
        quote:
          "We must launch the MVP within 3 weeks (by Jan 15) for our annual distributor summit.",
      },
      claimB: {
        sourceId: "src-spec-swiftcart",
        quote:
          "Phase 1 production release requires a 6-week delivery cycle ending Feb 5.",
      },
      recommendedResolution:
        "Confirm whether Jan 15 (3 weeks) is a hard summit deadline requiring phased scope or if Feb 5 (6 weeks) governs launch.",
    },
    {
      id: "conflict-md-gateway",
      topic: "Payment Gateway",
      slot: "constraints",
      severity: "high",
      claimA: {
        sourceId: "src-email-swiftcart",
        quote:
          "Use Razorpay exclusively for all UPI, netbanking, and card settlements.",
      },
      claimB: {
        sourceId: "src-spec-swiftcart",
        quote:
          "All marketplace payouts and card billing must integrate with Stripe Connect (no Razorpay dependency).",
      },
      recommendedResolution:
        "Confirm single payment provider (Razorpay vs. Stripe Connect) before checkout integration starts.",
    },
    {
      id: "conflict-md-onboarding",
      topic: "Onboarding & Access Model",
      slot: "deliverables",
      severity: "medium",
      claimA: {
        sourceId: "src-transcript-swiftcart",
        quote:
          "Invite-only onboarding handled by internal ops team—no public self-signup flow.",
      },
      claimB: {
        sourceId: "src-spec-swiftcart",
        quote:
          "Public self-serve distributor registration with automated GST KYC verification.",
      },
      recommendedResolution:
        "Decide if Phase 1 uses ops-managed invite-only access or public self-registration with GST KYC.",
    },
    {
      id: "conflict-md-budget",
      topic: "Approved Budget",
      slot: "budget",
      severity: "high",
      claimA: {
        sourceId: "src-email-swiftcart",
        quote: "₹2,50,000 fixed MVP budget approved",
      },
      claimB: {
        sourceId: "src-spec-swiftcart",
        quote:
          "Approved ceiling up to ₹3,20,000 if Stripe Connect and GST KYC automation are included.",
      },
      recommendedResolution:
        "Lock either the ₹2,50,000 baseline or the ₹3,20,000 expanded cap matching the chosen payment & onboarding scope.",
    },
  ],
  detectedSlots: {
    goal: "Consolidate distributor bulk orders and automated GST invoicing for 420 regional B2B retail partners.",
    deliverables:
      "CSV bulk order import, distributor price-tier catalog, and WhatsApp dispatch alerts.",
    targetUsers:
      "420 regional distributors across West and South India placing repeat weekly restock orders.",
    timeline:
      "We must launch the MVP within 3 weeks (by Jan 15) for our annual distributor summit.",
    budget: "₹2,50,000 fixed MVP budget approved",
    constraints:
      "Must run on PostgreSQL + Next.js with role-based access control and < 2s p95 page loads.",
    approvalOwner: "Priya Sharma owns commercial budget sign-off.",
  },
};

export function getCachedMultiSourceExtraction(
  sources: DiscoverySource[]
): RawExtractionResponse | null {
  if (sources.length !== MULTI_DOC_CONFLICT_PRESET.sources.length) {
    return null;
  }
  const matches = MULTI_DOC_CONFLICT_PRESET.sources.every((presetSrc, idx) => {
    const candidate = sources[idx];
    return (
      candidate &&
      candidate.text.replace(/\r\n?/g, "\n").trim() ===
        presetSrc.text.replace(/\r\n?/g, "\n").trim()
    );
  });
  return matches ? MULTI_DOC_CONFLICT_RAW : null;
}

export interface SampleReplyPreset {
  id: string;
  label: string;
  projectType: ProjectType;
  description: string;
  replyText: string;
  rawExtraction: RawExtractionResponse;
}

export const SAMPLE_CLIENT_REPLIES: readonly SampleReplyPreset[] = [
  {
    id: "reply-opspulse-mvp",
    label: "OpsPulse B2B SaaS Reply (Web App)",
    projectType: "Web App",
    description:
      "Resolves timeline conflict to Dec 12, locks ₹3,50,000 budget and Meera's sole sign-off, and narrows deliverables.",
    replyText: `Quick alignment from Vikram & Meera on OpsPulse:
- Timeline resolved: Commit to a firm December 12 beta launch (no Friday rush needed).
- Approved budget is ₹3,50,000 fixed for the MVP milestone.
- Final approval owner: Meera Iyer (CTO) holds single final sign-off for both technical and UX releases.
- Scope clarification: Replace the open analytics/etc. item with a 3-metric Sprint Blocker Dashboard (Open P0s, MTTR, Blocked PRs) and email digest alerts.`,
    rawExtraction: {
      projectTitle: "OpsPulse B2B SaaS MVP",
      projectType: "Web App",
      candidates: [
        {
          id: "rep-ops-1",
          slot: "timeline",
          statement: "Firm December 12 beta launch date.",
          proposedStatus: "confirmed",
          exactQuote: "Commit to a firm December 12 beta launch",
          clarifyingQuestion: "",
        },
        {
          id: "rep-ops-2",
          slot: "budget",
          statement: "Approved budget is ₹3,50,000 fixed for the MVP milestone.",
          proposedStatus: "confirmed",
          exactQuote:
            "Approved budget is ₹3,50,000 fixed for the MVP milestone.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-ops-3",
          slot: "approvalOwner",
          statement:
            "Meera Iyer (CTO) holds single final sign-off for technical and UX releases.",
          proposedStatus: "confirmed",
          exactQuote:
            "Meera Iyer (CTO) holds single final sign-off for both technical and UX releases.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-ops-4",
          slot: "deliverables",
          statement:
            "3-metric Sprint Blocker Dashboard (Open P0s, MTTR, Blocked PRs) and email digest alerts.",
          proposedStatus: "confirmed",
          exactQuote:
            "3-metric Sprint Blocker Dashboard (Open P0s, MTTR, Blocked PRs) and email digest alerts.",
          clarifyingQuestion: "",
        },
      ],
      deliverablesChecklist: [
        {
          id: "rep-deliv-ops-1",
          item: "3-metric Sprint Blocker Dashboard & email digest alerts",
          exactQuote:
            "3-metric Sprint Blocker Dashboard (Open P0s, MTTR, Blocked PRs) and email digest alerts.",
        },
      ],
      detectedSlots: {
        goal: "",
        deliverables:
          "3-metric Sprint Blocker Dashboard (Open P0s, MTTR, Blocked PRs) and email digest alerts.",
        targetUsers: "",
        timeline: "Commit to a firm December 12 beta launch",
        budget: "Approved budget is ₹3,50,000 fixed for the MVP milestone.",
        constraints: "",
        approvalOwner:
          "Meera Iyer (CTO) holds single final sign-off for both technical and UX releases.",
      },
    },
  },
  {
    id: "reply-hinglish-mobile",
    label: "FitPulse Hinglish Mobile Reply (Mobile App)",
    projectType: "Mobile App",
    description:
      "Confirms Oct 28 hard launch, active App Store & Play Console accounts, updates budget to ₹55,000 for push notifications, and locks Aarav sign-off.",
    replyText: `Hey! FitPulse ke open points confirm kar raha hoon:
- Hard launch deadline: October 28 confirm rakhte hain (TestFlight build by Oct 20).
- Budget update: FCM push notifications add karne ke liye budget ₹55,000 fixed approve kar diya hai.
- Constraints & Stores: iOS 16+ & Android 12+ with 360px mobile support; Apple Developer aur Google Play Console accounts active hain.
- Final sign-off owner: Aarav Kulkarni (Founder) will approve all releases.`,
    rawExtraction: {
      projectTitle: "FitPulse Member Booking Mobile App",
      projectType: "Mobile App",
      candidates: [
        {
          id: "rep-mob-1",
          slot: "timeline",
          statement:
            "Hard launch deadline confirmed for October 28 (TestFlight build by Oct 20).",
          proposedStatus: "confirmed",
          exactQuote:
            "Hard launch deadline: October 28 confirm rakhte hain (TestFlight build by Oct 20).",
          clarifyingQuestion: "",
        },
        {
          id: "rep-mob-2",
          slot: "budget",
          statement:
            "Budget updated to ₹55,000 fixed including FCM push notifications.",
          proposedStatus: "confirmed",
          exactQuote:
            "budget ₹55,000 fixed approve kar diya hai.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-mob-3",
          slot: "constraints",
          statement:
            "iOS 16+ & Android 12+ with 360px mobile support and active Apple Developer / Google Play Console accounts.",
          proposedStatus: "confirmed",
          exactQuote:
            "iOS 16+ & Android 12+ with 360px mobile support; Apple Developer aur Google Play Console accounts active hain.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-mob-4",
          slot: "deliverables",
          statement: "FCM push notifications added to the mobile app.",
          proposedStatus: "confirmed",
          exactQuote: "FCM push notifications add karne ke liye",
          clarifyingQuestion: "",
        },
        {
          id: "rep-mob-5",
          slot: "approvalOwner",
          statement: "Aarav Kulkarni (Founder) holds final sign-off.",
          proposedStatus: "confirmed",
          exactQuote:
            "Aarav Kulkarni (Founder) will approve all releases.",
          clarifyingQuestion: "",
        },
      ],
      deliverablesChecklist: [
        {
          id: "rep-deliv-mob-1",
          item: "FCM push notifications",
          exactQuote: "FCM push notifications",
        },
      ],
      detectedSlots: {
        goal: "",
        deliverables: "FCM push notifications",
        targetUsers: "",
        timeline:
          "Hard launch deadline: October 28 confirm rakhte hain (TestFlight build by Oct 20).",
        budget: "budget ₹55,000 fixed approve kar diya hai.",
        constraints:
          "iOS 16+ & Android 12+ with 360px mobile support; Apple Developer aur Google Play Console accounts active hain.",
        approvalOwner: "Aarav Kulkarni (Founder) will approve all releases.",
      },
    },
  },
  {
    id: "reply-multi-stakeholder",
    label: "Kaveri Multi-Stakeholder Reply (Web App)",
    projectType: "Web App",
    description:
      "Resolves ₹1,20,000 vs ₹1,50,000 budget conflict to ₹1,40,000, sets Rohan Mehta as single final sign-off, and locks Shopify Dawn constraints.",
    replyText: `Aligned internally with Rohan and Sneha on Kaveri Botanicals:
- Budget resolved: Approved ₹1,40,000 fixed budget including the custom ingredient quiz.
- Technical constraints: Build on Shopify Dawn theme with < 2.5s mobile LCP and Klaviyo email webhook sync.
- Approval owner resolved: Rohan Mehta holds single final sign-off authority for all launches.
- Still checking internally on whether GST invoicing integration is needed in Phase 1.`,
    rawExtraction: {
      projectTitle: "Kaveri Botanicals D2C Storefront Build",
      projectType: "Web App",
      candidates: [
        {
          id: "rep-ms-1",
          slot: "budget",
          statement:
            "Approved ₹1,40,000 fixed budget including the custom ingredient quiz.",
          proposedStatus: "confirmed",
          exactQuote:
            "Approved ₹1,40,000 fixed budget including the custom ingredient quiz.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-ms-2",
          slot: "constraints",
          statement:
            "Shopify Dawn theme with < 2.5s mobile LCP and Klaviyo email webhook sync.",
          proposedStatus: "confirmed",
          exactQuote:
            "Build on Shopify Dawn theme with < 2.5s mobile LCP and Klaviyo email webhook sync.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-ms-3",
          slot: "approvalOwner",
          statement:
            "Rohan Mehta holds single final sign-off authority for all launches.",
          proposedStatus: "confirmed",
          exactQuote:
            "Rohan Mehta holds single final sign-off authority for all launches.",
          clarifyingQuestion: "",
        },
      ],
      deliverablesChecklist: [
        {
          id: "rep-deliv-ms-1",
          item: "Custom ingredient quiz & Klaviyo email webhook sync",
          exactQuote: "custom ingredient quiz.",
        },
      ],
      detectedSlots: {
        goal: "",
        deliverables: "",
        targetUsers: "",
        timeline: "",
        budget:
          "Approved ₹1,40,000 fixed budget including the custom ingredient quiz.",
        constraints:
          "Build on Shopify Dawn theme with < 2.5s mobile LCP and Klaviyo email webhook sync.",
        approvalOwner:
          "Rohan Mehta holds single final sign-off authority for all launches.",
      },
    },
  },
  {
    id: "reply-website-general",
    label: "Website Follow-Up Reply",
    projectType: "Website",
    description:
      "Confirms ₹45,000 budget, Dec 18 launch, Dr. Priya Nair sign-off, and WordPress CMS.",
    replyText: `Hi! Following up on your questions:
- Approved budget is ₹45,000 fixed (50% advance, 50% on launch).
- Firm December 18 launch date ahead of opening.
- Please build a 6-page WordPress CMS site with AA contrast matching our #0F766E palette.
- Final sign-off owner will be Dr. Priya Nair.`,
    rawExtraction: {
      projectTitle: "Website Scope",
      projectType: "Website",
      candidates: [
        {
          id: "rep-web-1",
          slot: "budget",
          statement: "Approved budget is ₹45,000 fixed (50% advance, 50% on launch).",
          proposedStatus: "confirmed",
          exactQuote:
            "Approved budget is ₹45,000 fixed (50% advance, 50% on launch).",
          clarifyingQuestion: "",
        },
        {
          id: "rep-web-2",
          slot: "timeline",
          statement: "Firm December 18 launch date.",
          proposedStatus: "confirmed",
          exactQuote: "Firm December 18 launch date",
          clarifyingQuestion: "",
        },
        {
          id: "rep-web-3",
          slot: "deliverables",
          statement: "6-page WordPress CMS site.",
          proposedStatus: "confirmed",
          exactQuote: "6-page WordPress CMS site",
          clarifyingQuestion: "",
        },
        {
          id: "rep-web-4",
          slot: "constraints",
          statement: "AA contrast matching #0F766E palette on WordPress CMS.",
          proposedStatus: "confirmed",
          exactQuote: "AA contrast matching our #0F766E palette.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-web-5",
          slot: "approvalOwner",
          statement: "Dr. Priya Nair is the final sign-off owner.",
          proposedStatus: "confirmed",
          exactQuote: "Final sign-off owner will be Dr. Priya Nair.",
          clarifyingQuestion: "",
        },
      ],
      deliverablesChecklist: [
        {
          id: "rep-deliv-web-1",
          item: "6-page WordPress CMS site",
          exactQuote: "6-page WordPress CMS site",
        },
      ],
      detectedSlots: {
        goal: "",
        deliverables: "6-page WordPress CMS site",
        targetUsers: "",
        timeline: "Firm December 18 launch date",
        budget:
          "Approved budget is ₹45,000 fixed (50% advance, 50% on launch).",
        constraints: "AA contrast matching our #0F766E palette.",
        approvalOwner: "Final sign-off owner will be Dr. Priya Nair.",
      },
    },
  },
  {
    id: "reply-automation-tool",
    label: "Automation Tool Reply",
    projectType: "Automation Tool",
    description:
      "Confirms webhook trigger, HubSpot/Slack APIs, 500 runs/day volume, ₹85,000 budget, and Dec 10 launch.",
    replyText: `Here are the automation answers you asked for:
- Trigger & Volume: Trigger on HubSpot deal-stage webhook (~500 runs/day, < 10s latency).
- Error handling: Retry failed calls 3x and post failures to #ops-alerts on Slack.
- Budget & Deadline: Approved budget is ₹85,000 fixed; firm delivery by December 10.
- Final sign-off owner: Kabir Menon (RevOps Lead).`,
    rawExtraction: {
      projectTitle: "Automation Workflow",
      projectType: "Automation Tool",
      candidates: [
        {
          id: "rep-auto-1",
          slot: "deliverables",
          statement:
            "HubSpot deal-stage webhook trigger (~500 runs/day, < 10s latency) with 3x retry and Slack #ops-alerts error alerts.",
          proposedStatus: "confirmed",
          exactQuote:
            "Trigger on HubSpot deal-stage webhook (~500 runs/day, < 10s latency).",
          clarifyingQuestion: "",
        },
        {
          id: "rep-auto-2",
          slot: "constraints",
          statement:
            "Retry failed calls 3x and post failures to #ops-alerts on Slack.",
          proposedStatus: "confirmed",
          exactQuote:
            "Retry failed calls 3x and post failures to #ops-alerts on Slack.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-auto-3",
          slot: "budget",
          statement: "Approved budget is ₹85,000 fixed.",
          proposedStatus: "confirmed",
          exactQuote: "Approved budget is ₹85,000 fixed;",
          clarifyingQuestion: "",
        },
        {
          id: "rep-auto-4",
          slot: "timeline",
          statement: "Firm delivery by December 10.",
          proposedStatus: "confirmed",
          exactQuote: "firm delivery by December 10.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-auto-5",
          slot: "approvalOwner",
          statement: "Kabir Menon (RevOps Lead) holds final sign-off.",
          proposedStatus: "confirmed",
          exactQuote: "Final sign-off owner: Kabir Menon (RevOps Lead).",
          clarifyingQuestion: "",
        },
      ],
      deliverablesChecklist: [
        {
          id: "rep-deliv-auto-1",
          item: "HubSpot webhook sync with Slack #ops-alerts error retries",
          exactQuote:
            "Retry failed calls 3x and post failures to #ops-alerts on Slack.",
        },
      ],
      detectedSlots: {
        goal: "",
        deliverables:
          "Trigger on HubSpot deal-stage webhook (~500 runs/day, < 10s latency).",
        targetUsers: "",
        timeline: "firm delivery by December 10.",
        budget: "Approved budget is ₹85,000 fixed;",
        constraints:
          "Retry failed calls 3x and post failures to #ops-alerts on Slack.",
        approvalOwner: "Final sign-off owner: Kabir Menon (RevOps Lead).",
      },
    },
  },
];

export function getRecommendedSampleReply(
  brief: VerifiedBrief | null
): SampleReplyPreset {
  if (!brief) return SAMPLE_CLIENT_REPLIES[0];

  const title = brief.projectTitle.toLowerCase();
  if (title.includes("opspulse") || brief.rawText.includes("OpsPulse")) {
    return SAMPLE_CLIENT_REPLIES[0];
  }
  if (title.includes("fitpulse") || brief.rawText.includes("FitPulse")) {
    return SAMPLE_CLIENT_REPLIES[1];
  }
  if (title.includes("kaveri") || brief.rawText.includes("Kaveri Botanicals")) {
    return SAMPLE_CLIENT_REPLIES[2];
  }

  const pType = brief.projectType ?? "General Software";
  const byType = SAMPLE_CLIENT_REPLIES.find((r) => r.projectType === pType);
  return byType ?? SAMPLE_CLIENT_REPLIES[0];
}

export function getCachedSampleReplyExtraction(
  replyText: string
): RawExtractionResponse | null {
  const normalized = replyText.replace(/\r\n?/g, "\n").trim();
  for (const preset of SAMPLE_CLIENT_REPLIES) {
    if (preset.replyText.replace(/\r\n?/g, "\n").trim() === normalized) {
      return preset.rawExtraction;
    }
  }
  return null;
}

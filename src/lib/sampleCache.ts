import type { RawExtractionResponse } from "../types/brief";
import { SAMPLE_PRESETS } from "./presets";

const SAMPLE_RAW_RESPONSES: Record<string, RawExtractionResponse> = {
  "whatsapp-dental-redesign": {
    projectTitle: "Aura Dental Studio Website Redesign",
    projectType: "Website",
    candidates: [
      {
        id: "req-1",
        slot: "goal",
        statement:
          "Increase confirmed clinic bookings online instead of handling inquiries via WhatsApp.",
        proposedStatus: "confirmed",
        exactQuote:
          "goal is basically to get more confirmed clinic bookings online instead of endless WhatsApp back-and-forth.",
        clarifyingQuestion: "",
      },
      {
        id: "req-2",
        slot: "targetUsers",
        statement:
          "Families and young professionals in South Mumbai seeking cosmetic or routine dental care.",
        proposedStatus: "confirmed",
        exactQuote:
          "mainly targeting families and young professionals in South Mumbai looking for cosmetic or routine dental care.",
        clarifyingQuestion: "",
      },
      {
        id: "req-3",
        slot: "deliverables",
        statement:
          "5-page website (Home, Treatments, Doctors, Gallery, Contact) with an online appointment booking form that emails the front desk.",
        proposedStatus: "confirmed",
        exactQuote:
          "we definitely want a 5-page site (Home, Treatments, Doctors, Gallery, Contact) plus an online appointment booking form that emails our front desk.",
        clarifyingQuestion: "",
      },
      {
        id: "req-4",
        slot: "deliverables",
        statement: "Modern, clean website redesign.",
        proposedStatus: "confirmed",
        exactQuote: "we really need a modern, clean website redesign ASAP",
        clarifyingQuestion: "",
      },
      {
        id: "req-5",
        slot: "timeline",
        statement: "Complete website redesign ASAP before the new clinic wing opens.",
        proposedStatus: "unclear",
        exactQuote:
          "we really need a modern, clean website redesign ASAP before our new clinic wing opens.",
        clarifyingQuestion:
          "What exact calendar date does the new clinic wing open, and what is your firm target launch date?",
      },
    ],
    deliverablesChecklist: [
      {
        id: "deliv-1",
        item: "5-page site (Home, Treatments, Doctors, Gallery, Contact)",
        exactQuote:
          "5-page site (Home, Treatments, Doctors, Gallery, Contact)",
      },
      {
        id: "deliv-2",
        item: "Online appointment booking form emailing front desk",
        exactQuote:
          "online appointment booking form that emails our front desk",
      },
      {
        id: "deliv-3",
        item: "Modern, clean website redesign",
        exactQuote: "modern, clean website redesign",
      },
    ],
    detectedSlots: {
      goal: "goal is basically to get more confirmed clinic bookings online instead of endless WhatsApp back-and-forth.",
      deliverables:
        "5-page site (Home, Treatments, Doctors, Gallery, Contact) plus an online appointment booking form that emails our front desk.",
      targetUsers:
        "mainly targeting families and young professionals in South Mumbai looking for cosmetic or routine dental care.",
      timeline: "ASAP before our new clinic wing opens.",
      budget: "",
      constraints: "",
      approvalOwner: "",
    },
  },
  "partial-ecommerce-email": {
    projectTitle: "Kaveri Botanicals D2C Storefront Build",
    projectType: "Web App",
    candidates: [
      {
        id: "req-1",
        slot: "goal",
        statement:
          "Launch a direct-to-consumer storefront to shift 40% of wholesale skin-care orders to direct online sales.",
        proposedStatus: "confirmed",
        exactQuote:
          "launching our direct-to-consumer storefront for Kaveri Botanicals so we can shift 40% of our wholesale skin-care orders to direct online sales.",
        clarifyingQuestion: "",
      },
      {
        id: "req-2",
        slot: "deliverables",
        statement:
          "Shopify storefront configured for 45 SKUs across serums, cleansers, and gift kits.",
        proposedStatus: "confirmed",
        exactQuote:
          "A Shopify storefront configured for 45 SKUs across serums, cleansers, and gift kits.",
        clarifyingQuestion: "",
      },
      {
        id: "req-3",
        slot: "deliverables",
        statement:
          "Dual payment checkout integrating Razorpay for domestic UPI/cards and Stripe for international orders.",
        proposedStatus: "confirmed",
        exactQuote:
          "Dual payment integration supporting Razorpay for domestic UPI/cards and Stripe for international orders.",
        clarifyingQuestion: "",
      },
      {
        id: "req-4",
        slot: "deliverables",
        statement:
          "Core pages: Homepage, Collection Grid, Product Detail Pages with ingredient tabs, Cart Drawer, and Order Tracking page.",
        proposedStatus: "confirmed",
        exactQuote:
          "Homepage, Collection Grid, Product Detail Pages with ingredient tabs, Cart Drawer, and Order Tracking page.",
        clarifyingQuestion: "",
      },
      {
        id: "req-5",
        slot: "timeline",
        statement: "Firm November 15 launch date ahead of the holiday gifting campaign.",
        proposedStatus: "confirmed",
        exactQuote:
          "Firm November 15 launch date ahead of the holiday gifting campaign.",
        clarifyingQuestion: "",
      },
      {
        id: "req-6",
        slot: "budget",
        statement:
          "$6,500 fixed project budget (50% kickoff, 50% on launch).",
        proposedStatus: "confirmed",
        exactQuote:
          "$6,500 fixed project budget (50% kickoff, 50% on launch).",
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
        item: "Razorpay (domestic UPI/cards) & Stripe (international) checkout",
        exactQuote:
          "Dual payment integration supporting Razorpay for domestic UPI/cards and Stripe for international orders.",
      },
      {
        id: "deliv-3",
        item: "Homepage, Collection Grid, Product Detail Pages with ingredient tabs, Cart Drawer, Order Tracking page",
        exactQuote:
          "Homepage, Collection Grid, Product Detail Pages with ingredient tabs, Cart Drawer, and Order Tracking page.",
      },
    ],
    detectedSlots: {
      goal: "shift 40% of our wholesale skin-care orders to direct online sales.",
      deliverables:
        "A Shopify storefront configured for 45 SKUs across serums, cleansers, and gift kits.",
      targetUsers: "",
      timeline:
        "Firm November 15 launch date ahead of the holiday gifting campaign.",
      budget: "$6,500 fixed project budget (50% kickoff, 50% on launch).",
      constraints: "",
      approvalOwner: "",
    },
  },
  "contradictory-mvp-notes": {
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
        statement:
          "Engineering leads and CTOs at 15-80 person SaaS startups.",
        proposedStatus: "confirmed",
        exactQuote:
          "Engineering leads and CTOs at 15-80 person SaaS startups.",
        clarifyingQuestion: "",
      },
      {
        id: "req-3",
        slot: "deliverables",
        statement: "Issue triage board with keyboard shortcuts (similar to Linear).",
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
        exactQuote: "Analytics dashboard, notifications, role permissions, etc.",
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
        exactQuote: "Must run on PostgreSQL + React, and support Google SSO login.",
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
        statement: "No rush if engineering needs until next month to polish things.",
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
        exactQuote: "Analytics dashboard, notifications, role permissions, etc.",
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
      constraints: "Must run on PostgreSQL + React, and support Google SSO login.",
      approvalOwner:
        "Meera usually handles technical sign-off while Vikram signs off on UX.",
    },
  },
};

/**
 * Returns a cached `RawExtractionResponse` when `rawText` matches one of the
 * built-in `SAMPLE_PRESETS`, avoiding unnecessary Gemini API quota usage.
 */
export function getCachedSampleExtraction(
  rawText: string
): RawExtractionResponse | null {
  const normalized = rawText.replace(/\r\n?/g, "\n").trim();
  for (const preset of SAMPLE_PRESETS) {
    if (preset.rawText.replace(/\r\n?/g, "\n").trim() === normalized) {
      return SAMPLE_RAW_RESPONSES[preset.id] ?? null;
    }
  }
  return null;
}

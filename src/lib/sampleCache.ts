import type {
  ProjectType,
  RawExtractionResponse,
  VerifiedBrief,
} from "../types/brief";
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
    id: "reply-whatsapp-dental",
    label: "Dental Studio Follow-Up (Website)",
    projectType: "Website",
    description:
      "Confirms ₹45,000 budget, Dec 18 launch, Dr. Priya Nair sign-off, switches to 6-page WordPress CMS, and leaves domain login pending.",
    replyText: `Hi! Following up on your questions for Aura Dental Studio:
- Approved budget is ₹45,000 fixed (50% advance, 50% on launch).
- Our new wing opens December 22, so we need a firm December 18 launch date.
- Please build a 6-page WordPress CMS site (adding a Pricing page) with clean AA contrast matching our teal #0F766E brand palette.
- Final sign-off owner will be Dr. Priya Nair.
- I'm still checking with our IT vendor for the GoDaddy domain login and will send that tomorrow.`,
    rawExtraction: {
      projectTitle: "Aura Dental Studio Website Redesign",
      projectType: "Website",
      candidates: [
        {
          id: "rep-dental-1",
          slot: "budget",
          statement: "Approved budget is ₹45,000 fixed (50% advance, 50% on launch).",
          proposedStatus: "confirmed",
          exactQuote: "Approved budget is ₹45,000 fixed (50% advance, 50% on launch).",
          clarifyingQuestion: "",
        },
        {
          id: "rep-dental-2",
          slot: "timeline",
          statement: "Firm December 18 launch date ahead of December 22 wing opening.",
          proposedStatus: "confirmed",
          exactQuote: "firm December 18 launch date.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-dental-3",
          slot: "deliverables",
          statement: "6-page WordPress CMS site adding a Pricing page.",
          proposedStatus: "confirmed",
          exactQuote: "6-page WordPress CMS site (adding a Pricing page)",
          clarifyingQuestion: "",
        },
        {
          id: "rep-dental-4",
          slot: "constraints",
          statement: "AA contrast matching teal #0F766E brand palette on WordPress CMS.",
          proposedStatus: "confirmed",
          exactQuote: "AA contrast matching our teal #0F766E brand palette.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-dental-5",
          slot: "approvalOwner",
          statement: "Dr. Priya Nair is the final sign-off owner.",
          proposedStatus: "confirmed",
          exactQuote: "Final sign-off owner will be Dr. Priya Nair.",
          clarifyingQuestion: "",
        },
      ],
      deliverablesChecklist: [
        {
          id: "rep-deliv-dental-1",
          item: "6-page WordPress CMS site (including Pricing page)",
          exactQuote: "6-page WordPress CMS site (adding a Pricing page)",
        },
      ],
      detectedSlots: {
        goal: "",
        deliverables: "6-page WordPress CMS site (adding a Pricing page)",
        targetUsers: "",
        timeline: "firm December 18 launch date.",
        budget: "Approved budget is ₹45,000 fixed (50% advance, 50% on launch).",
        constraints: "AA contrast matching our teal #0F766E brand palette.",
        approvalOwner: "Final sign-off owner will be Dr. Priya Nair.",
      },
    },
  },
  {
    id: "reply-ecommerce-kaveri",
    label: "Kaveri E-Commerce Follow-Up (Web App)",
    projectType: "Web App",
    description:
      "Resolves target audience, constraints, and Rohan Mehta sign-off, while updating budget from $6,500 to $7,200.",
    replyText: `Hi team, answers below for Kaveri Botanicals:
- Target audience: Urban skincare shoppers aged 24-45 across Tier-1 Indian cities and NRIs in Singapore/UK.
- Updated budget: We increased the approved budget to $7,200 fixed to include Klaviyo abandoned-cart emails.
- Technical constraints: Must use Shopify Dawn theme with < 2.5s LCP on mobile and preserve our existing Instagram handles/SKUs.
- Final approval owner: Rohan Mehta (Founder) signs off on all releases.
- Still checking internally on whether GST invoicing integration is needed in Phase 1.`,
    rawExtraction: {
      projectTitle: "Kaveri Botanicals D2C Storefront Build",
      projectType: "Web App",
      candidates: [
        {
          id: "rep-ecom-1",
          slot: "targetUsers",
          statement:
            "Urban skincare shoppers aged 24-45 across Tier-1 Indian cities and NRIs in Singapore/UK.",
          proposedStatus: "confirmed",
          exactQuote:
            "Urban skincare shoppers aged 24-45 across Tier-1 Indian cities and NRIs in Singapore/UK.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-ecom-2",
          slot: "budget",
          statement:
            "Approved budget updated to $7,200 fixed including Klaviyo abandoned-cart emails.",
          proposedStatus: "confirmed",
          exactQuote:
            "increased the approved budget to $7,200 fixed to include Klaviyo abandoned-cart emails.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-ecom-3",
          slot: "constraints",
          statement:
            "Shopify Dawn theme with < 2.5s LCP on mobile preserving existing Instagram handles/SKUs.",
          proposedStatus: "confirmed",
          exactQuote:
            "Must use Shopify Dawn theme with < 2.5s LCP on mobile and preserve our existing Instagram handles/SKUs.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-ecom-4",
          slot: "approvalOwner",
          statement: "Rohan Mehta (Founder) holds sole final sign-off.",
          proposedStatus: "confirmed",
          exactQuote: "Rohan Mehta (Founder) signs off on all releases.",
          clarifyingQuestion: "",
        },
      ],
      deliverablesChecklist: [
        {
          id: "rep-deliv-ecom-1",
          item: "Klaviyo abandoned-cart email integration",
          exactQuote: "Klaviyo abandoned-cart emails.",
        },
      ],
      detectedSlots: {
        goal: "",
        deliverables: "",
        targetUsers:
          "Urban skincare shoppers aged 24-45 across Tier-1 Indian cities and NRIs in Singapore/UK.",
        timeline: "",
        budget:
          "increased the approved budget to $7,200 fixed to include Klaviyo abandoned-cart emails.",
        constraints:
          "Must use Shopify Dawn theme with < 2.5s LCP on mobile and preserve our existing Instagram handles/SKUs.",
        approvalOwner: "Rohan Mehta (Founder) signs off on all releases.",
      },
    },
  },
  {
    id: "reply-opspulse-mvp",
    label: "OpsPulse SaaS Follow-Up (Web App)",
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
    id: "reply-mobile-app",
    label: "Mobile App Client Follow-Up",
    projectType: "Mobile App",
    description:
      "Confirms iOS + Android React Native build, TestFlight/Play Console access, ₹4,80,000 budget, Jan 20 launch, and push notifications.",
    replyText: `Hi! Confirming the open mobile app points:
- Target OS: Build cross-platform in React Native for iOS 16+ and Android 12+.
- Store accounts: Both Apple Developer and Google Play Console accounts are active and ready for invite.
- Budget & Timeline: Approved budget is ₹4,80,000 fixed with a firm January 20 store submission deadline.
- Features: Include FCM push notifications for booking reminders; offline mode is deferred to v2.
- Final sign-off owner: Ananya Verma (Product Head).`,
    rawExtraction: {
      projectTitle: "Mobile App Scope",
      projectType: "Mobile App",
      candidates: [
        {
          id: "rep-mob-1",
          slot: "constraints",
          statement:
            "React Native for iOS 16+ and Android 12+ with active Apple Developer and Google Play Console accounts.",
          proposedStatus: "confirmed",
          exactQuote: "React Native for iOS 16+ and Android 12+.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-mob-2",
          slot: "budget",
          statement: "Approved budget is ₹4,80,000 fixed.",
          proposedStatus: "confirmed",
          exactQuote: "Approved budget is ₹4,80,000 fixed",
          clarifyingQuestion: "",
        },
        {
          id: "rep-mob-3",
          slot: "timeline",
          statement: "Firm January 20 store submission deadline.",
          proposedStatus: "confirmed",
          exactQuote: "firm January 20 store submission deadline.",
          clarifyingQuestion: "",
        },
        {
          id: "rep-mob-4",
          slot: "deliverables",
          statement: "FCM push notifications for booking reminders (offline deferred).",
          proposedStatus: "confirmed",
          exactQuote: "FCM push notifications for booking reminders;",
          clarifyingQuestion: "",
        },
        {
          id: "rep-mob-5",
          slot: "approvalOwner",
          statement: "Ananya Verma (Product Head) is the final sign-off owner.",
          proposedStatus: "confirmed",
          exactQuote: "Final sign-off owner: Ananya Verma (Product Head).",
          clarifyingQuestion: "",
        },
      ],
      deliverablesChecklist: [
        {
          id: "rep-deliv-mob-1",
          item: "FCM push notifications for booking reminders",
          exactQuote: "FCM push notifications for booking reminders;",
        },
      ],
      detectedSlots: {
        goal: "",
        deliverables: "FCM push notifications for booking reminders;",
        targetUsers: "",
        timeline: "firm January 20 store submission deadline.",
        budget: "Approved budget is ₹4,80,000 fixed",
        constraints: "React Native for iOS 16+ and Android 12+.",
        approvalOwner: "Final sign-off owner: Ananya Verma (Product Head).",
      },
    },
  },
  {
    id: "reply-automation-tool",
    label: "Automation Tool Follow-Up",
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
          statement: "Retry failed calls 3x and post failures to #ops-alerts on Slack.",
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

/**
 * Selects the best-matching sample client reply for the active v1 brief based
 * on title/source match first, then `projectType` fallback.
 */
export function getRecommendedSampleReply(
  brief: VerifiedBrief | null
): SampleReplyPreset {
  if (!brief) return SAMPLE_CLIENT_REPLIES[0];

  const title = brief.projectTitle.toLowerCase();
  if (title.includes("dental") || brief.rawText.includes("Aura Dental Studio")) {
    return SAMPLE_CLIENT_REPLIES[0];
  }
  if (title.includes("kaveri") || brief.rawText.includes("Kaveri Botanicals")) {
    return SAMPLE_CLIENT_REPLIES[1];
  }
  if (title.includes("opspulse") || brief.rawText.includes("OpsPulse")) {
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

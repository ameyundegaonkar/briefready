export interface SamplePreset {
  id: string;
  label: string;
  sourceType: "Call Notes" | "WhatsApp Chat" | "Client Email";
  description: string;
  rawText: string;
}

export const SAMPLE_PRESETS: readonly SamplePreset[] = [
  {
    id: "b2b-saas-mvp",
    label: "B2B SaaS MVP",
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
    label: "Hinglish Mobile App",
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
    label: "Multi-Stakeholder Thread",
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
] as const;

export interface SamplePreset {
  id: string;
  label: string;
  sourceType: "WhatsApp Chat" | "Client Email" | "Call Notes";
  description: string;
  rawText: string;
}

export const SAMPLE_PRESETS: readonly SamplePreset[] = [
  {
    id: "whatsapp-dental-redesign",
    label: "Messy WhatsApp Redesign",
    sourceType: "WhatsApp Chat",
    description:
      "Casual WhatsApp messages with vague buzzwords ('modern, clean', 'ASAP') and missing budget, constraints, and approval owner.",
    rawText: `[10:14 AM] Priya (Aura Dental Studio): hey!! sorry for the late ping, we really need a modern, clean website redesign ASAP before our new clinic wing opens.
[10:15 AM] Priya (Aura Dental Studio): right now patients get confused trying to find our timings and services on phones. mainly targeting families and young professionals in South Mumbai looking for cosmetic or routine dental care.
[10:16 AM] Priya (Aura Dental Studio): we definitely want a 5-page site (Home, Treatments, Doctors, Gallery, Contact) plus an online appointment booking form that emails our front desk.
[10:17 AM] Priya (Aura Dental Studio): goal is basically to get more confirmed clinic bookings online instead of endless WhatsApp back-and-forth.
[10:18 AM] Priya (Aura Dental Studio): let me know how soon we can kick off! we can figure out the rest once you share a rough direction.`,
  },
  {
    id: "partial-ecommerce-email",
    label: "Partial E-Commerce Email",
    sourceType: "Client Email",
    description:
      "Structured client email with firm Shopify SKU count, payment gateways, and November 15 deadline, but missing target users, constraints, and sign-off owner.",
    rawText: `Subject: Storefront Build — Kaveri Botanicals D2C Launch

Hi team,

Following up on yesterday's intro call, we are moving forward with launching our direct-to-consumer storefront for Kaveri Botanicals so we can shift 40% of our wholesale skin-care orders to direct online sales.

Here is what we have locked in so far:
- Platform & Catalog: A Shopify storefront configured for 45 SKUs across serums, cleansers, and gift kits.
- Checkout: Dual payment integration supporting Razorpay for domestic UPI/cards and Stripe for international orders.
- Core Pages: Homepage, Collection Grid, Product Detail Pages with ingredient tabs, Cart Drawer, and Order Tracking page.
- Launch Date: Firm November 15 launch date ahead of the holiday gifting campaign.
- Approved Budget: $6,500 fixed project budget (50% kickoff, 50% on launch).

Please send over your onboarding checklist so we can get started this week.

Best,
Rohan Mehta
Founder, Kaveri Botanicals`,
  },
  {
    id: "contradictory-mvp-notes",
    label: "Contradictory Startup Call Notes",
    sourceType: "Call Notes",
    description:
      "Raw founder call notes with a direct timeline contradiction, unbounded scope ('etc.', 'similar to Linear'), and missing budget.",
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
] as const;

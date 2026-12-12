import type {
  DomainCheckItem,
  ProjectType,
  VerifiedRequirement,
} from "../types/brief";
import { findQuoteSpan } from "./verifier";

interface DomainCheckRule {
  id: string;
  label: string;
  question: string;
  pattern: RegExp;
}

const DOMAIN_CHECK_RULES: Record<ProjectType, readonly DomainCheckRule[]> = {
  Website: [
    {
      id: "web-sitemap",
      label: "Page Count / Sitemap",
      question:
        "Can you confirm the exact page count and final sitemap (e.g., Home, About, Services, Contact)?",
      pattern:
        /\b(\d+[-\s]?page|pages?|sitemap|navigation|home\s*page|landing\s*page|about|contact|treatments|gallery)\b/i,
    },
    {
      id: "web-copy-assets",
      label: "Copywriting & Assets Readiness",
      question:
        "Who is providing final written copy, photography, and brand assets, and when will they be ready?",
      pattern:
        /\b(copywriting|copy ready|brand assets|photography|images|figma|brand kit|logo provided|content provided)\b/i,
    },
    {
      id: "web-cms",
      label: "CMS vs. Static Build",
      question:
        "Do you need an editable CMS (e.g., WordPress, Webflow, Sanity) or a static marketing site?",
      pattern:
        /\b(cms|wordpress|webflow|shopify|sanity|contentful|strapi|static site|headless)\b/i,
    },
    {
      id: "web-hosting-domain",
      label: "Hosting & Domain Ownership",
      question:
        "Who owns the domain registrar and hosting account, and where should the site be deployed?",
      pattern:
        /\b(domain|dns|godaddy|namecheap|cloudflare|vercel|netlify|hosting|aws|cpanel)\b/i,
    },
    {
      id: "web-seo",
      label: "SEO & Analytics Basics",
      question:
        "Are on-page SEO metadata, redirects, and Google Analytics / Search Console setup included in scope?",
      pattern:
        /\b(seo|meta\s*tags|open\s*graph|schema\.org|sitemap\.xml|redirects|ga4|google analytics|search console)\b/i,
    },
  ],
  "Web App": [
    {
      id: "app-auth-rbac",
      label: "Auth & Roles (RBAC)",
      question:
        "Which authentication methods (email/password, Google SSO, magic link) and user roles/permissions are required?",
      pattern:
        /\b(auth|authentication|login|sso|oauth|rbac|role[- ]based|roles?|permissions?|admin|clerk|auth0)\b/i,
    },
    {
      id: "app-db-integrations",
      label: "Database & Integrations",
      question:
        "What database, third-party APIs, webhooks, or payment/CRM integrations are mandatory for launch?",
      pattern:
        /\b(postgres|postgresql|mysql|mongodb|supabase|firebase|database|api|webhook|stripe|razorpay|slack|crm|erp|csv)\b/i,
    },
    {
      id: "app-deployment",
      label: "Deployment & Hosting",
      question:
        "Where will the web app be hosted (e.g., Vercel, AWS, GCP, client VPC) and who manages production env secrets?",
      pattern:
        /\b(deploy|deployment|hosting|vercel|aws|gcp|azure|docker|kubernetes|vpc|cloud)\b/i,
    },
    {
      id: "app-breakpoints",
      label: "Responsive Breakpoints",
      question:
        "Which exact screen widths and devices must be supported (e.g., desktop >= 1280px, mobile 320px–375px)?",
      pattern:
        /\b(\d{3,4}px|desktop[- ]only|mobile[- ]first|tablet|breakpoint|safari|chrome|viewport)\b/i,
    },
  ],
  "Mobile App": [
    {
      id: "mob-os",
      label: "Target OS (iOS / Android)",
      question:
        "Should we ship for iOS, Android, or both via cross-platform (React Native / Flutter), and what minimum OS versions apply?",
      pattern:
        /\b(ios|android|cross[- ]platform|react native|flutter|swift|kotlin|iphone|ipad)\b/i,
    },
    {
      id: "mob-stores",
      label: "App Store & Play Console Accounts",
      question:
        "Do you already have active Apple Developer and Google Play Console accounts for submission?",
      pattern:
        /\b(app store|apple developer|google play|play store|testflight|play console)\b/i,
    },
    {
      id: "mob-push",
      label: "Push Notifications",
      question:
        "Are push notifications required, and which triggers (transactional alerts, reminders, marketing) should fire them?",
      pattern:
        /\b(push notifications?|fcm|apns|onesignal|firebase messaging|in[- ]app alerts)\b/i,
    },
    {
      id: "mob-offline",
      label: "Offline Support",
      question:
        "Does the app need offline caching/sync when connectivity drops, or is online-only access acceptable?",
      pattern:
        /\b(offline|local cache|sqlite|asyncstorage|background sync|no internet)\b/i,
    },
  ],
  "Automation Tool": [
    {
      id: "auto-triggers",
      label: "Trigger Events",
      question:
        "What exact event or cron schedule triggers each automation run (webhook, form submit, hourly sync)?",
      pattern:
        /\b(trigger|webhook|cron|schedule|daily|hourly|real[- ]time|event|on submit|polling)\b/i,
    },
    {
      id: "auto-apis-creds",
      label: "Source / Destination APIs & Credentials",
      question:
        "Which source and destination APIs are involved, and can you provide sandbox/API keys and rate-limit docs?",
      pattern:
        /\b(api|api key|oauth|token|credentials|slack|sheets|airtable|hubspot|salesforce|zapier|make|n8n|notion|email)\b/i,
    },
    {
      id: "auto-error-alerts",
      label: "Error Handling & Alerts",
      question:
        "How should failed runs be retried, logged, and alerted (e.g., Slack alert, dead-letter queue, retry 3x)?",
      pattern:
        /\b(retry|retries|dead[- ]letter|error handling|alert|logging|audit log|fallback|monitor)\b/i,
    },
    {
      id: "auto-volume",
      label: "Run Frequency & Volume",
      question:
        "What is the expected daily/monthly execution volume and maximum acceptable latency per run?",
      pattern:
        /\b(\d[\d,]*\s*(?:runs?|records?|rows?|events?|emails?|requests?)|per day|per hour|per month|volume|throughput|latency)\b/i,
    },
  ],
  "General Software": [
    {
      id: "gen-acceptance",
      label: "Acceptance Criteria",
      question:
        "What concrete acceptance tests or sign-off criteria must pass before final handover?",
      pattern:
        /\b(acceptance criteria|uat|test cases|sign[- ]off|staging|qa|benchmark)\b/i,
    },
    {
      id: "gen-env",
      label: "Target Environment & Handover",
      question:
        "Where will this software run and what repository/documentation handover format is expected?",
      pattern:
        /\b(github|gitlab|docker|linux|windows|macos|cloud|on[- ]prem|documentation|readme|repo)\b/i,
    },
  ],
};

/**
 * Deterministic fallback project type classifier used when model output is
 * unavailable or when inspecting raw text locally.
 */
export function inferProjectType(rawText: string): ProjectType {
  const lower = rawText.toLowerCase();

  if (
    /\b(ios|android|react native|flutter|app store|google play|mobile app)\b/i.test(
      lower
    )
  ) {
    return "Mobile App";
  }

  if (
    /\b(automation|workflow|cron|zapier|n8n|make\.com|webhook|pipeline|sync script|scraper|bot)\b/i.test(
      lower
    )
  ) {
    return "Automation Tool";
  }

  if (
    /\b(saas|dashboard|portal|rbac|postgresql|postgres|sso|web app|shopify|e-?commerce|checkout|razorpay|stripe|login|admin panel)\b/i.test(
      lower
    )
  ) {
    return "Web App";
  }

  if (
    /\b(website|landing page|redesign|5-page|sitemap|cms|wordpress|webflow|seo|brochure site)\b/i.test(
      lower
    )
  ) {
    return "Website";
  }

  return "General Software";
}

function extractMatchingSentence(rawText: string, pattern: RegExp): string {
  const lines = rawText.split(/\n+/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (pattern.test(trimmed)) {
      return trimmed.slice(0, 180);
    }
  }
  const match = pattern.exec(rawText);
  return match ? match[0] : "";
}

/**
 * Evaluates domain-specific checklist items for the given ProjectType against
 * `rawText` and extracted requirements.
 */
export function evaluateDomainChecks(
  rawText: string,
  projectType: ProjectType,
  requirements: VerifiedRequirement[],
  existingChecks?: DomainCheckItem[]
): DomainCheckItem[] {
  const rules = DOMAIN_CHECK_RULES[projectType] ?? DOMAIN_CHECK_RULES["General Software"];
  const previousById = new Map(
    (existingChecks ?? []).map((item) => [item.id, item])
  );

  const reqCorpus = requirements
    .filter((r) => r.status === "confirmed")
    .map((r) => `${r.statement} ${r.exactQuote}`)
    .join("\n");

  return rules.map((rule) => {
    const prev = previousById.get(rule.id);
    const matchedInRaw = rule.pattern.test(rawText);
    const matchedInReqs = rule.pattern.test(reqCorpus);
    const isCovered = matchedInRaw || matchedInReqs;

    let evidenceQuote = "";
    let quoteSpan = null;
    if (matchedInRaw) {
      evidenceQuote = extractMatchingSentence(rawText, rule.pattern);
      if (evidenceQuote) {
        quoteSpan = findQuoteSpan(rawText, evidenceQuote);
      }
    }

    return {
      id: rule.id,
      label: rule.label,
      question: rule.question,
      isCovered,
      isResolved: isCovered ? true : prev?.isResolved ?? false,
      evidenceQuote,
      quoteSpan,
      userAnswer: prev?.userAnswer,
    };
  });
}

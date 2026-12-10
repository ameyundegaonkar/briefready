import { useId } from "react";

interface BrandLogoProps {
  showTagline?: boolean;
}

export function CattoMark({ className = "h-9 w-9" }: { className?: string }) {
  const gradientId = useId();

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="0"
          y1="0"
          x2="32"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
      </defs>

      {/* Obsidian-indigo squircle container */}
      <rect width="32" height="32" rx="8" fill={`url(#${gradientId})`} />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7.5"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1"
      />

      {/* Origami cat-head / document-bracket silhouette (pure negative space) */}
      <path
        d="M8 13L10.5 7.5L16 11.5L21.5 7.5L24 13L21.5 21.5L16 24.5L10.5 21.5Z"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Emerald verification slash badge */}
      <circle
        cx="23.5"
        cy="23.5"
        r="4.5"
        fill="#10B981"
        stroke="#0F172A"
        strokeWidth="1.5"
      />
      <path
        d="M21.6 23.6L22.9 24.9L25.5 22.1"
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandLogo({ showTagline = true }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-2.5">
      <CattoMark className="h-9 w-9 shrink-0 shadow-sm" />
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-base font-semibold tracking-tight text-slate-900">
            BriefReady
          </h1>
          <span className="rounded-md border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-slate-600">
            by Catto
          </span>
        </div>
        {showTagline && (
          <p className="text-xs text-slate-500">
            Quote-Grounded Scope Verification
          </p>
        )}
      </div>
    </div>
  );
}

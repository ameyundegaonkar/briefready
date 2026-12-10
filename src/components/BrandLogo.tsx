import { useId } from "react";

interface BrandLogoProps {
  showTagline?: boolean;
}

const CATTO_SILHOUETTE_PATH =
  "M16 9.8C17.2 9.8 18.1 10 18.8 10.3C19.8 8.1 21 6.2 22.1 6.1C22.9 6 23.4 6.7 23.6 7.8C23.9 9.4 23.8 11 23.5 12.3C24.6 13.9 24.4 16.3 22.7 17.8C23.5 19.6 23.1 23.1 20.6 24.7C19.3 25.5 17.5 25.6 15.5 25.6C10.1 25.6 5.5 24.2 5 20.2C4.7 17.9 5.9 16.5 7.1 16.8C7.9 17 8.2 17.9 7.8 18.8C7.2 20.4 8.3 22.2 10.6 22.8C9.7 21.2 9.7 19.2 10.3 17.8C8.4 16.3 8.1 13.9 9.2 12.3C8.9 11 8.8 9.4 9.1 7.8C9.3 6.7 9.8 6 10.6 6.1C11.7 6.2 12.9 8.1 13.9 10.3C14.6 10 15.2 9.8 16 9.8Z";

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
          x1="16"
          y1="0"
          x2="16"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>

      {/* Rounded squircle container */}
      <rect width="32" height="32" rx="9" fill={`url(#${gradientId})`} />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="8.5"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1"
      />

      {/* Organic cat head & curled tail silhouette */}
      <path d={CATTO_SILHOUETTE_PATH} fill="#FFFFFF" />

      {/* Emerald verification badge */}
      <circle
        cx="24.5"
        cy="24.5"
        r="5.5"
        fill="#10B981"
        stroke="#0F172A"
        strokeWidth="1.5"
      />
      <path
        d="M22.1 24.6L23.8 26.2L27 22.8"
        stroke="#FFFFFF"
        strokeWidth="1.75"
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

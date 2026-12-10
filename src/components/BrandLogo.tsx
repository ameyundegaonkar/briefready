import { useId } from "react";

interface BrandLogoProps {
  showTagline?: boolean;
}

const CATTO_HEAD_PATH =
  "M6.5 14L8.5 5.5L13.5 10.5Q16 9.8 18.5 10.5L23.5 5.5L25.5 14Q25.5 22.5 16 25.5Q6.5 22.5 6.5 14Z";
const LEFT_EYE_PATH = "M10.5 15.5Q12.5 14 14 15.8Q12.2 16.8 10.5 15.5Z";
const RIGHT_EYE_PATH = "M21.5 15.5Q19.5 14 18 15.8Q19.8 16.8 21.5 15.5Z";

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
          <stop offset="100%" stopColor="#312E81" />
        </linearGradient>
      </defs>

      {/* Deep midnight-indigo squircle container */}
      <rect width="32" height="32" rx="8" fill={`url(#${gradientId})`} />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7.5"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1"
      />

      {/* Bold iconic cat head silhouette */}
      <path d={CATTO_HEAD_PATH} fill="#FFFFFF" />

      {/* Expressive negative-space almond cat-eye cutouts */}
      <path d={LEFT_EYE_PATH} fill="#1E1B4B" />
      <path d={RIGHT_EYE_PATH} fill="#1E1B4B" />

      {/* Emerald verification check badge */}
      <circle
        cx="24.5"
        cy="24.5"
        r="5"
        fill="#10B981"
        stroke="#0F172A"
        strokeWidth="1.5"
      />
      <path
        d="M22.3 24.6L23.8 26.1L26.8 23"
        stroke="#FFFFFF"
        strokeWidth="1.7"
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

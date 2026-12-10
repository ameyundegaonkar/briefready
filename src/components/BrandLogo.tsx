interface BrandLogoProps {
  showTagline?: boolean;
}

export function CattoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Deep obsidian-slate squircle container */}
      <rect width="32" height="32" rx="8" fill="#0F172A" />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7.5"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1"
      />

      {/* Geometric cat head / document hybrid silhouette */}
      <path
        d="M7.8 11.6L10.2 6L13.8 10.2H18.2L21.8 6L24.2 11.6V21.4C24.2 23.4 22.8 24.8 20.8 24.8H11.2C9.2 24.8 7.8 23.4 7.8 21.4V11.6Z"
        fill="#FFFFFF"
      />

      {/* Minimal geometric eyes */}
      <rect x="11.4" y="13.2" width="2.1" height="2.6" rx="1.05" fill="#0F172A" />
      <rect x="18.5" y="13.2" width="2.1" height="2.6" rx="1.05" fill="#0F172A" />

      {/* Quote-highlight / whisker bars */}
      <rect x="10.5" y="18" width="9.5" height="1.9" rx="0.95" fill="#6366F1" />
      <rect x="10.5" y="21" width="6.5" height="1.9" rx="0.95" fill="#F59E0B" />

      {/* Emerald verification badge with cutout rim */}
      <circle
        cx="23.5"
        cy="23.5"
        r="5.2"
        fill="#10B981"
        stroke="#0F172A"
        strokeWidth="1.5"
      />
      <path
        d="M21.2 23.6L22.8 25.1L25.9 21.9"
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
          <span className="rounded border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-slate-600">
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

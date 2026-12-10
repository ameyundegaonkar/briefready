export function DashboardSkeleton() {
  return (
    <div
      aria-label="Analyzing client brief"
      className="space-y-4 animate-pulse"
    >
      {/* Risk Banner Skeleton */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="h-4 w-56 rounded bg-slate-200" />
            <div className="h-3 w-80 max-w-full rounded bg-slate-100" />
          </div>
          <div className="h-7 w-36 rounded-full bg-slate-100" />
        </div>
      </div>

      {/* Filter Tabs Skeleton */}
      <div className="flex gap-2">
        <div className="h-8 w-20 rounded-lg bg-slate-200" />
        <div className="h-8 w-28 rounded-lg bg-slate-100" />
        <div className="h-8 w-24 rounded-lg bg-slate-100" />
        <div className="h-8 w-32 rounded-lg bg-slate-100" />
      </div>

      {/* Section Cards Skeleton */}
      {[1, 2, 3].map((idx) => (
        <div
          key={idx}
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="h-4 w-44 rounded bg-slate-200" />
            <div className="h-5 w-10 rounded-full bg-slate-100" />
          </div>
          <div className="space-y-3">
            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex gap-2">
                <div className="h-4 w-24 rounded bg-slate-200" />
                <div className="h-4 w-32 rounded bg-slate-100" />
              </div>
              <div className="mt-2.5 h-4 w-3/4 rounded bg-slate-200" />
              <div className="mt-2 h-8 w-full rounded bg-slate-100" />
            </div>
            <div className="rounded-lg border border-slate-100 p-3">
              <div className="flex gap-2">
                <div className="h-4 w-20 rounded bg-slate-200" />
                <div className="h-4 w-28 rounded bg-slate-100" />
              </div>
              <div className="mt-2.5 h-4 w-2/3 rounded bg-slate-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

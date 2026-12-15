import { BrandLogo } from "./BrandLogo";

export function RouteLoadingScreen({
  title = "Connecting to RISX-SMS",
  subtitle = "Syncing OTP switchboard and pricing routes",
  compact = false,
}: {
  title?: string;
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={
        compact
          ? "risx-panel p-6 sm:p-8 w-full space-y-5"
          : "min-h-screen flex flex-col items-center justify-center p-6"
      }
      style={compact ? undefined : { backgroundColor: "var(--bg)", color: "var(--fg)" }}
    >
      <div className={compact ? "w-full space-y-5" : "risx-panel w-full max-w-sm p-6 sm:p-7 space-y-5"}>
        {!compact && (
          <div className="flex items-center justify-between">
            <BrandLogo />
            <span className="inline-flex items-center gap-1.5 text-xs font-mono" style={{ color: "var(--muted)" }}>
              <span className="relative flex h-2 w-2">
                <span
                  className="risx-pulse-ring absolute inline-flex h-full w-full rounded-full"
                  style={{ backgroundColor: "var(--primary)" }}
                />
                <span
                  className="relative inline-flex rounded-full h-2 w-2"
                  style={{ backgroundColor: "var(--primary)" }}
                />
              </span>
              Live
            </span>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="text-sm font-medium tracking-[-0.01em]">{title}</div>
          <div className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
            {subtitle}
          </div>
        </div>

        <div className="risx-progress-bar h-1.5 w-full rounded-full" />

        <div
          className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-mono num"
          style={{ color: "var(--muted)" }}
        >
          <div className="risx-card-2 px-2.5 py-1.5 flex items-center justify-between">
            <span>Auth</span>
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--green)" }} />
          </div>
          <div className="risx-card-2 px-2.5 py-1.5 flex items-center justify-between">
            <span>Routes</span>
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--primary)" }} />
          </div>
          <div className="risx-card-2 px-2.5 py-1.5 flex items-center justify-between">
            <span>Sync</span>
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--muted)" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SkeletonRows({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-2.5" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="risx-card-2 p-3.5 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="risx-skeleton w-8 h-8 rounded-lg shrink-0" />
            <div className="space-y-1.5 flex-1 max-w-xs">
              <div className="risx-skeleton h-3.5 rounded w-3/4" />
              <div className="risx-skeleton h-2.5 rounded w-1/2" />
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="risx-skeleton h-7 w-14 rounded-md" />
            <div className="risx-skeleton h-7 w-16 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div
      className="min-h-screen flex"
      style={{ backgroundColor: "var(--bg)", color: "var(--fg)" }}
      aria-busy="true"
      aria-label="Loading workspace"
    >
      {/* Desktop Sidebar Skeleton */}
      <aside
        className="hidden lg:flex w-60 shrink-0 border-r flex-col p-4 space-y-5"
        style={{ backgroundColor: "var(--bg-alt)", borderColor: "var(--border)" }}
      >
        <div className="h-10 flex items-center px-2">
          <BrandLogo />
        </div>
        <div className="space-y-2 pt-2">
          <div className="risx-skeleton h-3 w-16 rounded mx-2 mb-3" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="risx-skeleton h-9 rounded-lg w-full" />
          ))}
        </div>
        <div className="space-y-2 pt-4">
          <div className="risx-skeleton h-3 w-14 rounded mx-2 mb-3" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="risx-skeleton h-9 rounded-lg w-full" />
          ))}
        </div>
        <div className="mt-auto risx-card-2 p-3 space-y-2">
          <div className="risx-skeleton h-3 w-20 rounded" />
          <div className="risx-progress-bar h-1.5 w-full rounded-full" />
        </div>
      </aside>

      {/* Main Content Skeleton */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className="h-16 border-b px-4 sm:px-6 flex items-center justify-between gap-4"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex items-center gap-3">
            <div className="lg:hidden">
              <BrandLogo />
            </div>
            <div className="hidden sm:block risx-skeleton h-4 w-36 rounded" />
          </div>
          <div className="flex items-center gap-2.5">
            <div className="risx-skeleton h-8 w-24 rounded-lg" />
            <div className="risx-skeleton h-8 w-20 rounded-lg" />
            <div className="risx-skeleton h-8 w-8 rounded-lg" />
          </div>
        </header>

        <div className="risx-progress-bar h-0.5 w-full" />

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-4 lg:py-6 pb-24 lg:pb-6 space-y-4 lg:space-y-6">
          {/* Mobile Compact Strip Skeleton */}
          <div className="lg:hidden risx-card-2 p-3 flex items-center justify-between">
            <div className="risx-skeleton h-4 w-32 rounded" />
            <div className="risx-skeleton h-4 w-20 rounded" />
          </div>

          {/* Desktop 4 KPI Cards Skeleton */}
          <div className="hidden lg:grid grid-cols-4 gap-3.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="risx-card p-4 space-y-2.5">
                <div className="risx-skeleton h-3 w-20 rounded" />
                <div className="risx-skeleton h-7 w-24 rounded" />
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 risx-panel p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="risx-skeleton h-5 w-32 rounded" />
                <div className="risx-skeleton h-7 w-24 rounded-lg" />
              </div>
              <div className="risx-skeleton h-9 w-full rounded-lg" />
              <SkeletonRows count={6} />
            </div>

            <div className="hidden lg:block lg:col-span-7 risx-panel p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="risx-skeleton h-5 w-44 rounded" />
                <div className="risx-skeleton h-7 w-28 rounded-lg" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="risx-card-2 p-3 space-y-2">
                    <div className="risx-skeleton h-3 w-20 rounded" />
                    <div className="risx-skeleton h-5 w-14 rounded" />
                  </div>
                ))}
              </div>
              <div className="risx-skeleton h-9 w-full rounded-lg" />
              <SkeletonRows count={5} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export function AdminSkeleton() {
  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: "var(--bg)", color: "var(--fg)" }}
      aria-busy="true"
      aria-label="Loading admin panel"
    >
      <header
        className="h-16 border-b px-6 flex items-center justify-between"
        style={{ borderColor: "var(--border)" }}
      >
        <BrandLogo />
        <div className="risx-skeleton h-8 w-28 rounded-lg" />
      </header>
      <div className="risx-progress-bar h-0.5 w-full" />
      <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="risx-card p-4 space-y-2">
              <div className="risx-skeleton h-3 w-24 rounded" />
              <div className="risx-skeleton h-7 w-20 rounded" />
            </div>
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="risx-panel p-6 space-y-4">
            <div className="risx-skeleton h-5 w-40 rounded" />
            <SkeletonRows count={4} />
          </div>
          <div className="risx-panel p-6 space-y-4">
            <div className="risx-skeleton h-5 w-40 rounded" />
            <SkeletonRows count={4} />
          </div>
        </div>
      </main>
    </div>
  );
}

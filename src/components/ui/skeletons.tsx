// Skeleton loading blocks shared by the website, the organizer dashboard and the admin portal.
// Use these (or a layout-specific composition of <Bone>) wherever content is loading, instead of a spinner or "Loading…" text.
// Spinners stay only inside buttons, for an action the user just started (Pay, Save, Download…).
import React from "react";

const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** One pulsing placeholder block. Size and shape come from className (h-4 w-32, size-10 rounded-full, …). */
export function Bone({ className }: { className?: string }) {
  return <span className={cn("block animate-pulse rounded-md bg-hex-f1e9ea", className)} aria-hidden="true" />;
}

/** Wrapper that tells assistive tech the region is loading. */
export function SkeletonRegion({ label = "Loading", className, children }: { label?: string; className?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={className}>
      {children}
    </div>
  );
}

/** A paragraph: `lines` bars, the last one shorter. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <Bone key={i} className={cn("h-3.5", i === lines - 1 && lines > 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}

/** List or table rows: avatar/thumb, two text lines and a trailing pill, repeated. */
export function SkeletonRows({ rows = 5, thumb = true, className, label = "Loading" }: { rows?: number; thumb?: boolean; className?: string; label?: string }) {
  return (
    <SkeletonRegion label={label} className={cn("divide-y divide-hex-f3ecee", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3.5">
          {thumb && <Bone className="size-10 shrink-0 rounded-lg" />}
          <div className="min-w-0 flex-1 space-y-2">
            <Bone className={cn("h-3.5", i % 2 ? "w-1/2" : "w-2/3")} />
            <Bone className="h-3 w-1/3" />
          </div>
          <Bone className="hidden h-6 w-20 shrink-0 rounded-full sm:block" />
        </div>
      ))}
    </SkeletonRegion>
  );
}

/** Grid of cards with an image area, title and meta lines (event cards, tickets, saved items). */
export function SkeletonCardGrid({ count = 6, className, label = "Loading" }: { count?: number; className?: string; label?: string }) {
  return (
    <SkeletonRegion label={label} className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-[18px] border border-hex-f4ecee bg-surface">
          <Bone className="aspect-[16/9] w-full rounded-none" />
          <div className="space-y-2.5 p-4">
            <Bone className="h-4 w-3/4" />
            <Bone className="h-3 w-1/2" />
            <Bone className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </SkeletonRegion>
  );
}

/** Row of stat tiles (dashboards). */
export function SkeletonStats({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-4 lg:grid-cols-4", className)} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-3 rounded-2xl border border-hex-f4ecee bg-surface p-5">
          <Bone className="h-3 w-24" />
          <Bone className="h-7 w-20" />
          <Bone className="h-3 w-16" />
        </div>
      ))}
    </div>
  );
}

/** Label/value pairs inside a card or modal (order details, settings, refund previews). */
export function SkeletonFields({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid gap-3 sm:grid-cols-2", className)} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-2 rounded-xl border border-hex-f4ecee bg-hex-fdf9f9 px-3.5 py-3">
          <Bone className="h-3 w-20" />
          <Bone className="h-4 w-32" />
        </div>
      ))}
    </div>
  );
}

/** Whole-page placeholder for the website: title block, a stats/hero strip and a card grid. */
export function PageSkeleton({ className }: { className?: string }) {
  return (
    <SkeletonRegion label="Loading page" className={cn("mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-8 sm:py-12 xl:px-[100px]", className)}>
      <div className="space-y-3">
        <Bone className="h-3 w-28 rounded-full" />
        <Bone className="h-8 w-2/3 max-w-[520px] sm:h-10" />
        <Bone className="h-4 w-full max-w-[640px]" />
        <Bone className="h-4 w-1/2 max-w-[420px]" />
      </div>
      <Bone className="mt-8 h-40 w-full rounded-[24px] sm:h-52" />
      <SkeletonCardGrid count={6} className="mt-8" />
    </SkeletonRegion>
  );
}

/** Content area of a dashboard (organizer or admin): header, stat tiles and a table. */
export function DashboardSkeleton({ className }: { className?: string }) {
  return (
    <SkeletonRegion label="Loading dashboard" className={cn("w-full space-y-6", className)}>
      <div className="space-y-2.5">
        <Bone className="h-7 w-56" />
        <Bone className="h-4 w-80 max-w-full" />
      </div>
      <SkeletonStats />
      <div className="overflow-hidden rounded-2xl border border-hex-f4ecee bg-surface">
        <Bone className="h-11 w-full rounded-none" />
        <SkeletonRows rows={6} />
      </div>
    </SkeletonRegion>
  );
}

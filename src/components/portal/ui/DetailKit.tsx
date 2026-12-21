import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Bone, SkeletonRegion } from "@/components/ui/skeletons";

interface LabelValue {
  label: string;
  value: string;
}

export const PAGE = "min-h-[calc(100vh-116px)] bg-hex-faf8ff px-4 pb-14 pt-6 font-['Roboto',sans-serif] sm:px-6";
export const OUTLINE = "flex h-10 items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-surface px-4 text-sm font-medium text-zinc-900 hover:bg-zinc-50 cursor-pointer";
export const DANGER = "flex h-10 items-center justify-center gap-1.5 rounded-md bg-hex-ba1a1a px-4 text-sm font-medium text-white hover:bg-hex-a11414 cursor-pointer";
export const SUCCESS = "flex h-10 items-center justify-center gap-1.5 rounded-md bg-emerald-700 px-4 text-sm font-medium text-white hover:bg-emerald-800 dark:hover:bg-[#005f46] cursor-pointer";

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-hex-5b4b4f">
      {items.map((item, i) => (
        <React.Fragment key={item.label}>
          {i > 0 && <ChevronRight className="size-3" />}
          {item.href ? (
            <Link href={item.href} className="hover:text-brand-accent">
              {item.label}
            </Link>
          ) : (
            <span className={i === items.length - 1 ? "font-semibold text-zinc-900" : undefined}>{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function DetailHeader({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="mt-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold leading-[30px] tracking-tight text-zinc-900">{title}</h1>
        <p className="mt-1 text-[13px] leading-5 text-body">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">{children}</div>
    </section>
  );
}

const NOTE_TONE = { success: "text-emerald-700", warning: "text-hex-b45309", danger: "text-primary-dark" };

export function Stat({ label, value, note, tone = "success" }: { label: string; value: string; note: string; tone?: keyof typeof NOTE_TONE }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-surface px-5 py-4">
      <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-body">{label}</div>
      <div className="mt-1.5 text-2xl font-bold leading-8 text-zinc-900">{value}</div>
      <div className={`mt-1 text-xs font-medium ${NOTE_TONE[tone]}`}>{note}</div>
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`overflow-hidden rounded-lg border border-zinc-200 bg-surface ${className}`} aria-label={title}>
      <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-3.5">
        <h2 className="text-base font-semibold leading-6 text-zinc-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function KeyValues({ items, columns = 2 }: { items: (LabelValue | { label: string; node: React.ReactNode })[]; columns?: 1 | 2 }) {
  return (
    <dl className={`grid gap-x-6 gap-y-3.5 p-5 ${columns === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-[10px] font-medium uppercase tracking-[0.04em] text-body">{item.label}</dt>
          <dd className="mt-0.5 break-words text-[13px] font-medium text-zinc-900">{"node" in item ? item.node : item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const BADGE = {
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-800",
  danger: "bg-rose-50 text-rose-700",
  info: "bg-blue-50 text-blue-700",
  neutral: "bg-zinc-100 text-zinc-600",
};

export function Badge({ tone, children }: { tone: keyof typeof BADGE; children: React.ReactNode }) {
  return <span className={`flex h-5 w-fit items-center gap-1 whitespace-nowrap rounded-full px-2 text-[11px] font-medium ${BADGE[tone]}`}>● {children}</span>;
}

/** Placeholder for a detail page while it loads: title and actions, stat tiles, then panels of label/value pairs. */
export function DetailSkeleton({ stats = 3, panels = 2 }: { stats?: number; panels?: number }) {
  return (
    <SkeletonRegion label="Loading details" className="mt-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <Bone className="h-7 w-56" />
          <Bone className="h-3.5 w-72 max-w-full" />
        </div>
        <div className="flex gap-2.5">
          <Bone className="h-10 w-32" />
          <Bone className="h-10 w-28" />
        </div>
      </div>
      {stats > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: stats }, (_, i) => (
            <div key={i} className="space-y-2 rounded-lg border border-zinc-200 bg-surface px-5 py-4">
              <Bone className="h-3 w-24" />
              <Bone className="h-7 w-28" />
              <Bone className="h-3 w-20" />
            </div>
          ))}
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        {Array.from({ length: panels }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-lg border border-zinc-200 bg-surface">
            <div className="border-b border-zinc-100 px-5 py-3.5">
              <Bone className="h-5 w-36" />
            </div>
            <div className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2">
              {Array.from({ length: 6 }, (_, j) => (
                <div key={j} className="space-y-1.5">
                  <Bone className="h-3 w-20" />
                  <Bone className="h-4 w-32" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}

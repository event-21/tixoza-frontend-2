"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { SkeletonRows } from "@/components/ui/skeletons";

/** Wraps a query's states so a page shows a skeleton, a retry or an empty message, never sample data. Pass `skeleton` for a layout-specific placeholder. */
export function DataState({
  query,
  empty,
  emptyLabel = "Nothing here yet",
  skeleton,
  children,
}: {
  query: { isPending: boolean; isError: boolean; error: unknown; refetch: () => unknown };
  empty?: boolean;
  emptyLabel?: string;
  /** Placeholder while loading; defaults to list rows. */
  skeleton?: React.ReactNode;
  children: React.ReactNode;
}) {
  if (query.isPending) {
    return <>{skeleton ?? <SkeletonRows rows={6} />}</>;
  }
  if (query.isError) {
    const forbidden = query.error instanceof ApiError && query.error.status === 403;
    return (
      <div role="alert" className="flex min-h-48 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
        <AlertTriangle className="size-6 text-brand-accent" aria-hidden="true" />
        <p className="max-w-md text-sm text-zinc-600">{forbidden ? "Your account doesn't have access to this data." : query.error instanceof Error ? query.error.message : "This couldn't be loaded."}</p>
        {!forbidden && (
          <button type="button" onClick={() => query.refetch()} className="h-9 rounded-md border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer">
            Try again
          </button>
        )}
      </div>
    );
  }
  if (empty) return <p className="px-6 py-6 text-center text-sm text-[#6C6C6C] sm:py-14">{emptyLabel}</p>;
  return <>{children}</>;
}

/** Shown where the UI exists but the backend has no endpoint yet (docs/BACKEND_REQUIREMENTS.md). Users read this: no developer wording. */
export const BACKEND_PENDING = "Coming soon";

export function BackendNotice({ children }: { children: React.ReactNode }) {
  return <p className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[13px] leading-5 text-amber-900">{children}</p>;
}

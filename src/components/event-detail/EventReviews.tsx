"use client";

import React, { useMemo } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { PencilLine, Star } from "lucide-react";
import { DataState } from "@/components/portal/ui/DataState";
import { toReviewKpis } from "@/lib/api/attendeeAdapters";
import { getReviewKpis, listPublicReviews } from "@/lib/api/reviews";
import { Bone, SkeletonRegion, SkeletonText } from "@/components/ui/skeletons";
import { useMyReviews, useOrders } from "@/lib/attendeeQueries";

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`size-3.5 ${n <= Math.round(rating) ? "fill-brand-accent text-brand-accent" : "text-slate-300"}`} aria-hidden="true" />
      ))}
    </span>
  );
}

const reviewDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

/**
 * The signed-in visitor's order for this event that can be reviewed (event over, not cancelled or refunded), and
 * whether they already reviewed it. Reviews are written on the order's gate pass page.
 */
function useReviewableOrder(eventSlug: string | undefined, ended: boolean) {
  const past = useOrders("past");
  const order = ended && eventSlug ? past.data?.results.find((o) => o.event_slug === eventSlug && !/cancel|refund/i.test(o.status)) : undefined;
  const mine = useMyReviews(!!order);
  return order ? { code: order.order_code, reviewed: !!mine.data?.some((r) => String(r.order) === order.id) } : null;
}

export function EventReviews({ eventId, eventSlug, ended = false }: { eventId: string; eventSlug?: string; ended?: boolean }) {
  const reviewable = useReviewableOrder(eventSlug, ended);
  const kpisQuery = useQuery({ queryKey: ["reviews", "kpis", eventId], queryFn: () => getReviewKpis(eventId), retry: false });
  const query = useInfiniteQuery({
    queryKey: ["reviews", "event", eventId],
    queryFn: ({ pageParam }) => listPublicReviews({ event_id: eventId, ordering: "-created_at", page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
  });

  // The API filters by event_id; this is only a guard so another event's review can never show here.
  const reviews = useMemo(
    () => query.data?.pages.flatMap((p) => p.results).filter((r) => !r.event || String(r.event) === eventId) ?? [],
    [query.data, eventId],
  );
  const kpis = kpisQuery.data ? toReviewKpis(kpisQuery.data) : null;

  return (
    <section aria-labelledby="reviews-title" className="border-t border-rose-100 pt-5 pb-5 sm:pt-8 sm:pb-[31px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="reviews-title" className="text-lg sm:text-xl font-bold leading-7 tracking-[-0.01em] text-slate-900">
          Reviews
        </h2>
        {reviewable && (
          <Link
            href={`/tickets/${encodeURIComponent(reviewable.code)}#review`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[linear-gradient(97deg,#491a26_0%,var(--color-hex-c23d4e)_100%)] px-4 text-xs font-semibold text-white transition hover:opacity-95 active:scale-[0.98]"
          >
            <PencilLine className="size-3.5" aria-hidden="true" />
            {reviewable.reviewed ? "Edit Your Review" : "Write a Review"}
          </Link>
        )}
      </div>

      {kpis && kpis.total > 0 && (
        <div className="mt-4 flex flex-col gap-4 rounded-xl border border-slate-200 bg-surface p-4 sm:flex-row sm:items-center sm:gap-8">
          <div className="shrink-0">
            <p className="text-3xl font-bold leading-9 text-brand-deep">{kpis.average.toFixed(1)}</p>
            <Stars rating={kpis.average} />
            <p className="mt-0.5 text-[11px] text-slate-500">
              {kpis.total} {kpis.total === 1 ? "review" : "reviews"}
            </p>
          </div>
          <dl className="min-w-0 flex-1 space-y-1">
            {kpis.distribution.map(([stars, percent]) => (
              <div key={stars} className="flex items-center gap-2 text-[11px] text-slate-600">
                <dt className="w-8 shrink-0">{stars} star</dt>
                <dd className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-rose-50">
                    <span className="block h-full rounded-full bg-brand-accent dark:bg-[#c73f50]" style={{ width: `${Math.min(100, percent)}%` }} />
                  </span>
                  <span className="w-9 shrink-0 text-right">{Math.round(percent)}%</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <DataState
        query={query}
        empty={reviews.length === 0}
        emptyLabel={
          reviewable
            ? "No reviews yet. You went to this event: be the first to review it."
            : ended
              ? "No reviews yet."
              : "No reviews yet. Attendees can review an event after it ends."
        }
        skeleton={
          <SkeletonRegion label="Loading reviews" className="mt-4 flex flex-col gap-3">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="space-y-2.5 rounded-xl border border-slate-200 bg-surface p-4">
                <div className="flex justify-between">
                  <Bone className="h-3.5 w-24" />
                  <Bone className="h-3 w-16" />
                </div>
                <Bone className="h-4 w-1/2" />
                <SkeletonText lines={2} />
                <Bone className="h-3 w-28" />
              </div>
            ))}
          </SkeletonRegion>
        }
      >
        <ul className="mt-4 flex flex-col gap-3">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-xl border border-slate-200 bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Stars rating={r.rating} />
                {r.updated_at && <span className="text-[11px] text-slate-500">{reviewDate(r.updated_at)}</span>}
              </div>
              {r.title && <p className="mt-1.5 text-sm font-semibold text-slate-900 break-words">{r.title}</p>}
              {r.body && <p className="mt-1 whitespace-pre-line break-words text-[13px] leading-5 text-slate-600">{r.body}</p>}
              <p className="mt-2 text-[11px] text-slate-500">{r.reviewer_name || "Verified attendee"}</p>
            </li>
          ))}
        </ul>
        {query.hasNextPage && (
          <button
            type="button"
            onClick={() => query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
            className="mt-3 h-9 rounded-full border border-brand-accent px-5 text-xs font-semibold text-brand-accent hover:bg-rose-50 disabled:opacity-60 cursor-pointer"
          >
            {query.isFetchingNextPage ? "Loading…" : "Show more reviews"}
          </button>
        )}
      </DataState>
    </section>
  );
}

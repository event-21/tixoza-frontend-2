"use client";

// Event Detail → Reviews (design 11): attendee reviews, with the average and count worked out from the rows.
import React from "react";
import { Star, User } from "lucide-react";
import { Card, CardHeader, cx, EmptyState } from "@/components/organizer-flow/ui/kit";
import { DataTable, type Column } from "@/components/organizer-flow/ui/table";
import { formatDate } from "@/components/organizer-flow/ui/format";
import type { ReviewRow } from "@/lib/portal/eventsAdapters";
import { useEventReviews } from "@/lib/organizer-flow/event";

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5" role="img" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cx("size-4", n <= Math.round(rating) ? "fill-hex-d97706 text-hex-d97706" : "text-[#D4D4D8]")} aria-hidden="true" />
      ))}
    </span>
  );
}

const columns: Column<ReviewRow>[] = [
  {
    key: "name",
    header: "Reviewer Name",
    className: "w-[190px]",
    cell: (r) => (
      <span className="flex items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blush text-brand-accent">
          <User className="size-3.5" aria-hidden="true" />
        </span>
        <span className="font-semibold">{r.reviewer}</span>
      </span>
    ),
  },
  { key: "rating", header: "Rating", className: "w-[140px]", cell: (r) => <Stars rating={r.rating} /> },
  { key: "title", header: "Title", className: "w-[180px]", cell: (r) => <span className="font-semibold">{r.title || "—"}</span> },
  { key: "body", header: "Review", mobile: "full", cell: (r) => <span className="line-clamp-2 text-[13px] text-body">{r.body || "—"}</span> },
  { key: "date", header: "Date", className: "w-[155px]", cell: (r) => <span className="whitespace-nowrap text-[13px] text-body">{formatDate(r.date)}</span> },
];

export function ReviewsTab({ eventId }: { eventId: string }) {
  const reviews = useEventReviews(eventId);
  const rows = reviews.data ?? [];
  const rated = rows.filter((r) => r.rating > 0);
  const avg = rated.length ? rated.reduce((s, r) => s + r.rating, 0) / rated.length : null;

  return (
    <Card className="p-4 sm:p-6">
      <CardHeader
        title="Reviews"
        subtitle="What attendees said about this event"
        action={
          rows.length > 0 && (
            <span className="flex items-center gap-1.5 pt-1.5 text-sm font-semibold text-ink">
              <Star className="size-[18px] text-hex-d97706" aria-hidden="true" />
              {avg === null ? "—" : avg.toFixed(1)} avg · {rows.length} {rows.length === 1 ? "review" : "reviews"}
            </span>
          )
        }
      />
      <div className="mt-5">
        {reviews.isSuccess && !rows.length ? (
          <div className="rounded-xl border border-dashed border-line bg-page">
            <EmptyState icon={Star} title="No reviews yet." text="Reviews from attendees will appear here after the event." />
          </div>
        ) : (
          <DataTable caption="Reviews" head="soft" columns={columns} rows={rows} rowKey={(r) => r.id} loading={reviews.isPending} error={reviews.error} onRetry={() => reviews.refetch()} minWidth={960} />
        )}
      </div>
    </Card>
  );
}

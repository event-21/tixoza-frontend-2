"use client";

import React from "react";
import { Star } from "lucide-react";
import { DataState } from "@/components/portal/ui/DataState";
import { Panel } from "@/components/portal/ui/DetailKit";
import { formatDate, toReviewRow } from "@/lib/portal/eventsAdapters";
import { useEventReviews } from "@/lib/portal/eventsQueries";

export function ReviewsTab({ eventId }: { eventId: string }) {
  const reviews = useEventReviews(eventId);
  const rows = (reviews.data ?? []).map(toReviewRow);
  const average = rows.length ? rows.reduce((sum, r) => sum + r.rating, 0) / rows.length : 0;

  return (
    <Panel title="Reviews" action={rows.length ? <span className="text-xs font-semibold text-[#6C6C6C]">{`${average.toFixed(1)} average • ${rows.length} ${rows.length === 1 ? "review" : "reviews"}`}</span> : undefined}>
      <DataState query={reviews} empty={!rows.length} emptyLabel="No reviews yet">
        <ul>
          {rows.map((r) => (
            <li key={r.id} className="border-t border-zinc-100 px-5 py-4 first:border-t-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-0.5" role="img" aria-label={`${r.rating} out of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className={`size-3.5 ${n <= r.rating ? "fill-amber-400 text-amber-400" : "text-zinc-300"}`} />
                  ))}
                </span>
                <span className="text-xs text-[#6C6C6C]">
                  {r.reviewer} • {formatDate(r.date)}
                </span>
              </div>
              {r.title && <h3 className="mt-1.5 text-[13px] font-semibold text-zinc-900">{r.title}</h3>}
              {r.body && <p className="mt-0.5 whitespace-pre-wrap text-[13px] leading-5 text-[#6C6C6C]">{r.body}</p>}
            </li>
          ))}
        </ul>
      </DataState>
    </Panel>
  );
}

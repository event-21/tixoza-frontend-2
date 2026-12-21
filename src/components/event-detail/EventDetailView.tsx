"use client";

import React, { useEffect, useRef, useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { EventCard } from "@/components/events/EventCard";
import { formatPrice, type EventCardData } from "@/data/events";
import { type EventDetail } from "@/data/eventDetails";
import { trackEventVisit } from "@/lib/api/platform";
import { priceOrder } from "@/lib/pricing";
import { EventGallery } from "./EventGallery";
import { EventReviews } from "./EventReviews";
import { TicketPanel } from "./TicketPanel";
import { useStickyBottom } from "@/lib/useStickyBottom";
import {
  AboutSection,
  DateTimeSection,
  EventHeader,
  FacilitiesSection,
  LocationSection,
  OrganizerSection,
  TicketInfoSection,
} from "./EventSections";

/** `reviewsFor` is the event's uuid: the reviews API takes that, not the slug. */
export function EventDetailView({ event, related = [], reviewsFor }: { event: EventDetail; related?: EventCardData[]; reviewsFor?: string }) {
  const [tierId, setTierId] = useState(() => (event.tiers.find((t) => !t.unavailableReason) ?? event.tiers[0])?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);
  const stickyBar = useStickyBottom<HTMLDivElement>();

  const tier = event.tiers.find((t) => t.id === tierId) ?? event.tiers[0];
  const total = tier ? priceOrder(tier.price * quantity, tier.price > 0 ? quantity : 0, event).total : 0;

  // The ref survives Strict Mode's double effect, so a visit counts once.
  const tracked = useRef<string | null>(null);
  useEffect(() => {
    if (tracked.current === event.id) return;
    tracked.current = event.id;
    void trackEventVisit(event.id);
  }, [event.id]);

  const panel = (
    <TicketPanel
      event={event}
      tierId={tierId}
      quantity={quantity}
      onTierChange={setTierId}
      onQuantityChange={setQuantity}
    />
  );

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-4 sm:pt-10 xl:pt-12 pb-28 lg:pb-[52px]">
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_383px] xl:gap-14">
        <article className="min-w-0">
          <EventHeader event={event} />
          <AboutSection event={event} />
          <EventGallery event={event} />
          <FacilitiesSection event={event} />
          <DateTimeSection event={event} />
          <LocationSection event={event} />
          <OrganizerSection event={event} />
          <TicketInfoSection event={event} />
          {reviewsFor && <EventReviews eventId={reviewsFor} eventSlug={event.id} ended={!!event.isPast} />}
          {related.length > 0 && (
            <section aria-labelledby="related-title" className="mt-8 sm:mt-16">
              <h2 id="related-title" className="text-lg sm:text-xl font-bold leading-7 tracking-[-0.01em] text-slate-900">
                You May Also Like
              </h2>
              <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-4">
                {/* Two per row on phones: a third card would sit alone on a half-empty row. */}
                {related.slice(0, 3).map((e, i) =>
                  i === 2 ? (
                    <div key={e.id} className="hidden md:block">
                      <EventCard event={e} />
                    </div>
                  ) : (
                    <EventCard key={e.id} event={e} />
                  ),
                )}
              </div>
            </section>
          )}
        </article>

        {/* Desktop: sticky ticket card */}
        <aside
          aria-label="Book tickets"
          className="hidden lg:block sticky top-[76px] mt-12 rounded-2xl border border-brand-accent/70 bg-surface p-5 pt-[23px] shadow-[0px_4px_20px_-6px_rgba(199,63,80,0.18)]"
        >
          {panel}
        </aside>
      </div>

      {/* Mobile / tablet: app-style booking bar, opens the same panel in a sheet */}
      <div ref={stickyBar} className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-surface/95 backdrop-blur-xl shadow-[0_-8px_30px_rgba(0,0,0,0.06)] pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 px-4">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] text-slate-500">
              {tier ? `${tier.name} × ${quantity}` : "Tickets"}
            </p>
            <p className="text-lg font-bold leading-6 text-brand-accent">
              {tier ? formatPrice(total) : event.isPast ? "Event ended" : "Coming soon"}
              {tier && (
                <span className="ml-1 text-[11px] font-normal text-slate-400">incl. fees</span>
              )}
            </p>
          </div>
          {/* No ticket type: the sheet would have nothing to pick */}
          {tier && (
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="h-12 shrink-0 rounded-full bg-[linear-gradient(97deg,#421824_0%,var(--color-brand-accent)_100%)] px-7 text-sm font-semibold text-white shadow-md active:scale-[0.98] transition cursor-pointer"
            >
              {event.isPast ? "View Tickets" : "Buy Tickets"}
            </button>
          )}
        </div>
      </div>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        label="Select tickets"
        className="lg:hidden"
        header={<p className="text-[15px] font-bold text-slate-900 truncate">{event.title}</p>}
      >
        {panel}
      </BottomSheet>
    </div>
  );
}

"use client";

import React from "react";
import Link from "next/link";
import { Heart, MapPin, ArrowRight } from "lucide-react";
import { useSavedIds, useToggleSaved } from "@/lib/attendeeQueries";
import { requestLogin } from "@/lib/loginPrompt";
import { useSignedIn } from "@/lib/session";
import {
  categoryMeta,
  formatCardDate,
  formatCardTime,
  formatFromPrice,
  type EventCardData,
} from "@/data/events";

interface EventCardProps {
  event: EventCardData;
  liked?: boolean;
  onToggleLike?: () => void;
}

/** Event tile used by "Event You'll Love" on home and the events listing grid. */
export function EventCard({ event, liked: likedProp = false, onToggleLike }: EventCardProps) {
  // API events save to the account; mock events keep the caller's local state.
  const signedIn = useSignedIn();
  const savedIds = useSavedIds();
  const toggle = useToggleSaved();
  const apiSaved = !!event.uuid && savedIds.has(event.uuid);
  const pendingSave = toggle.isPending ? !toggle.variables?.saved : null;
  const liked = event.uuid ? (pendingSave ?? apiSaved) : likedProp;
  const handleLike = () => {
    if (!event.uuid) return onToggleLike?.();
    if (!signedIn) return requestLogin();
    toggle.mutate({ eventId: event.uuid, saved: apiSaved });
  };

  return (
    <div className="relative w-full bg-surface rounded-xl shadow-[0px_2px_10px_-2px_rgba(15,23,42,0.05)] outline outline-1 outline-offset-[-1px] outline-slate-200/90 flex flex-col justify-start items-start overflow-hidden transition-all duration-300 hover:shadow-md group">
      {/* Whole card opens the detail page; heart and Book Now sit above this layer */}
      <Link
        href={`/events/${event.id}`}
        aria-hidden="true"
        tabIndex={-1}
        className="card-hit absolute inset-0 z-[1]"
      />

      {/* Event Image Banner */}
      <div className="self-stretch relative h-32 sm:h-44 xl:h-[180px] bg-slate-100 flex flex-col justify-center items-start overflow-hidden shrink-0">
        <img
          src={event.image}
          alt={event.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {/* Category Badge */}
        <div className="px-1.5 sm:px-2 py-0.5 left-2 sm:left-[10px] top-2 sm:top-[10px] absolute bg-brand-accent dark:bg-[#c73f50] rounded-[3px] flex flex-col justify-start items-start shadow-2xs">
          <div className="justify-center text-white text-xs font-bold uppercase leading-3 sm:leading-4 tracking-wide">
            {categoryMeta(event.category).badge}
          </div>
        </div>

        {event.ended && (
          <span className="absolute left-2 sm:left-[10px] bottom-2 sm:bottom-[10px] rounded-[3px] bg-slate-900/85 dark:bg-[#0f172b]/85 px-1.5 sm:px-2 py-0.5 text-xs font-bold uppercase leading-3 sm:leading-4 tracking-wide text-white">
            Ended
          </span>
        )}

        {/* Favorite Heart Button */}
        <button
          type="button"
          onClick={handleLike}
          disabled={toggle.isPending}
          aria-label={liked ? "Remove from saved events" : "Save event"}
          aria-pressed={liked}
          className="z-[2] size-8 right-2 sm:right-[10px] top-2 sm:top-[10px] absolute before:absolute before:-inset-1.5 before:content-[''] bg-surface/90 border border-foreground/10 rounded-full shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] backdrop-blur-xs flex items-center justify-center cursor-pointer hover:scale-110 active:scale-95 transition-all"
        >
          <Heart
            className={`size-4 transition-colors ${
              liked ? "fill-brand-accent text-brand-accent" : "text-neutral-500"
            }`}
          />
        </button>
      </div>

      {/* Event Details */}
      <div className="self-stretch p-2.5 sm:p-4 flex flex-col justify-start items-start gap-2 sm:gap-2.5 w-full">
        <div className="self-stretch flex flex-col gap-1 w-full">
          {/* Phones (2-column grid): date and time on their own lines, so the time never wraps under a dangling "•". */}
          <div className="self-stretch flex flex-col items-start gap-0.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-1.5">
            <span className="text-brand-accent text-xs font-bold leading-tight">
              {formatCardDate(event.startsAt)}
            </span>
            <span className="hidden sm:inline text-brand-accent text-xs font-bold leading-tight" aria-hidden="true">•</span>
            <span className="text-brand-accent text-xs font-bold leading-tight">
              {formatCardTime(event.startsAt)}
            </span>
          </div>

          <div className="self-stretch text-slate-900 text-[13px] sm:text-sm font-semibold leading-snug sm:leading-5 line-clamp-2 min-h-[2lh] group-hover:text-brand-accent transition-colors" title={event.title}>
            {event.title}
          </div>

          <div className="self-stretch inline-flex justify-start items-center gap-1 min-w-0">
            <MapPin className="w-2.5 h-3 text-neutral-500 shrink-0" />
            <span className="text-neutral-500 text-xs font-normal leading-tight sm:leading-4 truncate">
              {event.venue}
            </span>
          </div>
        </div>

        <div className="self-stretch pt-2 sm:pt-2.5 border-t border-slate-100 inline-flex justify-between items-center gap-2 w-full">
          <div className="flex min-w-0 flex-col justify-start items-start">
            {/* "From ₹499" only for paid events; free ones say "Entry · Free", and no ticket yet says "Tickets · Coming soon". */}
            <span className="text-neutral-500 text-xs font-medium uppercase leading-tight">
              {event.price === null ? "Tickets" : event.price === 0 ? "Entry" : "From"}
            </span>
            <span className="text-brand-accent text-xs sm:text-sm font-extrabold leading-tight sm:leading-5">
              {formatFromPrice(event.price)}
            </span>
          </div>

          {!event.ended && (
            <Link
              href={`/events/${event.id}`}
              className="relative z-[2] shrink-0 whitespace-nowrap h-8 px-3 sm:h-auto sm:px-3.5 sm:py-1.5 bg-rose-50 hover:bg-rose-100 active:scale-95 rounded-md sm:rounded-lg flex justify-start items-center gap-0.5 sm:gap-1 text-brand-accent text-xs font-semibold leading-tight sm:leading-4 transition-all"
            >
              {/* No ticket type yet: nothing to book, the page only shows details */}
              {event.price === null ? (
                <span>View<span className="hidden min-[400px]:inline"> event</span></span>
              ) : (
                <span>Book<span className="hidden min-[400px]:inline"> Now</span></span>
              )}
              <ArrowRight className="size-2.5 sm:size-3 text-brand-accent" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AudioLines,
  Ban,
  BadgeCheck,
  Check,
  CalendarDays,
  ChevronDown,
  Clock,
  MapPin,
  Mic,
  Navigation,
  RotateCcw,
  ShieldCheck,
  Snowflake,
  Ticket,
  Trophy,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { directionsUrl } from "@/lib/eventLinks";
import { AddToCalendarMenu } from "./AddToCalendarMenu";
import { highlightIcon } from "./highlightIcon";
import {
  calendarBadge,
  formatDay,
  formatFullDay,
  formatTime,
  isSameDay,
  type EventDetail,
  type EventHighlight,
} from "@/data/eventDetails";

const SectionTitle = ({ children, id }: { children: React.ReactNode; id?: string }) => (
  <h2 id={id} className="text-lg sm:text-xl font-bold leading-7 tracking-[-0.01em] text-slate-900">
    {children}
  </h2>
);

/* ------------------------------------------------------------------ */
/* Header: title, meta row and hero image                              */
/* ------------------------------------------------------------------ */
export function EventHeader({ event }: { event: EventDetail }) {
  const dateRange = isSameDay(event.startsAt, event.endsAt)
    ? formatDay(event.startsAt)
    : `${formatDay(event.startsAt)} – ${formatDay(event.endsAt)}`;

  return (
    <header>
      <div className="xl:pl-2">
        <h1 className="text-[26px] sm:text-[34px] font-bold leading-8 sm:leading-10 tracking-[-0.02em] text-brand-deep">
          {event.title}
        </h1>
        <ul className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm sm:text-[13px] text-slate-700">
          <li className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5 text-brand-accent" aria-hidden="true" />
            {dateRange}
          </li>
          <li aria-hidden="true" className="hidden sm:block text-slate-300">•</li>
          <li className="flex items-center gap-1.5">
            <Clock className="size-3.5 text-brand-accent" aria-hidden="true" />
            {formatTime(event.startsAt)} onwards
          </li>
          <li aria-hidden="true" className="hidden sm:block text-slate-300">•</li>
          <li className="flex items-center gap-1.5">
            <MapPin className="size-3.5 text-brand-accent" aria-hidden="true" />
            {event.city}
          </li>
          <li aria-hidden="true" className="hidden sm:block text-slate-300">•</li>
          <li className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-brand-accent" aria-hidden="true" />
            Organized by <span className="font-semibold text-slate-900">{event.organizer.name}</span>
          </li>
        </ul>
      </div>

      <div className="relative mt-4 sm:mt-5 -mx-4 sm:mx-0 aspect-video sm:aspect-auto sm:h-[350px] overflow-hidden sm:rounded-2xl bg-slate-200">
        <img src={event.image} alt={event.title} className="h-full w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute inset-x-3 sm:inset-x-[18px] bottom-3 sm:bottom-[18px] flex items-end justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-black/55 px-3 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.08em] text-white backdrop-blur-sm">
              <span className={`size-1.5 rounded-full ${event.isPast ? "bg-slate-400" : event.tiers.length ? "bg-emerald-400" : "bg-amber-400"}`} aria-hidden="true" />
              {event.heroTags.live}
            </span>
            <span className="hidden sm:inline-flex h-7 items-center rounded-full bg-black/55 px-3 text-[11px] font-medium text-white backdrop-blur-sm">
              {event.heroTags.feature}
            </span>
          </div>
          <span className="inline-flex h-7 shrink-0 items-center rounded-full bg-black/55 px-3 text-[10px] sm:text-[11px] font-medium text-white/90 backdrop-blur-sm">
            {event.heroTags.partner}
          </span>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* About + highlight tiles                                             */
/* ------------------------------------------------------------------ */
const HIGHLIGHT_ICONS: Record<NonNullable<EventHighlight["icon"]>, React.ElementType> = {
  calendar: CalendarDays,
  snowflake: Snowflake,
  music: AudioLines,
  dining: UtensilsCrossed,
  ticket: Ticket,
  users: Users,
  mic: Mic,
  trophy: Trophy,
};

export function AboutSection({ event }: { event: EventDetail }) {
  return (
    <section aria-labelledby="about-title" className="mt-6 sm:mt-8">
      <SectionTitle id="about-title">About This Event</SectionTitle>
      <div className="mt-3 space-y-3 text-sm leading-[23px] text-slate-600">
        {event.about.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {event.highlights.length > 0 && (
        <ul className="mt-[18px] grid grid-cols-2 md:grid-cols-4 gap-2">
        {event.highlights.map((h) => {
          const Icon = h.icon ? HIGHLIGHT_ICONS[h.icon] : highlightIcon(h.title);
          return (
            <li key={h.title} className="rounded-lg bg-hex-fde8ee px-3 py-3">
              <Icon className="size-4 text-brand-accent" aria-hidden="true" />
              <p className="mt-1.5 text-[15px] font-bold leading-5 text-slate-900">{h.title}</p>
              {h.subtitle && <p className="mt-1 text-[11px] text-slate-500">{h.subtitle}</p>}
            </li>
          );
        })}
        </ul>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Facilities, as chips right under About                               */
/* ------------------------------------------------------------------ */
export function FacilitiesSection({ event }: { event: EventDetail }) {
  if (!event.facilities?.length) return null;
  return (
    <section aria-labelledby="facilities-title" className="mt-6 sm:mt-8">
      <SectionTitle id="facilities-title">Facilities</SectionTitle>
      <ul className="mt-3 flex flex-wrap gap-2">
        {event.facilities.map((f) => (
          <li key={f} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-hex-fde8ee px-3 text-[13px] font-medium text-slate-800">
            <Check className="size-3.5 text-brand-accent" aria-hidden="true" />
            {f}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Refund flag: always visible, never folded into the accordion        */
/* ------------------------------------------------------------------ */
function RefundFlag({ refund }: { refund: NonNullable<EventDetail["refund"]> }) {
  const Icon = refund.refundable ? RotateCcw : Ban;
  return (
    <div
      className={`mt-3 flex items-start gap-3 rounded-xl border px-3.5 py-3 ${
        refund.refundable ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50"
      }`}
    >
      <Icon className={`mt-0.5 size-4 shrink-0 ${refund.refundable ? "text-emerald-600" : "text-brand-accent"}`} aria-hidden="true" />
      <div className="min-w-0">
        <span
          className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${
            refund.refundable ? "bg-emerald-600 text-white" : "bg-brand-accent dark:bg-[#c73f50] text-white"
          }`}
        >
          {refund.refundable ? "Refundable" : "Non-refundable"}
        </span>
        <p className="mt-1.5 text-xs leading-5 text-slate-600">{refund.terms}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Date & Time                                                          */
/* ------------------------------------------------------------------ */
export function DateTimeSection({ event }: { event: EventDetail }) {
  const badge = calendarBadge(event.startsAt);
  const range = isSameDay(event.startsAt, event.endsAt)
    ? formatFullDay(event.startsAt)
    : `${formatFullDay(event.startsAt)} — ${formatFullDay(event.endsAt)}`;
  return (
    <section aria-labelledby="date-title" className="mt-6 sm:mt-8 pb-5 sm:pb-6">
      <SectionTitle id="date-title">Date &amp; Time</SectionTitle>
      <div className="mt-3 sm:mt-4 flex items-center gap-3 sm:gap-4 rounded-xl px-0 sm:px-3">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
          <div className="grid size-[50px] shrink-0 place-content-center rounded-lg bg-rose-100 text-center text-brand-accent">
            <span className="text-[10px] font-semibold leading-3">{badge.month}</span>
            <span className="text-lg font-bold leading-5">{badge.day}</span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">{range}</p>
            <p className="mt-1 text-[11px] leading-4 text-slate-500">{event.scheduleNote}</p>
          </div>
        </div>
        <AddToCalendarMenu
          event={event}
          shortLabel="Add"
          className="inline-flex h-9 sm:h-8 shrink-0 items-center justify-center gap-1.5 rounded-full bg-rose-50 px-3 sm:px-3.5 text-xs font-medium text-slate-800 transition hover:bg-rose-100 cursor-pointer"
        />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Location, with a map when the venue has coordinates                  */
/* ------------------------------------------------------------------ */
export function LocationSection({ event }: { event: EventDetail }) {
  const directions = directionsUrl(event);
  const { coords } = event.venue;

  return (
    <section aria-labelledby="location-title" className="border-t border-rose-100 pt-5 pb-5 sm:pt-6 sm:pb-6">
      <div className="flex items-center justify-between gap-3">
        <SectionTitle id="location-title">Location</SectionTitle>
        <a
          href={directions}
          target="_blank"
          rel="noopener noreferrer"
          className="-mr-3 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-brand-accent hover:bg-rose-50 hover:text-brand-deep sm:text-xs"
        >
          <Navigation className="size-3.5" aria-hidden="true" />
          Get Directions
        </a>
      </div>
      <p className="mt-1 sm:mt-3 text-sm font-medium text-slate-900">{event.venue.name}</p>
      <p className="mt-0.5 text-[13px] sm:text-[11px] text-slate-500">{event.venue.address}</p>

      {coords && (
        <iframe
          title={`Map of ${event.venue.name}`}
          src={`https://www.google.com/maps?q=${coords[0]},${coords[1]}&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="mt-3 sm:mt-4 h-[180px] sm:h-[288px] w-full rounded-xl border-0 bg-hex-e8ebfb"
        />
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Organizer                                                            */
/* ------------------------------------------------------------------ */
const organizerHref = (organizer: EventDetail["organizer"]) =>
  `/organizers/${organizer.slug ?? organizer.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

export function OrganizerSection({ event }: { event: EventDetail }) {
  const { organizer } = event;
  return (
    <section aria-labelledby="organizer-title" className="border-t border-rose-100 pt-5 pb-4 sm:pt-6 sm:pb-5">
      <SectionTitle id="organizer-title">Organizer</SectionTitle>
      <div className="mt-3 sm:mt-4 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-6">
        <div className="flex flex-1 items-start gap-3 sm:gap-4">
          <span className="grid size-12 sm:size-14 shrink-0 place-items-center rounded-full bg-brand-accent dark:bg-[#c73f50] text-lg font-semibold text-white">
            {organizer.initial}
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              {organizer.name}
              {organizer.verified && (
                <BadgeCheck className="size-4 text-brand-accent" aria-label="Verified organizer" />
              )}
            </p>
            <p className="mt-1 max-w-[520px] text-[13px] leading-5 sm:text-[11px] sm:leading-[18px] text-slate-500">{organizer.bio}</p>
          </div>
        </div>
        <Link
          href={organizerHref(organizer)}
          className="self-start sm:self-center ml-[60px] sm:ml-0 inline-flex min-h-11 items-center text-sm sm:text-xs font-medium text-brand-accent hover:text-brand-deep whitespace-nowrap"
        >
          View organizer profile →
        </Link>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Ticket information accordion                                        */
/* ------------------------------------------------------------------ */
export function TicketInfoSection({ event }: { event: EventDetail }) {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section aria-labelledby="ticket-info-title" className="border-t border-rose-100 pt-5 sm:pt-6">
      <SectionTitle id="ticket-info-title">Ticket Information</SectionTitle>
      {event.isPast ? (
        // The cancellation window has closed for everyone, so the refund rules no longer apply.
        <div className="mt-3 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
          <CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-500" aria-hidden="true" />
          <div className="min-w-0">
            <span className="inline-flex h-6 items-center rounded-full bg-slate-600 dark:bg-[#45556c] px-2.5 text-xs font-semibold text-white">Event ended</span>
            <p className="mt-1.5 text-xs leading-5 text-slate-600">This event is over, so tickets can no longer be booked or cancelled.</p>
          </div>
        </div>
      ) : (
        event.refund && <RefundFlag refund={event.refund} />
      )}
      <div className="mt-1 sm:mt-2 divide-y divide-slate-100">
        {event.policies.map((p, i) => {
          const isOpen = open === i;
          const panelId = `policy-${i}`;
          return (
            <div key={p.title}>
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex min-h-[52px] w-full items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900 cursor-pointer"
                >
                  {p.title}
                  <ChevronDown
                    className={`size-4 shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-slate-700" : "text-brand-accent"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </h3>
              <div id={panelId} hidden={!isOpen} className="-mt-2 pb-5 text-xs leading-[23px] text-slate-500">
                {p.body}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

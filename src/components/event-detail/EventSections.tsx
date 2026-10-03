"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AudioLines,
  BadgeCheck,
  CalendarDays,
  ChevronDown,
  Clock,
  Landmark,
  MapPin,
  Mic,
  Navigation,
  ShieldCheck,
  Snowflake,
  Ticket,
  Trophy,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
        <ul className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-slate-700">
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

      <div className="relative mt-4 sm:mt-5 -mx-4 sm:mx-0 h-[240px] sm:h-[350px] overflow-hidden sm:rounded-2xl bg-slate-200">
        <img src={event.image} alt={event.title} className="h-full w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute inset-x-3 sm:inset-x-[18px] bottom-3 sm:bottom-[18px] flex items-end justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-black/55 px-3 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.08em] text-white backdrop-blur-sm">
              <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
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
const HIGHLIGHT_ICONS: Record<EventHighlight["icon"], React.ElementType> = {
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
    <section aria-labelledby="about-title" className="mt-8">
      <SectionTitle id="about-title">About This Event</SectionTitle>
      <div className="mt-3 space-y-3 text-sm leading-[23px] text-slate-600">
        {event.about.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      <ul className="mt-[18px] grid grid-cols-2 md:grid-cols-4 gap-2">
        {event.highlights.map((h) => {
          const Icon = HIGHLIGHT_ICONS[h.icon];
          return (
            <li key={h.title} className="rounded-lg bg-[#FDE8EE] px-3 py-3">
              <Icon className="size-4 text-brand-accent" aria-hidden="true" />
              <p className="mt-1.5 text-[15px] font-bold leading-5 text-slate-900">{h.title}</p>
              <p className="mt-1 text-[11px] text-slate-500">{h.subtitle}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Date & Time                                                          */
/* ------------------------------------------------------------------ */
const toGCalStamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

function downloadIcs(event: EventDetail) {
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TixOza//Events//EN",
    "BEGIN:VEVENT",
    `UID:${event.id}@tixoza`,
    `DTSTAMP:${toGCalStamp(new Date().toISOString())}`,
    `DTSTART:${toGCalStamp(event.startsAt)}`,
    `DTEND:${toGCalStamp(event.endsAt)}`,
    `SUMMARY:${event.title}`,
    `LOCATION:${event.venue.name}, ${event.venue.address}`,
    `DESCRIPTION:${event.scheduleNote}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `${event.id}.ics` });
  a.click();
  URL.revokeObjectURL(url);
}

export function DateTimeSection({ event }: { event: EventDetail }) {
  const badge = calendarBadge(event.startsAt);
  const range = isSameDay(event.startsAt, event.endsAt)
    ? formatFullDay(event.startsAt)
    : `${formatFullDay(event.startsAt)} — ${formatFullDay(event.endsAt)}`;
  const gcal =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    `&text=${encodeURIComponent(event.title)}` +
    `&dates=${toGCalStamp(event.startsAt)}/${toGCalStamp(event.endsAt)}` +
    `&location=${encodeURIComponent(`${event.venue.name}, ${event.venue.address}`)}` +
    `&details=${encodeURIComponent(event.scheduleNote)}`;

  return (
    <section aria-labelledby="date-title" className="mt-12 sm:mt-[69px] pb-8 sm:pb-[51px]">
      <SectionTitle id="date-title">Date &amp; Time</SectionTitle>
      <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 rounded-xl px-0 sm:px-3 pb-3 shadow-[0_1px_0_#f1f5f9]">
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
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex h-10 sm:h-8 w-full sm:w-auto items-center justify-center gap-1.5 rounded-full bg-rose-50 px-3.5 text-xs font-medium text-slate-800 transition hover:bg-rose-100 cursor-pointer"
            >
              <CalendarDays className="size-3.5 text-brand-accent" aria-hidden="true" />
              Add to Calendar
              <ChevronDown className="size-3" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-52 rounded-xl border-slate-200 p-1 shadow-lg">
            <DropdownMenuItem
              className="h-9 rounded-lg text-xs"
              onClick={() => window.open(gcal, "_blank", "noopener,noreferrer")}
            >
              Google Calendar
            </DropdownMenuItem>
            <DropdownMenuItem className="h-9 rounded-lg text-xs" onClick={() => downloadIcs(event)}>
              Apple / Outlook (.ics)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Location with illustrated venue map                                  */
/* ------------------------------------------------------------------ */
export function LocationSection({ event }: { event: EventDetail }) {
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${event.venue.name}, ${event.venue.address}`
  )}`;

  return (
    <section aria-labelledby="location-title" className="border-t border-rose-100 pt-5 pb-9">
      <div className="flex items-center justify-between gap-3">
        <SectionTitle id="location-title">Location</SectionTitle>
        <a
          href={directions}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-accent hover:text-brand-deep"
        >
          <Navigation className="size-3.5" aria-hidden="true" />
          Get Directions
        </a>
      </div>
      <p className="mt-3 text-sm font-medium text-slate-900">{event.venue.name}</p>
      <p className="mt-0.5 text-[11px] text-slate-500">{event.venue.address}</p>

      <div className="relative mt-4 h-[230px] sm:h-[288px] overflow-hidden rounded-xl bg-[#E8EBFB]">
        {/* Stylised street plan: decorative only */}
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 800 288" preserveAspectRatio="none" aria-hidden="true">
          <rect x="220" y="44" width="110" height="60" rx="4" fill="#F1F3FD" />
          <rect x="460" y="44" width="110" height="60" rx="4" fill="#F1F3FD" />
          <rect x="250" y="200" width="110" height="60" rx="4" fill="#F1F3FD" />
          <path d="M42 26 L120 18 L160 60 L120 120 L40 110 Z" fill="#DCE0F7" />
          <path d="M470 196 L640 210 L690 260 L470 262 Z" fill="#DCE0F7" />
          <path d="M120 0 L240 288" stroke="#fff" strokeWidth="10" />
          <path d="M430 0 L530 288" stroke="#fff" strokeWidth="10" opacity="0.9" />
          <path d="M600 0 L760 288" stroke="#fff" strokeWidth="10" />
          <path d="M0 165 L800 165" stroke="#fff" strokeWidth="12" />
          <path d="M415 0 L415 288" stroke="#fff" strokeWidth="9" />
        </svg>

        <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-[42%] flex-col items-center">
          <span className="relative z-10 grid size-9 place-items-center rounded-full bg-brand-accent text-white shadow-md ring-4 ring-white/60">
            <Landmark className="size-4" aria-hidden="true" />
          </span>
          <div className="-mt-3 w-[min(250px,80vw)] rounded-xl bg-white px-4 pt-5 pb-3 text-center shadow-lg">
            <p className="text-[13px] font-semibold text-slate-900">{event.venue.spot}</p>
            <p className="mt-0.5 truncate text-[11px] text-slate-500">{event.venue.spotNote}</p>
            <p className="mt-2.5 flex items-center justify-center gap-3 text-[10px] text-brand-accent">
              <span className="flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-brand-accent" aria-hidden="true" />
                {event.venue.tags[0]}
              </span>
              <span className="flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-brand-deep" aria-hidden="true" />
                {event.venue.tags[1]}
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Organizer                                                            */
/* ------------------------------------------------------------------ */
const organizerHref = (name: string) => `/organizers/${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

export function OrganizerSection({ event }: { event: EventDetail }) {
  const { organizer } = event;
  return (
    <section aria-labelledby="organizer-title" className="border-t border-rose-100 pt-8 pb-[31px]">
      <SectionTitle id="organizer-title">Organizer</SectionTitle>
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
        <div className="flex flex-1 items-start gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-accent text-lg font-semibold text-white">
            {organizer.initial}
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              {organizer.name}
              {organizer.verified && (
                <BadgeCheck className="size-4 text-brand-accent" aria-label="Verified organizer" />
              )}
            </p>
            <p className="mt-1 max-w-[520px] text-[11px] leading-[18px] text-slate-500">{organizer.bio}</p>
          </div>
        </div>
        <Link
          href={organizerHref(organizer.name)}
          className="self-start sm:self-center pl-[72px] sm:pl-0 text-xs font-medium text-brand-accent hover:text-brand-deep whitespace-nowrap"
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
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section aria-labelledby="ticket-info-title" className="border-t border-rose-100 pt-8">
      <SectionTitle id="ticket-info-title">Ticket Information</SectionTitle>
      <div className="mt-4 divide-y divide-slate-100">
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
                  className="flex min-h-[64px] w-full items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900 cursor-pointer"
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

/* ------------------------------------------------------------------ */
/* Contact card                                                         */
/* ------------------------------------------------------------------ */
export function ContactCard({ event }: { event: EventDetail }) {
  return (
    <section className="mt-12 sm:mt-16 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-[#FDE8EE] px-5 sm:px-6 py-5 sm:py-[26px]">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">Questions about this event?</h2>
        <p className="mt-1 text-[11px] text-slate-500">
          Contact {event.organizer.name} for corporate table bookings and special assistance.
        </p>
      </div>
      <Link
        href={organizerHref(event.organizer.name)}
        className="inline-flex h-10 sm:h-8 shrink-0 items-center justify-center rounded-full bg-white px-4 text-xs font-medium text-brand-accent shadow-sm transition hover:bg-rose-50"
      >
        Contact Organizer
      </Link>
    </section>
  );
}

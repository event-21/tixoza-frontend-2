"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  CalendarDays,
  CircleCheck,
  CircleX,
  Download,
  ExternalLink,
  Loader2,
  MapPin,
  QrCode,
  Star,
  Ticket,
} from "lucide-react";
import { formatPrice } from "@/data/events";
import { formatTime } from "@/data/eventDetails";
import type { Booking, BookingTab } from "@/data/bookings";
import { ticketIdFor } from "@/data/passes";
import { downloadTicketPdf } from "@/lib/ticketPdf";
import { RefundIcon } from "@/components/ui/RefundIcon";
import { TabFade } from "@/components/ui/SlidingTabs";
import { useMyReviews } from "@/lib/attendeeQueries";

const TABS: { id: BookingTab; label: string }[] = [
  { id: "upcoming", label: "Upcoming" },
  { id: "past", label: "Past" },
  { id: "cancelled", label: "Cancelled" },
];

const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "2-digit", month: "short", year: "numeric" })
    .format(new Date(iso))
    .replace(/^(\w+) /, "$1, ");

const SUBTITLE: Record<BookingTab, (total: number) => string> = {
  upcoming: (total) => `Managing ${total} event bookings & passes for`,
  past: () => "Viewing past event passes and completed experiences for",
  cancelled: () => "Viewing cancelled ticket reservations and refund tracking for",
};

const whitePill =
  "inline-flex h-10 sm:h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-surface px-2 sm:px-3.5 text-xs font-medium text-slate-900 transition hover:text-brand-accent active:scale-[0.98] cursor-pointer disabled:opacity-60";

function StatusPill({ tab }: { tab: BookingTab }) {
  if (tab === "cancelled")
    return (
      <span className="inline-flex h-[22px] items-center gap-2 rounded-full bg-hex-ffebf1 px-2.5 text-xs text-body">
        <span className="size-1.5 rounded-full bg-body" aria-hidden="true" />
        <span className="hidden sm:inline">Status: Booking</span> Cancelled
      </span>
    );
  if (tab === "past")
    return (
      <span className="inline-flex h-[22px] items-center gap-2 rounded-full bg-hex-f3f3f3 px-2.5 text-xs text-hex-8a8a8a">
        <span className="size-1.5 rounded-full bg-hex-8a8a8a" aria-hidden="true" />
        <span className="hidden sm:inline">Status: Event</span> Completed
      </span>
    );
  return (
    <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-rose-100 px-3 text-xs text-brand-accent">
      <BadgeCheck className="size-3.5" aria-hidden="true" />
      <span className="hidden sm:inline">Status:</span> Confirmed<span className="hidden sm:inline"> &amp; Ready</span>
    </span>
  );
}

function BookingCard({ booking, userName, reviewed }: { booking: Booking; userName: string; reviewed?: boolean }) {
  const [downloading, setDownloading] = useState(false);
  const [showRefund, setShowRefund] = useState(false);
  const cancelled = booking.tab === "cancelled";

  const download = async () => {
    setDownloading(true);
    try {
      await downloadTicketPdf(booking, userName);
    } finally {
      setDownloading(false);
    }
  };

  const passHref = booking.passHref ?? `/tickets/${ticketIdFor(booking.bookingId, 0)}`;
  // Past API orders can be reviewed; the form lives on the gate pass page (#review opens it).
  const canReview = booking.tab === "past" && !!booking.passHref;

  return (
    <article className="relative flex flex-col sm:flex-row overflow-hidden rounded-xl border border-rose-200/80 bg-surface hover:border-rose-300 hover:shadow-[0_8px_24px_-12px_rgba(199,63,80,0.35)]">
      {/* Whole card opens the pass; the action buttons and refund note sit above this layer */}
      <Link href={passHref} aria-hidden="true" tabIndex={-1} className="card-hit absolute inset-0 z-[1]" />
      {/* Phones show a 64px thumbnail next to the title instead of this 160px-tall image block. */}
      <div className="relative hidden shrink-0 bg-slate-200 sm:block sm:w-[288px]">
        <img
          src={booking.image}
          alt={booking.title}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
        {cancelled && (
          <span className="absolute left-3 top-3 inline-flex h-6 items-center gap-1.5 rounded-md bg-neutral-800/80 dark:bg-[#262626]/80 px-2 text-xs font-normal text-white">
            <CircleX className="size-3.5 text-hex-f30321" aria-hidden="true" />
            Cancelled
          </span>
        )}
        {booking.tab === "past" && (
          <span className="absolute left-3 top-3 inline-flex h-6 items-center gap-1.5 rounded-md bg-neutral-800/80 dark:bg-[#262626]/80 px-2 text-xs font-normal text-white">
            <CircleCheck className="size-3.5 text-emerald-500" aria-hidden="true" />
            Attended
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className={`relative px-3.5 pt-3.5 sm:px-6 sm:pt-[25px] pb-3 ${cancelled ? "sm:pb-[5px]" : "sm:pb-[9px]"}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusPill tab={booking.tab} />
            <p className="hidden text-xs text-slate-600 sm:block">
              Booking ID: <span className="font-semibold text-slate-900">{booking.bookingId}</span>
            </p>
          </div>
          <div className="mt-2 flex gap-3 sm:mt-0 sm:block">
            {/* eslint-disable-next-line @next/next/no-img-element -- API images come from any host */}
            <img src={booking.image} alt="" loading="lazy" className="size-16 shrink-0 rounded-lg bg-slate-200 object-cover sm:hidden" />
            <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 text-[15px] font-semibold leading-5 text-slate-900 sm:mt-1 sm:text-base sm:font-medium sm:leading-6">{booking.title}</h2>
          <div className="grid gap-x-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,auto)] lg:grid-cols-[minmax(0,436px)_minmax(0,1fr)]">
            <div className="min-w-0">
              <p className="mt-1 flex items-center gap-2 text-xs text-slate-600 sm:mt-2.5">
                <CalendarDays className="size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
                {shortDay(booking.startsAt)} • {formatTime(booking.startsAt)} IST
              </p>
              <p className="mt-1 flex items-center gap-2 text-xs text-slate-600 sm:mt-3">
                <MapPin className="size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
                <span className="truncate">{booking.venueLine}</span>
              </p>
            </div>
            <p className="mt-1 sm:mt-2 flex items-center gap-2 text-xs font-medium text-slate-900 sm:self-start sm:text-sm">
              <Ticket className="size-3.5 shrink-0 text-brand-accent sm:size-4" aria-hidden="true" />
              {booking.ticketsLabel}
            </p>
          </div>
            </div>
          </div>
          <p className="mt-2 truncate text-xs text-slate-500 sm:hidden">
            Booking ID: <span className="font-semibold text-slate-800">{booking.bookingId}</span>
          </p>
        </div>

        {/* Action band */}
        <div className="mt-auto flex flex-col gap-2.5 bg-hex-fde8ee px-3 py-2.5 sm:py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:min-h-[61px]">
          <div className={`relative z-[2] grid gap-2 sm:flex ${canReview ? "grid-cols-2" : "grid-cols-3"}`}>
            <Link
              href={passHref}
              className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[linear-gradient(97deg,#491a26_0%,var(--color-hex-c23d4e)_100%)] px-2 sm:px-4 text-xs font-semibold text-white transition hover:opacity-95 active:scale-[0.98]"
            >
              {cancelled ? <Ticket className="size-3.5" aria-hidden="true" /> : <QrCode className="size-3.5" aria-hidden="true" />}
              View Ticket
            </Link>
            <button type="button" onClick={download} disabled={downloading} className={whitePill}>
              {downloading ? (
                <Loader2 className="size-3.5 animate-spin text-brand-accent" aria-hidden="true" />
              ) : (
                <Download className="size-3.5 text-brand-accent" aria-hidden="true" />
              )}
              <span className="sm:hidden">Download</span>
              <span className="hidden sm:inline">Download Ticket</span>
            </button>
            <Link href={`/events/${booking.eventId}`} className={whitePill}>
              <ExternalLink className="size-3.5 text-brand-accent" aria-hidden="true" />
              View Event
            </Link>
            {canReview && (
              <Link href={`${passHref}#review`} className={whitePill}>
                <Star className={`size-3.5 text-brand-accent ${reviewed ? "fill-brand-accent" : ""}`} aria-hidden="true" />
                {reviewed ? "Edit Review" : "Write Review"}
              </Link>
            )}
          </div>

          {/* Only a cancelled booking with a real refund gets a note; the event's own policy lives on the event page. */}
          {cancelled && booking.refund ? (
            <div className="relative z-[2] self-end sm:self-auto">
              <button
                type="button"
                aria-expanded={showRefund}
                onClick={() => setShowRefund((v) => !v)}
                className="flex items-center gap-1.5 text-xs font-medium text-brand-accent hover:text-brand-deep cursor-pointer"
              >
                <RefundIcon />
                Refund status
              </button>
              {showRefund && (
                <p
                  role="status"
                  className="absolute bottom-full right-0 z-10 mb-2 w-64 rounded-lg border border-rose-200 bg-surface p-3 text-xs leading-4 text-slate-600 shadow-lg"
                >
                  {formatPrice(booking.refund)} refunded to your original payment method. It usually reflects within 5–7 working days.
                </p>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function TicketsView({ bookings, userName }: { bookings: Booking[]; userName: string }) {
  const [tab, setTab] = useState<BookingTab>("upcoming");
  // Which past orders already have a review, so their card says "Edit Review".
  const myReviews = useMyReviews(bookings.some((b) => b.tab === "past" && b.orderId));
  const reviewedOrders = new Set(myReviews.data?.map((r) => String(r.order)));
  const counts = Object.fromEntries(TABS.map((t) => [t.id, bookings.filter((b) => b.tab === t.id).length])) as Record<BookingTab, number>;
  const list = bookings
    .filter((b) => b.tab === tab)
    .sort((a, b) => (tab === "upcoming" ? a.startsAt.localeCompare(b.startsAt) : b.startsAt.localeCompare(a.startsAt)));

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-4 sm:pt-[51px] pb-12 xl:pb-[51px]">
      {/* Heading */}
      <div>
        <p className="flex items-center gap-1.5 text-xs tracking-[0.04em] text-brand-accent">
          <Ticket className="size-3.5" aria-hidden="true" />
          Attendee Dashboard
        </p>
        <h1 className="mt-1 text-2xl font-bold leading-8 tracking-[-0.03em] text-slate-900 sm:mt-[5px] sm:text-4xl sm:leading-10">My Tickets</h1>
        <p className="mt-1 text-[13px] text-slate-600 sm:mt-[5px] sm:text-sm">
          {SUBTITLE[tab](bookings.length)}{" "}
          <span className="font-medium text-slate-900 sm:text-base">{userName}</span>
        </p>
      </div>

      {/* Tabs */}
      <div role="tablist" aria-label="Booking status" className="mt-4 sm:mt-[31px] -mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="bookings-panel"
              onClick={() => setTab(t.id)}
              className={`inline-flex h-9 sm:h-[38px] shrink-0 items-center gap-2.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-brand-accent dark:bg-[#c73f50] px-4 text-white"
                  : "border border-hex-f5e2e5 bg-brand-pink px-[15px] text-body hover:border-rose-200 hover:text-slate-800"
              }`}
            >
              {t.label}
              <span
                className={`grid h-[21px] min-w-[14px] place-items-center rounded-[5px] bg-surface px-[3px] text-[11px] font-bold ${
                  active ? "text-brand-accent" : "text-body"
                }`}
              >
                {counts[t.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* List */}
      <TabFade tabKey={tab}>
      <div id="bookings-panel" role="tabpanel" className="mt-4 sm:mt-[30px] flex flex-col gap-3 sm:gap-[25px]">
        {list.length ? (
          list.map((b) => (
            <BookingCard key={b.bookingId} booking={b} userName={userName} reviewed={!!b.orderId && reviewedOrders.has(b.orderId)} />
          ))
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-rose-200 px-6 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-rose-50 text-brand-accent">
              <Ticket className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-base font-semibold text-slate-900">No {tab} bookings</p>
            <p className="mt-1 text-sm text-slate-500">Events you book will show up here with their entry passes.</p>
            <Link
              href="/events"
              className="mt-5 inline-flex h-10 items-center rounded-full bg-[linear-gradient(97deg,#421824_0%,var(--color-brand-accent)_100%)] px-5 text-sm font-semibold text-white"
            >
              Explore events
            </Link>
          </div>
        )}
      </div>
      </TabFade>
    </div>
  );
}

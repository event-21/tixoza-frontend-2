"use client";

import React, { useState } from "react";
import Link from "next/link";
import QRCode from "react-qr-code";
import {
  BadgeCheck,
  CalendarDays,
  Check,
  CircleCheck,
  Copy,
  CreditCard,
  Info,
  MapPin,
  Navigation,
  PartyPopper,
  QrCode,
  Share2,
  ShieldCheck,
  Ticket,
  Wallet,
} from "lucide-react";
import { formatPrice } from "@/data/events";
import { formatTime } from "@/data/eventDetails";
import { BACKEND_PENDING } from "@/components/portal/ui/DataState";
import type { CheckoutOrderView } from "@/lib/api/attendeeAdapters";
import { directionsUrl } from "@/lib/eventLinks";
import { AddToCalendarMenu } from "@/components/event-detail/AddToCalendarMenu";

const STEPS = ["Event", "Attendees", "Payment", "Confirmed"];

const longDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric" })
    .format(new Date(iso))
    .replace(/^(\w+) /, "$1, ");

function Stepper() {
  return (
    <ol className="mx-auto flex w-full max-w-[672px] items-start xl:-translate-x-2" aria-label="Booking progress">
      {STEPS.map((step, i) => {
        const last = i === STEPS.length - 1;
        return (
          <li key={step} className={`flex items-start ${last ? "" : "flex-1"}`} aria-current={last ? "step" : undefined}>
            <div className="flex w-16 sm:w-20 flex-col items-center">
              <span className="grid size-7 place-items-center rounded-full bg-brand-accent dark:bg-[#c73f50] text-white">
                {last ? <PartyPopper className="size-3.5" aria-hidden="true" /> : <Check className="size-3.5 stroke-[3]" aria-hidden="true" />}
              </span>
              <span className={`mt-2 text-[11px] sm:text-xs whitespace-nowrap ${last ? "font-semibold text-brand-accent" : "text-slate-600"}`}>
                {i + 1}. {step}
              </span>
            </div>
            {!last && <span className="mt-[13px] h-[1.5px] flex-1 bg-brand-accent/80" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}

/** Shown only for an order the API says is paid; the screen above decides that, never the URL. */
export function ConfirmationView({ order }: { order: CheckoutOrderView }) {
  const { event, lines, price, tickets, code: bookingId } = order;
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [passIndex, setPassIndex] = useState(0);

  const ticketCount = lines.reduce((n, l) => n + l.qty, 0);
  const pass = tickets[passIndex] ?? tickets[0];
  const passLabel = `${ticketCount} ${ticketCount === 1 ? "Pass" : "Passes"}`;
  const venueTitle = event.venue.subArea ? `${event.venue.name}, ${event.venue.subArea}` : event.venue.name;
  const venueLine = event.venue.gates ? `${event.venue.address} • ${event.venue.gates}` : event.venue.address;

  const copyId = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(bookingId);
      ok = true;
    } catch {
      // Clipboard API blocked (insecure context / no permission): fall back to a hidden textarea.
      const ta = Object.assign(document.createElement("textarea"), { value: bookingId });
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand("copy");
      ta.remove();
    }
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const share = async () => {
    const url = `${window.location.origin}/events/${event.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: event.title, text: `I'm going to ${event.title}!`, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShareNote("Event link copied");
        window.setTimeout(() => setShareNote(null), 1800);
      }
    } catch {
      /* User dismissed the share sheet */
    }
  };

  const pill =
    "inline-flex h-9 sm:h-[30px] min-w-0 items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-surface px-2 sm:px-3.5 text-[11px] sm:text-xs font-medium text-slate-800 transition hover:border-brand-accent hover:text-brand-accent cursor-pointer";

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-6 sm:pt-[31px] pb-12 xl:pb-[51px]">
      <Stepper />

      {/* Hero message */}
      <div className="mt-5 sm:mt-[17px] flex flex-col items-center text-center">
        <span className="inline-flex h-[27px] items-center gap-2 rounded-full bg-rose-100 px-4 text-[11px] sm:text-xs uppercase tracking-[0.04em] text-brand-accent">
          <BadgeCheck className="size-4" aria-hidden="true" />
          Booking Confirmed &amp; Guaranteed
        </span>
        <h1 className="mt-[7px] text-2xl leading-8 font-bold tracking-[-0.02em] text-slate-900">You&apos;re going!</h1>
        <p className="mt-1 max-w-[1020px] text-sm leading-6 text-slate-600">
          Your reservation is confirmed. Get ready for an unforgettable live experience. A copy of the receipt and digital
          passes have also been dispatched to your primary email.
        </p>
      </div>

      <div className="mt-6 sm:mt-[29px] grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,705px)_493px] xl:gap-[41px]">
        {/* Right column first on mobile: the pass is what people need at the gate */}
        <aside aria-label="Entry pass" className="lg:order-2 lg:sticky lg:top-[76px] rounded-xl border border-slate-200 bg-surface p-4 sm:p-6">
          <div className="flex h-[38px] items-center justify-between gap-2 rounded-md bg-hex-fde8ee px-2.5">
            <span className="flex min-w-0 items-center gap-2 sm:gap-2.5 whitespace-nowrap text-xs sm:text-[13px] font-semibold uppercase tracking-[0.06em] text-brand-accent">
              <QrCode className="size-[18px]" aria-hidden="true" />
              Turnstile Ready Pass
            </span>
            <span className="inline-flex h-[18px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-surface px-2 sm:px-2.5 text-[10px] text-brand-accent">
              <span className="size-[5px] rounded-full bg-brand-accent dark:bg-[#c73f50]" aria-hidden="true" />
              LIVE VALIDATED
            </span>
          </div>

          <div className="mt-[11px] flex h-[35px] items-center justify-between rounded-md border border-slate-200 px-2.5">
            <p className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase text-slate-500">Order ID</span>
              <span className="text-base font-semibold tracking-[-0.01em] text-brand-accent select-all">{bookingId}</span>
            </p>
            <button
              type="button"
              onClick={copyId}
              className="flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-brand-accent cursor-pointer"
              aria-live="polite"
            >
              {copied ? <CircleCheck className="size-4 text-emerald-600" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

          {tickets.length > 1 && (
            <div role="group" aria-label="Choose a pass" className="mt-3 flex flex-wrap justify-center gap-1.5">
              {tickets.map((t, i) => (
                <button
                  key={t.uuid}
                  type="button"
                  aria-pressed={i === passIndex}
                  onClick={() => setPassIndex(i)}
                  className={`h-7 rounded-full px-3 text-[11px] font-medium transition-colors cursor-pointer ${
                    i === passIndex ? "bg-brand-accent dark:bg-[#c73f50] text-white" : "bg-rose-100/80 text-slate-700 hover:bg-rose-100"
                  }`}
                >
                  Pass {i + 1}
                </button>
              ))}
            </div>
          )}

          {pass ? (
            <>
              {/* Scannable entry QR inside corner brackets */}
              <div className="relative mx-auto mt-5 size-[207px]">
                {(["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "left-0 bottom-0 border-l-2 border-b-2", "right-0 bottom-0 border-r-2 border-b-2"] as const).map(
                  (pos) => (
                    <span key={pos} className={`absolute size-5 border-brand-accent ${pos}`} aria-hidden="true" />
                  )
                )}
                <div className="absolute inset-[26px] grid place-items-center">
                  <QRCode value={pass.uuid} size={155} level="M" bgColor="#ffffff" fgColor="#000000" title={`Entry QR for ${pass.name}, booking ${bookingId}`} />
                </div>
              </div>
              <p className="mt-2 text-center text-[11px] font-medium text-slate-700">{pass.name}</p>
              <p className="mt-0.5 text-center text-[10px] text-slate-500">Turn your screen brightness up at the scanner</p>
            </>
          ) : (
            <p role="status" className="mt-5 rounded-lg bg-rose-50 px-4 py-6 text-center text-xs leading-5 text-slate-600">
              Your payment is confirmed and your passes are being issued. They&apos;ll appear in My Tickets shortly.
            </p>
          )}

          <Link
            href={`/tickets/${encodeURIComponent(bookingId)}`}
            className="mt-5 flex h-[52px] w-full items-center justify-center gap-3 rounded-full bg-[linear-gradient(97deg,#6b0f2a_0%,var(--color-brand-accent)_100%)] text-base font-semibold text-white transition hover:opacity-95 active:scale-[0.99]"
          >
            <Ticket className="size-[18px]" aria-hidden="true" />
            View Tickets ({passLabel})
          </Link>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled
              title={BACKEND_PENDING}
              className="flex h-10 sm:h-[30px] items-center justify-center gap-1.5 rounded-md bg-hex-fde8ee text-xs font-medium text-brand-accent opacity-50 cursor-not-allowed"
            >
              <CreditCard className="size-3.5" aria-hidden="true" />
              Apple Wallet
            </button>
            <button
              type="button"
              disabled
              title={BACKEND_PENDING}
              className="flex h-10 sm:h-[30px] items-center justify-center gap-1.5 rounded-md bg-hex-fde8ee text-xs font-medium text-brand-accent opacity-50 cursor-not-allowed"
            >
              <Wallet className="size-3.5" aria-hidden="true" />
              Google Wallet
            </button>
          </div>

          <div className="mt-2.5 border-t border-dashed border-rose-200 pt-3 flex items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-1.5 text-slate-600">
              <BadgeCheck className="size-3.5 text-brand-accent" aria-hidden="true" />
              Verified by TixOZA Vault
            </span>
            {pass && <span className="text-slate-500">Pass ID: {pass.uuid.slice(0, 8).toUpperCase()}</span>}
          </div>

          <div className="mt-[18px] flex gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-rose-100 text-brand-accent">
              <Info className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-slate-900">Government ID Required</p>
              <p className="mt-1.5 text-[11px] leading-4 text-slate-600">
                Primary attendee name must match a valid photo ID upon gate entry.
              </p>
            </div>
          </div>
        </aside>

        <div className="min-w-0 lg:order-1 flex flex-col gap-6 sm:gap-[31px]">
          {/* Event card */}
          <section aria-label="Event details" className="rounded-xl border border-slate-200 bg-surface p-4 sm:p-6">
            <div className="relative h-[200px] sm:h-[256px] overflow-hidden rounded-[10px] bg-slate-200">
              <img src={event.image} alt={event.title} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
              <span className="absolute left-3 top-3 inline-flex h-[22px] items-center gap-2 rounded-full bg-surface px-3 text-xs font-medium text-slate-900">
                <span className="size-1.5 rounded-full bg-brand-accent dark:bg-[#c73f50]" aria-hidden="true" />
                official live culture event
              </span>
              <div className="absolute inset-x-4 bottom-3.5">
                <p className="text-[11px] sm:text-xs uppercase tracking-[0.08em] text-white/85">TixOZA Live Series</p>
                <p className="mt-1 text-xl sm:text-2xl font-semibold leading-8 text-white">{event.title}</p>
              </div>
            </div>

            <dl className="mt-6 space-y-6 sm:space-y-[23px]">
              <div className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-rose-200 bg-rose-50 text-brand-accent">
                  <CalendarDays className="size-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <dt className="text-xs text-slate-600">Date &amp; Schedule</dt>
                  <dd className="mt-0.5 text-base font-semibold text-slate-900">
                    {longDay(event.startsAt)} • {formatTime(event.startsAt)} IST
                  </dd>
                  <dd className="mt-0.5 text-sm text-slate-600">{event.scheduleNote}</dd>
                </div>
              </div>
              <div className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-rose-200 bg-rose-50 text-brand-accent">
                  <MapPin className="size-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <dt className="text-xs text-slate-600">Venue &amp; Gate Access</dt>
                  <dd className="mt-0.5 text-base font-semibold text-slate-900">{venueTitle}</dd>
                  <dd className="mt-0.5 text-sm text-slate-600">{venueLine}</dd>
                </div>
              </div>
            </dl>

            <div className="mt-6 sm:mt-[23px] flex flex-nowrap items-center gap-1 sm:gap-4 rounded-3xl bg-hex-fde8ee p-1.5 sm:px-3 sm:py-[9px]">
              <AddToCalendarMenu
                event={event}
                chevron={false}
                align="left"
                shortLabel="Calendar"
                className={`${pill} flex-1 sm:flex-none`}
              />
              <a href={directionsUrl(event)} target="_blank" rel="noopener noreferrer" className={`${pill} flex-1 sm:flex-none`}>
                <Navigation className="size-3.5 text-brand-accent" aria-hidden="true" />
                <span className="truncate sm:hidden">Directions</span>
                <span className="hidden sm:inline">Get Directions</span>
              </a>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:ml-auto sm:flex-none">
                {shareNote && (
                  <span role="status" className="hidden sm:inline text-[11px] text-slate-600">
                    {shareNote}
                  </span>
                )}
                <button type="button" onClick={share} className={`${pill} w-full sm:w-auto`}>
                  <Share2 className="size-3.5 text-brand-accent" aria-hidden="true" />
                  <span className="truncate sm:hidden">{shareNote ? "Copied" : "Share"}</span>
                  <span className="hidden sm:inline">Share Event</span>
                </button>
              </div>
            </div>
          </section>

          {/* Passes + receipt */}
          <section aria-labelledby="passes-title" className="rounded-xl border border-slate-200 bg-surface p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 id="passes-title" className="flex items-center gap-2 text-base font-medium text-slate-900">
                <Ticket className="size-[18px] text-brand-accent" aria-hidden="true" />
                Reserved Passes ({passLabel} Confirmed)
              </h2>
              <span className="hidden sm:inline-flex h-[18px] items-center rounded-full bg-rose-100 px-3.5 text-[11px] text-brand-accent">
                Ready for Admission
              </span>
            </div>

            <ul className="mt-[17px] flex flex-col gap-3">
              {lines.map((l, i) => (
                <li key={l.tier.id} className="flex items-center justify-between gap-4 rounded-lg bg-hex-fde8ee px-3 py-2.5 sm:min-h-[65px]">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span className="size-1.5 shrink-0 self-center rounded-full bg-brand-accent dark:bg-[#c73f50]" aria-hidden="true" />
                      <span className="text-base font-medium text-slate-900">
                        {l.qty}× {l.tier.name}
                      </span>
                      <span className="text-xs text-slate-500">({formatPrice(l.tier.price)} each)</span>
                    </p>
                  </div>
                  <span className={`shrink-0 text-base font-semibold ${i === 0 ? "text-brand-accent" : "text-slate-900"}`}>
                    {formatPrice(l.tier.price * l.qty)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-[29px] space-y-1 px-0 sm:px-4 text-sm leading-5">
              <div className="flex justify-between text-slate-600">
                <dt>Tickets Subtotal</dt>
                <dd className="font-medium text-slate-900">{formatPrice(price.subtotal)}</dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>Booking &amp; Convenience Fee</dt>
                <dd className="font-medium text-slate-900">+{formatPrice(price.platformFee)}</dd>
              </div>
              {price.taxes > 0 && (
                <div className="flex justify-between text-slate-600">
                  <dt>Taxes</dt>
                  <dd className="font-medium text-slate-900">+{formatPrice(price.taxes)}</dd>
                </div>
              )}
              {price.discount > 0 && (
                <div className="flex justify-between text-brand-accent">
                  <dt>Discount</dt>
                  <dd>-{formatPrice(price.discount)}</dd>
                </div>
              )}
            </dl>

            <div className="mt-3 mx-0 sm:mx-4 flex items-center justify-between border-t border-slate-200 pt-3">
              <span className="text-base font-semibold text-slate-900">{price.total > 0 ? "Total Paid" : "Free Booking"}</span>
              <span className="text-2xl font-bold text-brand-accent">{formatPrice(price.total)}</span>
            </div>

            <div className="mt-[37px] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-[13px] sm:text-sm text-slate-600">
                <ShieldCheck className="size-4 text-brand-accent" aria-hidden="true" />
                Cryptographically secured on TixOZA Turnstile Net
              </p>
              <p className="flex items-center gap-2 text-xs uppercase tracking-[0.06em] text-slate-500">
                Reference ID:
                <span className="rounded bg-rose-50 px-2 py-0.5 font-semibold normal-case tracking-normal text-brand-accent">
                  {bookingId}
                </span>
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

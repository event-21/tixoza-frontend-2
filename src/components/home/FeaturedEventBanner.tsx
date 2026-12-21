"use client";

import React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { MapPin, Calendar, ArrowRight, Heart, Share2, Clock, Flame, Star } from "lucide-react";
import { categoryMeta, formatPrice, type EventCardData } from "@/data/events";
import { calendarBadge, formatTime } from "@/data/eventDetails";
import { useSavedIds, useToggleSaved } from "@/lib/attendeeQueries";
import { requestLogin } from "@/lib/loginPrompt";
import { useSignedIn } from "@/lib/session";

const priceLabel = (price: number | null) => (price === null ? "Coming soon" : price > 0 ? formatPrice(price) : "Free");

/** "5.4K+" from 5,412; small counts stay exact. */
const interestLabel = (n: number) =>
  n < 1000 ? n.toLocaleString("en-IN") : `${new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n)}+`;

/** Below this many views the count reads as "nobody's interested", so the card says when it starts instead. */
const SHOW_VIEWS_FROM = 50;

/** Whole days from today to the event's day, both in IST. */
function daysUntil(iso: string) {
  const day = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
  return Math.round((Date.parse(day(new Date(iso))) - Date.parse(day(new Date()))) / 86_400_000);
}

/** "Today", "Tomorrow", "Starts in 5 days"; nothing for far-off or past dates. */
function startsLabel(iso: string) {
  const d = daysUntil(iso);
  if (d < 0 || d > 30) return "";
  return d === 0 ? "Today" : d === 1 ? "Tomorrow" : `Starts in ${d} days`;
}

const weekdayTime = (iso: string) =>
  `${new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short" }).format(new Date(iso))} · ${formatTime(iso)}`;

const ROUND_ICON =
  "relative z-[2] grid size-9 place-items-center rounded-full bg-surface/90 text-brand-deep shadow-[0_1px_4px_rgba(0,0,0,0.25)] backdrop-blur-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer";

/** Save (to the account) and share, shared by both layouts. */
function useBannerActions(event: EventCardData, href: string) {
  const signedIn = useSignedIn();
  const savedIds = useSavedIds();
  const toggle = useToggleSaved();
  const saved = !!event.uuid && (toggle.isPending ? !toggle.variables?.saved : savedIds.has(event.uuid));

  const save = () => {
    if (!event.uuid) return;
    if (!signedIn) return requestLogin();
    toggle.mutate({ eventId: event.uuid, saved: savedIds.has(event.uuid) });
  };

  const share = async () => {
    const url = new URL(href, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title: event.title, url });
      } catch {
        // Closing the share sheet isn't an error.
      }
      return;
    }
    let copied = false;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      // Clipboard API blocked (no permission / not focused): fall back to a hidden textarea.
      const ta = Object.assign(document.createElement("textarea"), { value: url });
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      copied = document.execCommand("copy");
      ta.remove();
    }
    if (copied) toast.success("Link copied");
    else toast.error("Couldn't copy the link");
  };

  return { saved, saving: toggle.isPending, canSave: !!event.uuid, save, share };
}

function Actions({ actions }: { actions: ReturnType<typeof useBannerActions> }) {
  return (
    <div className="flex gap-2">
      {actions.canSave && (
        <button
          type="button"
          onClick={actions.save}
          disabled={actions.saving}
          aria-label={actions.saved ? "Remove from saved events" : "Save event"}
          aria-pressed={actions.saved}
          className={ROUND_ICON}
        >
          <Heart className={`size-[18px] ${actions.saved ? "fill-brand-accent text-brand-accent" : ""}`} />
        </button>
      )}
      <button type="button" onClick={actions.share} aria-label="Share event" className={ROUND_ICON}>
        <Share2 className="size-[17px]" />
      </button>
    </div>
  );
}

/** Glass calendar tile: month in the brand pink, day in white. */
function DateTile({ iso, large }: { iso: string; large?: boolean }) {
  const badge = calendarBadge(iso);
  return (
    <div
      className={`grid shrink-0 place-content-center overflow-hidden rounded-2xl border border-white/30 bg-white/15 text-center shadow-[0_8px_24px_-8px_rgba(0,0,0,0.5)] backdrop-blur-md ${large ? "size-[68px]" : "size-[54px] sm:size-14"}`}
      aria-hidden="true"
    >
      <span className={`font-bold uppercase tracking-[0.12em] text-[#FFC4CD] ${large ? "text-[11px] leading-3" : "text-[10px] leading-3"}`}>{badge.month}</span>
      <span className={`font-black text-white ${large ? "text-[30px] leading-8" : "text-[24px] leading-6"}`}>{badge.day}</span>
    </div>
  );
}

/** Gold "Featured" badge and the category with its emoji. */
function Chips({ category, emoji }: { category: string; emoji: string }) {
  return (
    <div className="relative z-[2] flex min-w-0 items-center gap-1.5 pointer-events-none">
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-[linear-gradient(135deg,var(--color-hex-ffe29a)_0%,var(--color-hex-ffb547)_100%)] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-hex-5a2a00 shadow-[0_4px_14px_-4px_rgba(255,181,71,0.8)]">
        <Star className="size-3 fill-current" aria-hidden="true" />
        Featured
      </span>
      <span className="truncate rounded-full border border-white/25 bg-black/30 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
        <span aria-hidden="true">{emoji} </span>
        {category}
      </span>
    </div>
  );
}

function Status({ status }: { status: { icon: React.ElementType; text: string; live?: boolean } | null }) {
  if (!status) return <span />;
  return (
    <span className="flex min-w-0 items-center gap-2 rounded-full border border-white/20 bg-white/10 py-1.5 pl-2.5 pr-3 text-[13px] font-semibold text-white backdrop-blur-md lg:border-white/15 lg:px-3 lg:text-sm">
      {status.live ? (
        <span className="relative flex size-2 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-hex-ffb547 opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-hex-ffb547" />
        </span>
      ) : (
        <status.icon className="size-4 shrink-0 text-[#FFC4CD]" aria-hidden="true" />
      )}
      <span className="truncate">{status.text}</span>
    </span>
  );
}

/** White pill with a light sweep on hover. */
const BOOK_BUTTON =
  "group/book relative flex shrink-0 items-center gap-2 overflow-hidden rounded-full bg-surface font-bold text-brand-deep shadow-[0_10px_30px_-10px_rgba(255,255,255,0.7)] transition-all hover:shadow-[0_12px_36px_-8px_rgba(255,255,255,0.9)] active:scale-[0.97] before:absolute before:inset-y-0 before:-left-1/2 before:w-1/3 before:-skew-x-12 before:bg-gradient-to-r before:from-transparent before:via-hex-ffd9df before:to-transparent before:transition-[left] before:duration-700 hover:before:left-[130%]";

function BookArrow({ large }: { large?: boolean }) {
  return (
    <span className={`relative grid place-items-center rounded-full bg-brand-deep dark:bg-[#421824] text-white transition-transform group-hover/book:translate-x-0.5 ${large ? "size-8" : "size-7"}`}>
      <ArrowRight className={large ? "size-[18px]" : "size-4"} aria-hidden="true" />
    </span>
  );
}

/** The event photo, blurred, behind everything: the card picks up the photo's colours. */
function Ambient({ image }: { image: string }) {
  return (
    <>
      <img src={image} alt="" aria-hidden="true" className="absolute inset-0 size-full scale-125 object-cover opacity-70 blur-2xl" />
      <div className="absolute inset-0 bg-[linear-gradient(125deg,rgba(43,12,22,0.94)_0%,rgba(98,26,44,0.86)_50%,rgba(170,48,70,0.78)_100%)]" />
      <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-hex-ff6b81/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 left-1/3 size-72 rounded-full bg-hex-ffb547/15 blur-3xl" />
    </>
  );
}

/** The top featured event from the API; nothing renders when there isn't one. */
export function FeaturedEventBanner({ event, interested = null }: { event: EventCardData | null; interested?: number | null }) {
  if (!event) return null;
  return <Banner event={event} interested={interested} />;
}

/**
 * One design on every screen. Phones and tablets: title, date and venue on the photo, with price on the button below.
 * Laptops and up: the photo framed on the left, the same details on the right. A single line says when it starts (or
 * how many viewed it, once that number is worth showing).
 */
function Banner({ event, interested }: { event: EventCardData; interested: number | null }) {
  const href = `/events/${event.id}`;
  const actions = useBannerActions(event, href);
  const { label: category, emoji } = categoryMeta(event.category);
  const starts = startsLabel(event.startsAt);
  const status =
    interested && interested >= SHOW_VIEWS_FROM
      ? { icon: Flame, text: `${interestLabel(interested)} people viewed` }
      : starts
        ? { icon: Clock, text: starts, live: true }
        : null;
  const price = priceLabel(event.price);

  return (
    <section aria-label="Featured event" className="w-full my-8 sm:my-12 xl:mt-[51px] xl:mb-[46px] px-4 sm:px-6 xl:px-0 font-['Roboto',sans-serif]">
      <div className="w-full max-w-[1240px] mx-auto">
        {/* Phones and tablets */}
        <article className="lg:hidden relative isolate overflow-hidden rounded-[22px] text-white shadow-[0_18px_40px_-18px_rgba(120,20,45,0.7)] ring-1 ring-brand-accent/40">
          <Ambient image={event.image} />
          {/* The whole photo opens the event; the save and share buttons sit above this layer. */}
          <div className="relative aspect-[4/3] sm:aspect-[2/1] md:aspect-[5/2]">
            <img src={event.image} alt="" className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.4)_0%,transparent_26%,transparent_40%,rgba(30,8,15,0.95)_100%)]" />
            <Link href={href} aria-label={event.title} className="absolute inset-0 z-[1]" />

            <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
              <Chips category={category} emoji={emoji} />
              <Actions actions={actions} />
            </div>

            <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end gap-3 sm:inset-x-5 sm:bottom-5">
              <DateTile iso={event.startsAt} />
              <div className="min-w-0">
                <h2 className="line-clamp-2 text-xl font-extrabold leading-6 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)] sm:text-2xl sm:leading-7">{event.title}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-[13px] text-white/90">
                  <MapPin className="size-3.5 shrink-0 text-[#FFC4CD]" aria-hidden="true" />
                  <span className="truncate">{event.venue}</span>
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-white/90">
                  <Calendar className="size-3.5 shrink-0 text-[#FFC4CD]" aria-hidden="true" />
                  <time dateTime={event.startsAt}>{weekdayTime(event.startsAt)}</time>
                </p>
              </div>
            </div>
          </div>

          <div className="relative flex items-center justify-between gap-3 px-3 py-3 sm:px-5">
            <Status status={status} />
            <Link href={href} className={`${BOOK_BUTTON} h-11 pl-4 pr-2 text-[15px]`}>
              <span className="relative">{event.price === null ? "View event" : `Book · ${price}`}</span>
              <BookArrow />
            </Link>
          </div>
        </article>

        {/* Laptops and desktops: framed photo left (16:9), details right */}
        <article className="hidden lg:flex relative isolate h-[320px] gap-2 overflow-hidden rounded-[24px] p-3 text-white shadow-[0_24px_60px_-24px_rgba(120,20,45,0.75)] ring-1 ring-brand-accent/40">
          <Ambient image={event.image} />

          <div className="group relative aspect-video h-full shrink-0 overflow-hidden rounded-[18px] shadow-[0_16px_40px_-12px_rgba(0,0,0,0.6)] ring-1 ring-white/15">
            <img src={event.image} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.35)_0%,transparent_35%)]" />
            <Link href={href} aria-label={event.title} className="absolute inset-0 z-[1]" />
            <div className="absolute left-4 top-4 right-4">
              <Chips category={category} emoji={emoji} />
            </div>
          </div>

          <div className="relative flex min-w-0 flex-1 flex-col px-6 py-4 xl:px-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                <DateTile iso={event.startsAt} large />
                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFC4CD]">Don&apos;t miss</span>
                  <h2 className="line-clamp-2 text-[26px] font-extrabold leading-8 xl:text-[32px] xl:leading-[38px]">
                    <Link href={href} className="hover:underline decoration-2 underline-offset-4">
                      {event.title}
                    </Link>
                  </h2>
                </div>
              </div>
              <Actions actions={actions} />
            </div>

            <div className="mt-5 flex flex-wrap gap-2 text-sm text-white/95">
              <span className="flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 backdrop-blur-md">
                <MapPin className="size-4 shrink-0 text-[#FFC4CD]" aria-hidden="true" />
                <span className="truncate">{event.venue}</span>
              </span>
              <span className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 backdrop-blur-md">
                <Calendar className="size-4 shrink-0 text-[#FFC4CD]" aria-hidden="true" />
                <time dateTime={event.startsAt}>{weekdayTime(event.startsAt)}</time>
              </span>
              {status && <Status status={status} />}
            </div>

            <div className="mt-auto flex items-end justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-2">
                <span className="whitespace-nowrap text-xs font-medium uppercase tracking-wider text-white/60">{event.price === null ? "Tickets" : "Tickets from"}</span>
                <span className="text-[28px] font-black leading-none">{price}</span>
              </div>
              <Link href={href} className={`${BOOK_BUTTON} h-12 pl-6 pr-2 text-base`}>
                <span className="relative">Book Tickets</span>
                <BookArrow large />
              </Link>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

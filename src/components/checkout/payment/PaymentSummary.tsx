import React from "react";
import { CalendarDays, CheckCircle2, Loader2, MapPin, TicketPercent } from "lucide-react";
import { formatPrice } from "@/data/events";
import { formatTime, type EventDetail } from "@/data/eventDetails";
import type { OrderLine } from "@/data/checkout";
import type { PriceBreakdown, PromoCode } from "@/lib/pricing";

const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric" })
    .format(new Date(iso))
    .replace(/^(\w+) /, "$1, ");

export type PayButtonState = "idle" | "processing" | "paid" | "hidden";

interface PaymentSummaryProps {
  event: EventDetail;
  lines: OrderLine[];
  price: PriceBreakdown;
  promo: PromoCode | null;
  buttonState: PayButtonState;
  onPay: () => void;
}

export function PaymentSummary({ event, lines, price, promo, buttonState, onPay }: PaymentSummaryProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      {/* Event */}
      <div className="relative rounded-lg bg-[#FDE8EE] p-3 sm:px-3 sm:pt-[11px] sm:pb-[13px]">
        <span className="absolute right-4 top-4 size-2 rounded-full bg-brand-accent" aria-hidden="true" />
        <p className="text-xs font-medium uppercase text-brand-accent">Event Checkout</p>
        <h2 className="mt-2 pr-4 text-base font-semibold leading-6 text-slate-900">{event.title}</h2>
        <p className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-600">
          <CalendarDays className="size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
          {shortDay(event.startsAt)} • {formatTime(event.startsAt)} IST
        </p>
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
          <MapPin className="size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
          <span className="truncate">{event.venue.name}, Ahmedabad</span>
        </p>
      </div>

      {/* Tickets */}
      <h3 className="mt-2.5 text-xs font-medium uppercase text-slate-700">Tickets Reserved</h3>
      <ul className="mt-[9px] space-y-2 px-0 sm:pr-3">
        {lines.map((l) => (
          <li key={l.tier.id} className="flex items-center justify-between gap-3 text-xs">
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-rose-50 font-bold text-slate-900">
                {l.qty}
              </span>
              <span className="truncate font-medium text-slate-900">{l.tier.name}</span>
            </span>
            <span className="font-semibold text-slate-900">{formatPrice(l.tier.price * l.qty)}</span>
          </li>
        ))}
      </ul>

      {/* Breakdown */}
      <dl className="mt-3 space-y-[6px] rounded-lg bg-[#FDF4F6] px-3 py-[11px] text-xs">
        <div className="flex justify-between text-slate-500">
          <dt>Subtotal</dt>
          <dd className="font-medium text-slate-900">{formatPrice(price.subtotal)}</dd>
        </div>
        <div className="flex justify-between text-slate-500">
          <dt>Booking &amp; Convenience Fee</dt>
          <dd className="font-medium text-slate-900">{formatPrice(price.platformFee)}</dd>
        </div>
        {price.taxes > 0 && (
          <div className="flex justify-between text-slate-500">
            <dt>Taxes (18% GST itemized)</dt>
            <dd className="font-medium text-slate-900">{formatPrice(price.taxes)}</dd>
          </div>
        )}
        {promo && price.discount > 0 && (
          <div className="flex justify-between text-brand-accent">
            <dt className="flex items-center gap-1.5">
              <TicketPercent className="size-3.5" aria-hidden="true" />
              Promo Discount ({promo.code})
            </dt>
            <dd className="font-medium">-{formatPrice(price.discount)}</dd>
          </div>
        )}
      </dl>

      <div className="mt-[11px] flex items-start justify-between">
        <div>
          <p className="text-lg font-semibold leading-6 text-slate-900">
            {buttonState === "paid" ? "Amount Paid" : "Total Amount"}
          </p>
          <p className="text-[10px] text-slate-500">All taxes and fees included</p>
        </div>
        <p className="pr-2.5 text-xl font-bold leading-6 text-brand-accent">{formatPrice(price.total)}</p>
      </div>

      {buttonState !== "hidden" && (
        <>
          <button
            type="button"
            onClick={onPay}
            disabled={buttonState !== "idle"}
            className={`mt-[11px] hidden lg:flex h-[53px] w-full items-center justify-center gap-2 rounded-full text-lg font-semibold text-white transition active:scale-[0.99] cursor-pointer disabled:cursor-default ${
              buttonState === "paid"
                ? "bg-emerald-600"
                : "bg-[linear-gradient(97deg,#6b0f2a_0%,#C73F50_100%)] shadow-[0_10px_24px_-10px_rgba(107,15,42,0.7)] hover:opacity-95 disabled:opacity-85"
            }`}
          >
            {buttonState === "processing" && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
            {buttonState === "paid" && <CheckCircle2 className="size-5" aria-hidden="true" />}
            {buttonState === "processing" ? "Processing…" : buttonState === "paid" ? "Paid" : "Payment"}
          </button>
          <p className="mt-2 hidden lg:block text-center text-[11px] text-slate-500">
            By clicking pay you agree to TixOZA Terms &amp; Ahmedabad Event Entry Rules.
          </p>
        </>
      )}
    </div>
  );
}

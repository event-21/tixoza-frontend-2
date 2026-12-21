"use client";

import React from "react";
import { Calendar, Eye, ImageIcon, Info, MapPin } from "lucide-react";
import { formatINR } from "../ui/format";
import { startAtOf, type WizardForm } from "@/lib/organizer-flow/wizard";
import { SectionHeading } from "./parts";
import { FileImage } from "./StepPhotos";

/** "Sun, 20 Dec · 7:00 PM" in IST, as on the public event card. */
function previewDate(iso: string) {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return "Date to be announced";
  const day = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).replace(/^(\w+)\s/, "$1, ");
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
  return `${day} · ${time}`;
}

function startingFrom(form: WizardForm) {
  const prices = form.tiers.filter((t) => t.active && t.price.trim() !== "" && Number.isFinite(Number(t.price))).map((t) => Number(t.price));
  if (!prices.length) return "—";
  const min = Math.min(...prices);
  return min === 0 ? "Free" : formatINR(min, { whole: Number.isInteger(min) });
}

/** The listing as attendees see it. Book Now is inert here. */
export function StepPreview({ form, thumbnail, existingImage, draftNote }: { form: WizardForm; thumbnail: File | null; existingImage: string | null; draftNote?: string }) {
  const place = [form.venue.trim(), form.city.trim()].filter(Boolean).join(", ");

  return (
    <div>
      <SectionHeading title="Event Preview" text="This is how attendees will see your event listing. Review everything before publishing." />
      {draftNote && (
        <p className="mt-4 flex items-start gap-2 rounded-lg border border-hex-bfdbfe bg-hex-eff6ff px-3.5 py-2.5 text-[13px] text-hex-1d4ed8">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {draftNote}
        </p>
      )}
      <article className="mt-[22px] overflow-hidden rounded-xl border border-line bg-surface shadow-[0_4px_20px_rgba(0,0,0,0.04)]" aria-label="Event listing preview">
        <div className="flex items-center justify-between gap-3 px-[18px] py-3.5">
          <span className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Eye className="size-4 text-brand-accent" aria-hidden="true" />
            Preview
          </span>
          <span className="inline-flex h-5 items-center rounded-full bg-[#421824] px-2 text-[11px] font-semibold text-white">{form.visibility === "private" ? "Private" : "Public"}</span>
        </div>
        {thumbnail ? (
          <FileImage file={thumbnail} alt="" className="h-[200px] w-full object-cover sm:h-[320px] lg:h-[420px]" />
        ) : existingImage ? (
          <img src={existingImage} alt="" className="h-[200px] w-full object-cover sm:h-[320px] lg:h-[420px]" />
        ) : (
          <div className="grid h-[200px] w-full place-items-center bg-[linear-gradient(135deg,#421824_0%,var(--color-brand-accent)_100%)] text-white/80 sm:h-[320px] lg:h-[420px]">
            <span className="flex flex-col items-center gap-2 text-sm">
              <ImageIcon className="size-8" aria-hidden="true" />
              No thumbnail yet
            </span>
          </div>
        )}
        <div className="px-[18px] pb-[18px] pt-[18px]">
          {(form.category || form.tags.length > 0) && (
            <div className="flex flex-wrap gap-2">
              {form.category && <span className="inline-flex h-[21px] items-center rounded-full bg-hex-ffebf1 px-2 text-[11px] font-semibold text-brand-accent">{form.category}</span>}
              {form.tags.map((tag) => (
                <span key={tag} className="inline-flex h-[21px] items-center rounded-full bg-hex-f4f4f5 px-2 text-[11px] font-semibold text-hex-52525b">
                  {tag}
                </span>
              ))}
            </div>
          )}
          <h4 className="mt-2.5 text-lg font-bold leading-7 text-ink">{form.title.trim() || "Untitled event"}</h4>
          <p className="mt-1.5 flex items-center gap-2 text-[13px] text-body">
            <Calendar className="size-4 shrink-0" aria-hidden="true" />
            {previewDate(startAtOf(form))}
          </p>
          <p className="mt-1.5 flex items-center gap-2 text-[13px] text-body">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            {place || "Venue to be announced"}
          </p>
          <div className="mt-2.5 flex items-end justify-between gap-3 border-t border-hex-eeeeee pt-2.5">
            <div>
              <div className="text-[11px] text-hint">Starting from</div>
              <div className="text-base font-bold leading-6 text-ink">{startingFrom(form)}</div>
            </div>
            <button
              type="button"
              disabled
              title="Booking opens once the event is approved"
              className="inline-flex h-9 cursor-not-allowed items-center rounded-lg bg-[linear-gradient(90deg,var(--color-brand-accent)_0%,#421824_100%)] px-3.5 text-sm font-semibold text-white shadow-[0_6px_16px_-6px_rgba(199,63,80,0.55)]"
            >
              Book Now
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

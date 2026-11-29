import React, { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, MapPin } from "lucide-react";
import { EventCard } from "@/components/events/EventCard";
import { ApiError } from "@/lib/api/client";
import { toEventCard } from "@/lib/api/events";
import { getPublicOrganizer } from "@/lib/api/platform";
import { ScrollToTop } from "@/components/layouts/ScrollToTop";

interface OrganizerPageProps {
  params: Promise<{ slug: string }>;
}

/** Cached per request, so generateMetadata and the page make one call between them. */
const loadOrganizer = cache(async (slug: string) => {
  try {
    return await getPublicOrganizer(slug);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
});

export async function generateMetadata({ params }: OrganizerPageProps): Promise<Metadata> {
  const organizer = await loadOrganizer((await params).slug);
  if (!organizer) return { title: "Organizer not found | TixOza" };
  return { title: `${organizer.organization_name} | TixOza`, description: organizer.short_bio || undefined };
}

export default async function PublicOrganizerPage({ params }: OrganizerPageProps) {
  const organizer = await loadOrganizer((await params).slug);
  if (!organizer) notFound();

  const name = organizer.organization_name;
  const place = [organizer.city, organizer.country].filter(Boolean).join(", ");
  const events = (organizer.events ?? []).map(toEventCard);

  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <ScrollToTop />
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-6 sm:pt-12 pb-12 xl:pb-[60px]">
        <header className="flex items-start gap-4">
          {/* The API has no organizer logo. */}
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-accent text-xl font-semibold text-white" aria-hidden="true">
            {name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-2xl sm:text-[34px] font-bold leading-8 sm:leading-10 tracking-[-0.02em] text-brand-deep">
              <span className="min-w-0 break-words">{name}</span>
              {organizer.is_verified && <BadgeCheck className="size-5 shrink-0 text-brand-accent" aria-label="Verified organizer" />}
            </h1>
            {place && (
              <p className="mt-1 flex items-center gap-1.5 text-[13px] text-slate-600">
                <MapPin className="size-3.5 text-brand-accent" aria-hidden="true" />
                {place}
              </p>
            )}
            {organizer.short_bio && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{organizer.short_bio}</p>}
          </div>
        </header>

        <section aria-labelledby="organizer-events" className="mt-10">
          <h2 id="organizer-events" className="text-lg sm:text-xl font-bold leading-7 text-slate-900">
            Upcoming Events
          </h2>
          {events.length ? (
            <div className="mt-4 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
              {events.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-xl border border-dashed border-slate-300 px-6 py-10 text-center text-sm text-slate-500">
              No upcoming events from this organizer right now.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";
import { getPlatformStats, listPublicOrganizers } from "@/lib/api/platform";

export const metadata: Metadata = {
  title: "Organizers | TixOza",
  description: "Discover the organizers hosting events on TixOza.",
};

const number = new Intl.NumberFormat("en-IN");

export default async function OrganizersPage() {
  // Stats are decoration: the list still renders if they fail.
  const [organizers, stats] = await Promise.all([listPublicOrganizers(), getPlatformStats().catch(() => null)]);

  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-6 sm:pt-12 pb-12 xl:pb-[60px]">
        <h1 className="text-2xl sm:text-[34px] font-bold leading-8 sm:leading-10 tracking-[-0.02em] text-brand-deep">Organizers</h1>
        {stats && (
          <p className="mt-2 text-sm text-slate-600">
            {number.format(stats.total_organizers)} organizers • {number.format(stats.total_events)} events • {number.format(stats.total_tickets_sold)} tickets sold
          </p>
        )}

        {organizers.results.length ? (
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {organizers.results.map((o) => {
              const place = [o.city, o.country].filter(Boolean).join(", ");
              return (
                <li key={o.id}>
                  <Link href={`/organizers/${encodeURIComponent(o.slug)}`} className="flex h-full items-start gap-3 rounded-xl border border-slate-200 bg-surface p-4 transition-colors hover:border-brand-accent">
                    {/* The API has no organizer logo. */}
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-accent dark:bg-[#c73f50] text-base font-semibold text-white" aria-hidden="true">
                      {o.organization_name.charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-base font-semibold text-slate-900">
                        <span className="min-w-0 truncate">{o.organization_name}</span>
                        {o.is_verified && <BadgeCheck className="size-4 shrink-0 text-brand-accent" aria-label="Verified organizer" />}
                      </span>
                      {place && (
                        <span className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                          <MapPin className="size-3 text-brand-accent" aria-hidden="true" />
                          {place}
                        </span>
                      )}
                      {o.short_bio && <span className="mt-1.5 line-clamp-2 block text-[13px] leading-5 text-slate-600">{o.short_bio}</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-8 rounded-xl border border-dashed border-slate-300 px-6 py-10 text-center text-sm text-slate-500">No organizers to show yet.</p>
        )}
      </div>
    </div>
  );
}

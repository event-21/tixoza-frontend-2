"use client";

// Organizer Dashboard (screens 01–05): title, stat cards, KYC banner and the URL-driven tabs.
import React from "react";
import Link from "next/link";
import { BarChart3, CalendarDays, IndianRupee, Plus, ShieldCheck, Users } from "lucide-react";
import { ORGANIZER_NEW_EVENT, organizerProfileTab } from "@/lib/organizer";
import { dashboardStats, useMyEvents, useOrganizerKpis, useOrganizerProfile } from "@/lib/organizer-flow/dashboard";
import { useKyc } from "./useKyc";
import { firstNameOf } from "@/lib/organizer-flow/profile";
import { useCurrentUser } from "@/lib/session";
import { buttonClass, GradientTitle, LinkButton, PageContainer, PillTabs, Skeleton, StatCard, useActiveTab } from "../ui/kit";
import { formatCount, formatINR } from "../ui/format";
import { OverviewTab } from "./OverviewTab";
import { EventsTab } from "./EventsTab";
import { OrdersTab } from "./OrdersTab";
import { PayoutsTab } from "./PayoutsTab";
import { TabFade } from "@/components/ui/SlidingTabs";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "events", label: "Events" },
  { id: "orders", label: "Orders" },
  { id: "payouts", label: "Payouts" },
] as const;
type TabId = (typeof TABS)[number]["id"];
const TAB_IDS = TABS.map((t) => t.id) as TabId[];

function KycBanner() {
  const { state, figures, loading, profile, balance } = useKyc();
  if (loading || profile.isError || state.complete) return null;
  const parts = [...state.problems, `Available balance ${balance.isSuccess ? formatINR(figures.balance) : "—"}`];
  return (
    <div role="status" className="mt-[29px] flex flex-col gap-4 rounded-xl border border-hex-fde68a bg-hex-fffbeb px-5 py-4 sm:flex-row sm:items-center">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-hex-fef3c7 text-hex-d97706">
        <ShieldCheck className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold leading-5 text-hex-92400e">Complete your verification to unlock payouts</p>
        <p className="text-[13px] leading-5 text-hex-b45309">{parts.join(" · ")}</p>
      </div>
      <Link href={organizerProfileTab("organizer")} className={buttonClass("warning", "sm", "w-fit")}>
        Complete KYC
      </Link>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- props kept for the route's existing call signature
export function OrganizerDashboard(_props: { eventId?: string }) {
  const profile = useOrganizerProfile();
  const me = useCurrentUser().data;
  const kpis = useOrganizerKpis();
  const events = useMyEvents();
  const tab = useActiveTab(TAB_IDS);
  const stats = dashboardStats(kpis.data, events.data);
  const kpiLoading = kpis.isPending;

  return (
    <PageContainer>
      {/* Phones: title and a compact "+ Create" share one row; larger screens keep the full button. */}
      <div className="flex items-start justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <GradientTitle>Organizer Dashboard</GradientTitle>
          <p className="mt-0.5 truncate text-sm leading-5 text-body sm:mt-[3px] sm:text-[15px] sm:leading-6">
            {profile.isPending ? <Skeleton className="mt-1 h-4 w-48" /> : `Welcome back, ${profile.data?.organization_name || firstNameOf(me) || "there"}!`}
          </p>
        </div>
        <LinkButton href={ORGANIZER_NEW_EVENT} size="sm" aria-label="Create Event" className="mt-0.5 sm:mt-[7px] sm:h-10 sm:px-5 sm:text-sm">
          <Plus className="size-4" aria-hidden="true" />
          <span className="sm:hidden">Create</span>
          <span className="hidden sm:inline">Create Event</span>
        </LinkButton>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-[23px] sm:gap-5 xl:grid-cols-4">
        <StatCard label="Total Revenue" value={formatINR(stats.revenue, { whole: true })} icon={IndianRupee} tone="green" loading={kpiLoading} />
        <StatCard label="Active Events" value={formatCount(stats.activeEvents)} icon={CalendarDays} tone="red" loading={events.isPending} />
        <StatCard label="Tickets Sold" value={formatCount(stats.ticketsSold)} icon={Users} tone="blue" loading={kpiLoading} />
        <StatCard label="Total Events" value={formatCount(stats.totalEvents)} icon={BarChart3} tone="purple" loading={events.isPending && kpiLoading} />
      </div>

      <KycBanner />

      <div className="mt-7">
        <PillTabs tabs={[...TABS]} label="Dashboard sections" />
      </div>

      <TabFade tabKey={tab} className="mt-7">
        {tab === "overview" && <OverviewTab />}
        {tab === "events" && <EventsTab />}
        {tab === "orders" && <OrdersTab />}
        {tab === "payouts" && <PayoutsTab />}
      </TabFade>
    </PageContainer>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  BadgeCheck,
  BellRing,
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  CircleCheck,
  FileX2,
  Heart,
  IdCard,
  Landmark,
  Laptop,
  Mail,
  MapPin,
  MessageSquareText,
  Pencil,
  QrCode,
  ReceiptText,
  RectangleEllipsis,
  RotateCcwKey,
  Settings,
  ShieldCheck,
  ShieldHalf,
  Smartphone,
  TabletSmartphone,
  Ticket,
  TriangleAlert,
  Wallet,
  AlarmClock,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { ALERT_PREFS, type AlertPref, type NextPass } from "@/data/account";
import type { Profile as ApiProfile } from "@/lib/api/auth";
import { changePassword, updateMe } from "@/lib/api/attendee";
import { sessionToDevice } from "@/lib/api/attendeeAdapters";
import { ApiError } from "@/lib/api/client";
import { useRevokeOtherSessions, useRevokeSession, useSessions } from "@/lib/attendeeQueries";
import { ME_QUERY_KEY } from "@/lib/session";
import { ChangePasswordDialog, DeleteAccountDialog, EditProfileDialog, GateProtocolDialog, type Profile } from "./AccountDialogs";

const ist = (opts: Intl.DateTimeFormatOptions) => (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", ...opts }).format(new Date(iso));
const monthShort = ist({ month: "short" });
const dayNum = ist({ day: "numeric" });
const monthYear = ist({ month: "short", year: "numeric" });
const fullDate = ist({ day: "numeric", month: "short", year: "numeric" });

const MEMBER_LABEL = "TixOza Member";

const SECTIONS = [
  { id: "personal", label: "Personal Details", icon: IdCard },
  { id: "records", label: "Ticketing & Orders", icon: Ticket },
  { id: "alerts", label: "Alert Preferences", icon: BellRing },
  { id: "security", label: "Security & Login", icon: ShieldHalf },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"] | "delete";

/** Sections hidden for now (with their menu links). Remove an id to show it again. */
const HIDDEN_SECTIONS: ReadonlySet<SectionId> = new Set<SectionId>(["alerts", "delete"]);
const isShown = (id: SectionId) => !HIDDEN_SECTIONS.has(id);
const MENU_SECTIONS = SECTIONS.filter((s) => isShown(s.id));

const PAGE_LINKS = [
  { href: "/account/orders", label: "Orders & Payments", icon: ReceiptText },
  { href: "/account/notifications", label: "Notifications", icon: Bell },
  { href: "/account/settings", label: "Settings", icon: Settings },
] as const;

const ALERT_ICONS: Record<AlertPref["id"], React.ElementType> = {
  reminders: AlarmClock,
  whatsapp: TabletSmartphone,
  receipts: ReceiptText,
};

interface AccountViewProps {
  user: ApiProfile;
  summary: { activeTickets: number; savedEvents: number; nextPass: NextPass | null };
}

export function AccountView({ user, summary }: AccountViewProps) {
  const queryClient = useQueryClient();
  const profile: Profile = { name: user.name || user.email.split("@")[0], email: user.email, city: user.city ?? "" };
  const phone = user.phone || "Not added";
  const [alerts, setAlerts] = useState(() => Object.fromEntries(ALERT_PREFS.map((a) => [a.id, a.enabled])) as Record<AlertPref["id"], boolean>);
  const sessionsQuery = useSessions();
  const revokeOne = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();
  const sessions = sessionsQuery.data?.map((s) => sessionToDevice(s)) ?? [];
  const [active, setActive] = useState<SectionId>("personal");
  const [dialog, setDialog] = useState<"edit" | "password" | "delete" | "protocol" | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const initials = profile.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Highlight the menu entry for the section currently in view.
  useEffect(() => {
    const els = [...MENU_SECTIONS.map((s) => s.id), "delete"].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id as SectionId);
      },
      { rootMargin: "-90px 0px -55% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const jump = (id: SectionId) => {
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const flash = (msg: string) => {
    setNote(msg);
    window.setTimeout(() => setNote(null), 2800);
  };

  const card = "rounded-2xl border border-slate-200 bg-white";
  const sectionCard = `${card} scroll-mt-24 px-4 pt-5 pb-5 sm:px-6 sm:pt-6 sm:pb-6`;
  const heading = "flex items-center gap-2 text-lg font-semibold leading-6 text-slate-900";
  const sub = "mt-[5px] text-xs leading-4 text-slate-600";

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-5 sm:pt-[21px] pb-12 xl:pb-[49px]">
      {/* Header */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs leading-4 text-slate-600">
        <Link href="/" className="hover:text-brand-accent">
          Home
        </Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <span>Account</span>
        <ChevronRight className="size-3" aria-hidden="true" />
        <span className="font-medium text-brand-accent" aria-current="page">
          Profile &amp; Settings
        </span>
      </nav>
      <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-[28px] sm:text-4xl font-bold leading-10 tracking-[-0.02em] text-slate-900">Account &amp; Profile</h1>
            <span className="flex h-[23px] w-fit items-center gap-1.5 rounded-full bg-[#FFE4EA] px-3 text-[11px] text-slate-800">
              <span className="size-1.5 rounded-full bg-green-500" aria-hidden="true" />
              Account Status: Active
            </span>
          </div>
          <p className="mt-[7px] text-sm leading-5 text-slate-600">
            Manage your verified credentials, stadium entry wristbands, connected devices, and live event alerts.
          </p>
        </div>
        <span className="flex h-[30px] w-fit shrink-0 items-center gap-2 rounded-full bg-[#FFF0F4] px-4 text-xs font-semibold text-brand-accent">
          <BadgeCheck className="size-4" aria-hidden="true" />
          {user.is_email_verified ? "Verified Account" : "Email not verified"}
        </span>
      </div>

      <div className="mt-6 sm:mt-[29px] grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[287px_minmax(0,1fr)] xl:gap-[34px]">
        {/* Left column */}
        {/* Sticks below the navbar on desktop while the right column scrolls */}
        <aside className="flex flex-col gap-6 sm:gap-7 lg:sticky lg:top-20 lg:max-h-[calc(100vh-96px)] lg:overflow-y-auto scrollbar-none xl:top-[84px] xl:max-h-[calc(100vh-100px)]">
          <section aria-label="Profile summary" className={`${card} px-4 sm:px-6 pt-6 pb-6 text-center`}>
            <div className="relative mx-auto size-20">
              <span className="grid size-20 place-items-center rounded-full bg-[#C64251] text-[26px] font-semibold text-white">{initials}</span>
              <span className="absolute -right-0.5 bottom-0.5 grid size-[22px] place-items-center rounded-full border-2 border-white bg-green-500 text-white">
                <Check className="size-3 stroke-[3]" aria-label="Verified" />
              </span>
            </div>
            <p className="mt-[11px] text-lg font-semibold leading-6 text-slate-900">{profile.name}</p>
            <span className="mx-auto mt-1.5 flex h-[18px] w-fit items-center rounded-full bg-[#FFE4EA] px-2.5 text-[10px] font-medium text-brand-deep">
              {MEMBER_LABEL}
            </span>
            <ul className="mt-5 space-y-1.5 rounded-xl bg-[#FFF2F2] px-3.5 py-3 text-left text-xs leading-4 text-slate-600">
              <li className="flex items-center gap-2">
                <CalendarDays className="size-3.5 text-brand-accent" aria-hidden="true" />
                Member since {monthYear(user.date_joined)}
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="size-3.5 text-brand-accent" aria-hidden="true" />
                {profile.city || "City not added"}
              </li>
              <li className="flex items-center gap-2 font-semibold text-slate-900">
                <Ticket className="size-3.5 text-brand-accent" aria-hidden="true" />
                {user.events_attended} {user.events_attended === 1 ? "Event" : "Events"} Attended
              </li>
            </ul>
            <button
              type="button"
              onClick={() => setDialog("edit")}
              className="mt-[11px] flex h-[31px] w-full items-center justify-center gap-1.5 rounded-full bg-[#FFF2F2] text-xs font-semibold text-brand-accent transition hover:bg-rose-100 active:scale-[0.98] cursor-pointer"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit Profile Details
            </button>
          </section>

          <nav aria-label="Account menu" className={`${card} px-3 pt-[21px] pb-[11px]`}>
            <p className="px-3 text-[11px] font-medium uppercase leading-[14px] tracking-[0.08em] text-slate-600">Account Menu</p>
            <ul className="mt-2.5 space-y-1">
              {MENU_SECTIONS.map((s) => {
                const on = active === s.id;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => jump(s.id)}
                      aria-current={on ? "true" : undefined}
                      className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors cursor-pointer ${
                        on ? "bg-[#FFF2F2] text-brand-accent" : "text-slate-900 hover:bg-slate-50"
                      }`}
                    >
                      <s.icon className={`size-4 shrink-0 ${on ? "text-brand-accent" : "text-slate-700"}`} aria-hidden="true" />
                      <span className="flex-1">{s.label}</span>
                      {s.id === "records" ? (
                        <span className="grid size-[18px] place-items-center rounded-full bg-[#FFE4EA] text-[9px] font-semibold text-brand-accent">
                          {summary.activeTickets}
                        </span>
                      ) : (
                        <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            {/* Pages of their own; on phones the navbar user menu isn't shown, so this is the way in */}
            <div className="mx-3 mt-[9px] border-t border-slate-100" />
            <ul className="mt-1.5 space-y-1">
              {PAGE_LINKS.map((p) => (
                <li key={p.href}>
                  <Link
                    href={p.href}
                    className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm text-slate-900 transition-colors hover:bg-slate-50"
                  >
                    <p.icon className="size-4 shrink-0 text-slate-700" aria-hidden="true" />
                    <span className="flex-1">{p.label}</span>
                    <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            {isShown("delete") && (
              <>
                <div className="mx-3 mt-[9px] border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => jump("delete")}
                  className="mt-1.5 flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm text-red-700 transition-colors hover:bg-red-50 cursor-pointer"
                >
                  <FileX2 className="size-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1">Delete Account</span>
                  <ArrowRight className="size-4 text-brand-accent" aria-hidden="true" />
                </button>
              </>
            )}
          </nav>

          <section aria-labelledby="stadium-title" className="rounded-2xl bg-[#FFF2F2] px-[13px] pt-[13px] pb-2.5">
            <h2 id="stadium-title" className="flex items-center gap-2 text-base font-semibold leading-6 text-brand-accent">
              <Landmark className="size-[18px]" aria-hidden="true" />
              Narendra Modi Stadium Pass
            </h2>
            <p className="mt-[9px] text-xs leading-[17.5px] text-slate-600">
              Next entry scan scheduled for Ahmedabad T20 Showdown. E-pass auto-syncs with your phone wallet 4 hours prior to toss.
            </p>
            <button
              type="button"
              onClick={() => setDialog("protocol")}
              className="mt-[11px] text-[10px] font-semibold leading-3 text-brand-accent hover:text-brand-deep cursor-pointer"
            >
              Read Stadium Gate Protocol →
            </button>
          </section>
        </aside>

        {/* Right column */}
        <div className="flex min-w-0 flex-col gap-6 sm:gap-7">
          <section id="personal" aria-labelledby="personal-title" className={sectionCard}>
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 id="personal-title" className={heading}>
                  <IdCard className="size-5 text-brand-accent" aria-hidden="true" />
                  Personal Identification
                </h2>
                <p className={sub}>Verified records used for stadium entry wristbands, festival box-office pickups, and QR e-tickets.</p>
              </div>
              <button
                type="button"
                onClick={() => setDialog("edit")}
                className="shrink-0 text-xs font-semibold text-brand-accent hover:text-brand-deep cursor-pointer"
              >
                Request Change
              </button>
            </div>
            <div className="mt-2 border-t border-slate-100" />
            <div className="mt-[25px] grid gap-3 sm:grid-cols-2 xl:grid-cols-3 xl:gap-4">
              <IdentityCard
                label="Legal Name"
                value={profile.name}
                corner={<ShieldCheck className="size-4 text-brand-accent" aria-label="Protected" />}
                meta={
                  <>
                    <CircleCheck className="size-3.5 text-emerald-600" aria-hidden="true" />
                    Matches Govt Photo ID
                  </>
                }
              />
              <IdentityCard
                label="Email Address"
                value={profile.email}
                corner={user.is_email_verified ? <VerifiedPill /> : undefined}
                meta={
                  <>
                    <Mail className="size-3.5 text-emerald-600" aria-hidden="true" />
                    Primary Ticket Destination
                  </>
                }
              />
              <IdentityCard
                label="Contact Phone"
                value={phone}
                corner={user.is_phone_verified ? <VerifiedPill /> : undefined}
                meta={
                  <>
                    <MessageSquareText className="size-3.5 text-emerald-600" aria-hidden="true" />
                    SMS &amp; WhatsApp Fast Pass
                  </>
                }
              />
            </div>
          </section>

          <section id="records" aria-labelledby="records-title" className={sectionCard}>
            <h2 id="records-title" className={heading}>
              <Archive className="size-5 text-brand-accent" aria-hidden="true" />
              Ticketing &amp; Commercial Records
            </h2>
            <p className={sub}>Active festival wristbands, saved artist tours, transaction history, and official GST invoices.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 xl:gap-4">
              <RecordCard
                icon={Ticket}
                pill={<span className="rounded-full bg-brand-accent px-2 py-0.5 text-[10px] leading-3 font-medium text-white">{summary.activeTickets} Active</span>}
                title="My Tickets"
                text="View upcoming passes, download QR tickets, and check venue entry gates and parking slots."
                href="/tickets"
                cta="View All Tickets"
              />
              <RecordCard
                icon={Heart}
                pill={<span className="rounded-full bg-white px-2 py-0.5 text-[10px] leading-3 text-slate-700">{summary.savedEvents} Saved</span>}
                title="Saved Events"
                text="Curated shortlist of concerts, live comedy tours, and weekend food festivals in Ahmedabad."
                href="/saved"
                cta="View Saved Events"
              />
              <RecordCard
                icon={Wallet}
                pill={<span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] leading-3 font-medium text-emerald-700">Razorpay Secured</span>}
                title="Orders & Invoices"
                text="Saved payment methods (UPI, Cards), billing addresses, and downloadable GST tax invoices."
                href="/account/orders"
                cta="Manage Payments"
              />
            </div>

            {summary.nextPass && (
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-slate-100 px-4 py-4 sm:h-[82px] sm:flex-nowrap sm:py-0">
                <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-lg bg-[#C84153] text-white">
                  <span className="text-[9px] font-semibold uppercase leading-3">{monthShort(summary.nextPass.startsAt)}</span>
                  <span className="text-lg font-bold leading-5">{dayNum(summary.nextPass.startsAt)}</span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-base font-semibold leading-5 text-slate-900">
                    {summary.nextPass.title}
                    <span className="rounded-full bg-[#FFE1E7] px-2 py-0.5 text-[9px] leading-3 font-medium text-brand-accent">{summary.nextPass.tierName}</span>
                  </p>
                  <p className="mt-1 text-xs leading-4 text-slate-600">
                    {summary.nextPass.venueLine} • {summary.nextPass.qty} {summary.nextPass.qty === 1 ? "Ticket" : "Tickets"}
                  </p>
                </div>
                <Link
                  href={summary.nextPass.passHref}
                  className="flex h-[30px] w-full items-center justify-center gap-1.5 rounded-full bg-[#FFF2F2] px-4 text-xs font-semibold text-brand-accent transition hover:bg-rose-100 sm:w-auto"
                >
                  <QrCode className="size-3.5" aria-hidden="true" />
                  View Barcode
                </Link>
              </div>
            )}
          </section>

          {isShown("alerts") && (
          <section id="alerts" aria-labelledby="alerts-title" className={sectionCard}>
            <h2 id="alerts-title" className={heading}>
              <Bell className="size-5 text-brand-accent" aria-hidden="true" />
              Notifications &amp; Alerts
            </h2>
            <p className={sub}>Customize email, SMS, and WhatsApp alerts for gate times, reminders, and price drops.</p>
            <ul className="mt-4 divide-y divide-slate-100">
              {ALERT_PREFS.map((a) => {
                const Icon = ALERT_ICONS[a.id];
                return (
                  <li key={a.id} className="flex items-center gap-3 py-[18px]">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#FFF2F2] text-brand-accent">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p id={`alert-${a.id}`} className="flex flex-wrap items-center gap-2 text-base font-medium leading-5 text-slate-900">
                        {a.title}
                        {a.tag && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] leading-3 font-semibold text-emerald-700">{a.tag}</span>}
                      </p>
                      <p className="mt-[5px] text-xs leading-4 text-slate-600">{a.description}</p>
                    </div>
                    <Toggle
                      checked={alerts[a.id]}
                      labelledBy={`alert-${a.id}`}
                      onChange={(v) => {
                        setAlerts((prev) => ({ ...prev, [a.id]: v }));
                        flash(`${a.title} ${v ? "turned on" : "turned off"}.`);
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
          )}

          <section id="security" aria-labelledby="security-title" className={sectionCard}>
            <h2 id="security-title" className={heading}>
              <RotateCcwKey className="size-5 text-brand-accent" aria-hidden="true" />
              Security &amp; Login
            </h2>
            <p className={sub}>Manage your authentication credentials and monitor active sessions across web browsers and mobile apps.</p>
            <div className="mt-[18px] flex flex-wrap items-center gap-3 rounded-xl bg-[#FFF2F2] px-4 py-4 sm:h-[73px] sm:flex-nowrap sm:py-0">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-brand-accent">
                <RectangleEllipsis className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold leading-5 text-slate-900">Password</p>
                <p className="mt-0.5 text-xs leading-4 text-slate-600">{user.password_changed_at ? `Last updated ${fullDate(user.password_changed_at)}` : "Never changed"} (••••••••••••)</p>
              </div>
              <button
                type="button"
                onClick={() => setDialog("password")}
                className="h-[30px] w-full rounded-full bg-white px-4 text-xs font-semibold text-brand-accent shadow-2xs transition hover:bg-rose-50 cursor-pointer sm:w-auto"
              >
                Change Password
              </button>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3">
              <h3 className="text-[11px] font-medium uppercase leading-[14px] tracking-[0.08em] text-slate-600">Active Device Sessions</h3>
              {sessions.some((s) => !s.current) && (
                <button
                  type="button"
                  disabled={revokeOthers.isPending}
                  onClick={() =>
                    revokeOthers.mutate(undefined, {
                      onSuccess: ({ revoked }) =>
                        flash(revoked ? `Signed out of ${revoked} other ${revoked === 1 ? "device" : "devices"}.` : "No other devices were signed in."),
                      onError: (e) => flash(e instanceof ApiError ? e.message : "Couldn't sign out other devices. Try again."),
                    })
                  }
                  className="text-xs font-semibold text-brand-accent hover:text-brand-deep cursor-pointer disabled:cursor-default disabled:opacity-60"
                >
                  {revokeOthers.isPending ? "Signing out…" : "Log Out All Other Sessions"}
                </button>
              )}
            </div>
            {sessionsQuery.isPending && <p className="mt-3.5 rounded-xl bg-[#FFF2F2] px-4 py-4 text-xs text-slate-600">Loading signed-in devices…</p>}
            {sessionsQuery.isError && (
              <p role="alert" className="mt-3.5 rounded-xl bg-[#FFF2F2] px-4 py-4 text-xs text-slate-600">
                Couldn&apos;t load your devices.{" "}
                <button type="button" onClick={() => sessionsQuery.refetch()} className="font-semibold text-brand-accent hover:text-brand-deep cursor-pointer">
                  Try again
                </button>
              </p>
            )}
            {sessionsQuery.isSuccess && sessions.length === 0 && (
              <p className="mt-3.5 rounded-xl bg-[#FFF2F2] px-4 py-4 text-xs text-slate-600">
                No devices listed yet. Sign-ins from before device tracking started appear here after you next log in.
              </p>
            )}
            <ul className="mt-3.5 space-y-3">
              {sessions.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-[#FFF2F2] px-4 py-4 sm:h-[74px] sm:flex-nowrap sm:py-0">
                  <span
                    className={`grid size-10 shrink-0 place-items-center rounded-lg ${
                      s.current ? "bg-emerald-100 text-emerald-700" : "bg-white text-slate-700"
                    }`}
                  >
                    {s.device === "desktop" ? <Laptop className="size-5" aria-hidden="true" /> : <Smartphone className="size-5" aria-hidden="true" />}
                  </span>
                  {/* On phones the status/revoke control drops under the text, aligned with it */}
                  <div className="min-w-0 basis-[calc(100%-52px)] sm:flex-1 sm:basis-auto">
                    <p className="flex flex-wrap items-center gap-2 text-base font-semibold leading-5 text-slate-900">
                      {s.name}
                      {s.current && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] leading-3 font-semibold text-emerald-700">This Device</span>}
                    </p>
                    <p className="mt-0.5 text-xs leading-4 text-slate-600">
                      {s.location} • {s.activity}
                    </p>
                  </div>
                  {s.current ? (
                    <span className="ml-[52px] flex shrink-0 items-center gap-1.5 text-[10px] font-semibold text-emerald-700 sm:ml-0">
                      <span className="size-2 rounded-full bg-emerald-600" aria-hidden="true" />
                      Active Now
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={revokeOne.isPending && revokeOne.variables === s.id}
                      onClick={() =>
                        revokeOne.mutate(s.id, {
                          onSuccess: () => flash(`${s.name} has been signed out.`),
                          onError: (e) => flash(e instanceof ApiError ? e.message : `Couldn't sign out ${s.name}. Try again.`),
                        })
                      }
                      className="ml-[52px] h-[26px] shrink-0 rounded-full bg-white px-3 text-[10px] text-slate-700 sm:ml-0 shadow-2xs transition hover:text-brand-accent cursor-pointer disabled:cursor-default disabled:opacity-60"
                    >
                      {revokeOne.isPending && revokeOne.variables === s.id ? "Signing out…" : "Revoke Session"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {isShown("delete") && (
          <section
            id="delete"
            aria-labelledby="delete-title"
            className="scroll-mt-24 flex flex-col gap-4 rounded-2xl border border-rose-100 bg-[#FFF2F2] px-4 py-6 sm:flex-row sm:items-center sm:px-6 sm:py-9"
          >
            <div className="flex flex-1 gap-3 sm:gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-red-700">
                <TriangleAlert className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id="delete-title" className="text-lg font-semibold leading-6 text-red-700">
                  Delete Account
                </h2>
                <p className="mt-0.5 max-w-[440px] text-xs leading-[14.5px] text-slate-600">
                  Permanently delete your TixOZA account, saved passes, and booking history. Once deleted, this action cannot be undone and any
                  active tickets will be invalidated without a refund.
                </p>
                <p className="mt-[7px] text-xs font-semibold leading-4 text-slate-600">
                  Requires 2-step OTP confirmation sent to your registered mobile number ({phone}).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDialog("delete")}
              className="h-[34px] shrink-0 rounded-full bg-red-700 px-[15px] text-xs font-semibold text-white transition hover:bg-red-800 active:scale-[0.98] cursor-pointer"
            >
              Delete Account
            </button>
          </section>
          )}
        </div>
      </div>

      {note && (
        <p
          role="status"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs text-white shadow-lg xl:bottom-8"
        >
          {note}
        </p>
      )}

      <EditProfileDialog
        open={dialog === "edit"}
        profile={profile}
        onClose={() => setDialog(null)}
        onSave={async (p) => {
          const updated = await updateMe({ name: p.name, email: p.email, city: p.city });
          queryClient.setQueryData(ME_QUERY_KEY, updated);
          setDialog(null);
          flash("Profile details updated.");
        }}
      />
      <ChangePasswordDialog
        open={dialog === "password"}
        onClose={() => setDialog(null)}
        onSubmit={async (current, next) => {
          await changePassword(current, next);
          queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
        }}
      />
      <DeleteAccountDialog open={dialog === "delete"} phone={phone} onClose={() => setDialog(null)} />
      <GateProtocolDialog open={dialog === "protocol"} onClose={() => setDialog(null)} />
    </div>
  );
}

function VerifiedPill() {
  return <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] leading-3 font-semibold text-emerald-700">Verified</span>;
}

function IdentityCard({ label, value, corner, meta }: { label: string; value: string; corner: React.ReactNode; meta: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl bg-[#FFF2F2] px-4 pt-[17px] pb-4 sm:h-[93px]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium uppercase leading-[14px] tracking-[0.08em] text-slate-600">{label}</p>
        {corner}
      </div>
      <p className="mt-0.5 truncate text-base font-semibold leading-6 text-slate-900" title={value}>
        {value}
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-xs leading-4 text-slate-600">{meta}</p>
    </div>
  );
}

function RecordCard({
  icon: Icon,
  pill,
  title,
  text,
  href,
  cta,
}: {
  icon: React.ElementType;
  pill: React.ReactNode;
  title: string;
  text: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="flex flex-col rounded-xl bg-[#FFF2F2] px-4 pt-[17px] pb-[18px]">
      <div className="flex items-start justify-between gap-2">
        <span className="grid size-10 place-items-center rounded-lg bg-white text-brand-accent">
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
        <span className="mt-[9px]">{pill}</span>
      </div>
      <p className="mt-[13px] text-base font-semibold leading-5 text-slate-900">{title}</p>
      <p className="mt-[7px] max-w-[215px] flex-1 text-xs leading-[18px] text-slate-600">{text}</p>
      <Link href={href} className="mt-[21px] flex w-fit items-center gap-1 text-xs font-semibold leading-4 text-brand-accent hover:text-brand-deep">
        {cta}
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

function Toggle({ checked, onChange, labelledBy }: { checked: boolean; onChange: (v: boolean) => void; labelledBy: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${checked ? "bg-brand-accent" : "bg-slate-300"}`}
    >
      <span
        className={`absolute top-[3px] size-[18px] rounded-full bg-white shadow-sm transition-transform ${checked ? "translate-x-[23px]" : "translate-x-[3px]"} left-0`}
      />
    </button>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CheckCheck,
  ChevronRight,
  Clock,
  IndianRupee,
  LockKeyhole,
  ReceiptText,
  ShieldHalf,
  Ticket,
} from "lucide-react";
import type { AppNotification, NotificationKind } from "@/data/notifications";
import { formatTime } from "@/data/eventDetails";
import { TabFade, TabIndicator, useSlidingIndicator } from "@/components/ui/SlidingTabs";

type Filter = "all" | "unread";

const READ_KEY = "tixoza:notifications-read";

const ICONS: Record<NotificationKind, React.ComponentType<{ className?: string }>> = {
  booking: Ticket,
  advisory: ShieldHalf,
  refund: IndianRupee,
  reminder: BellRing,
  invoice: ReceiptText,
  schedule: Clock,
  security: LockKeyhole,
};

/** IST calendar day, for the Today / Earlier split */
const istDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** "12 Oct 2026" in IST with en-US month names */
const shortDate = (iso: string) => {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" }).formatToParts(
    new Date(iso),
  );
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")} ${get("month")} ${get("year")}`;
};

/** "24 mins ago", "2 hours ago" */
function ago(iso: string) {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (mins < 60) return `${mins} ${mins === 1 ? "min" : "mins"} ago`;
  const hours = Math.round(mins / 60);
  return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
}

function iconStyle(n: AppNotification) {
  if (n.kind === "booking" && n.unread) return "bg-brand-accent dark:bg-[#c73f50] text-white";
  if (n.kind === "advisory") return "bg-hex-ffd9dc text-hex-3b0613";
  if (n.kind === "refund") return "bg-blush text-foreground";
  return "bg-blush text-body";
}

const Dot = () => (
  <span className="text-body" aria-hidden="true">
    •
  </span>
);

function NotificationRow({ n, today, onRead }: { n: AppNotification; today: boolean; onRead: (id: string) => void }) {
  const Icon = ICONS[n.kind];
  const link = n.link;
  const linkCls = "flex items-center gap-0.5 font-medium text-brand-accent transition hover:text-brand-deep";

  return (
    <li className="border-b-2 border-hex-fff8f8 pb-1.5" onClick={() => onRead(n.id)}>
      <div className={`flex gap-3 px-4 pt-[21px] pb-[25px] sm:gap-4 sm:px-6 ${n.unread ? "bg-hex-fff7f8" : "bg-surface"}`}>
        <span className={`relative mt-[5px] grid size-10 shrink-0 place-items-center rounded-full ${iconStyle(n)}`}>
          <Icon className="size-[18px]" aria-hidden="true" />
          {n.unread && <span className="absolute -top-0.5 right-[-2px] size-2.5 rounded-full bg-hex-ae0000" aria-label="Unread" />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-medium leading-6 text-foreground">
            {n.title}
            {n.badge && (
              <span className="flex h-[19px] items-center rounded-full bg-hex-ffa6b1 px-2 text-[10px] font-medium leading-3 text-hex-7a3842">
                {n.badge}
              </span>
            )}
          </h3>
          <p className={`mt-[5px] text-sm leading-5 ${n.unread ? "text-foreground" : "text-body"}`}>{n.body}</p>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[10px] leading-3 text-body">
            <span className={today ? "font-semibold text-foreground" : ""}>{today ? "Today" : shortDate(n.createdAt)}</span>
            <Dot />
            <span>{today ? ago(n.createdAt) : formatTime(n.createdAt)}</span>
            <Dot />
            <span className={n.contextStrong ? "font-medium text-foreground" : ""}>{n.context}</span>
            {link && (
              <>
                <Dot />
                <Link href={link.href} className={linkCls}>
                  {link.label}
                  <ArrowRight className="size-3" aria-hidden="true" />
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </li>
  );
}

function Group({ label, items, today, onRead }: { label: string; items: AppNotification[]; today: boolean; onRead: (id: string) => void }) {
  if (!items.length) return null;
  return (
    <section aria-label={label}>
      <div className="flex h-10 items-center justify-between bg-blush px-4 sm:px-6">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase leading-4 tracking-[0.06em] text-body">
          {label}
          {today && <span className="size-1.5 rounded-full bg-hex-ae0000" aria-hidden="true" />}
        </h2>
        <span className="text-[10px] leading-3 text-body">
          {items.length} {items.length === 1 ? "Update" : "Updates"}
        </span>
      </div>
      <ul>
        {items.map((n) => (
          <NotificationRow key={n.id} n={n} today={today} onRead={onRead} />
        ))}
      </ul>
    </section>
  );
}

export function NotificationsView({ notifications }: { notifications: AppNotification[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  // Read state is kept per browser until the notifications API exists.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(READ_KEY) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
      if (Array.isArray(saved)) setReadIds(new Set(saved));
    } catch {}
  }, []);

  const persist = (next: Set<string>) => {
    setReadIds(next);
    try {
      localStorage.setItem(READ_KEY, JSON.stringify([...next]));
    } catch {}
  };

  const items = notifications.map((n) => ({ ...n, unread: n.unread && !readIds.has(n.id) }));
  const unreadCount = items.filter((n) => n.unread).length;
  const shown = filter === "unread" ? items.filter((n) => n.unread) : items;
  const todayKey = istDay(new Date());
  const todayItems = shown.filter((n) => istDay(new Date(n.createdAt)) === todayKey);
  const earlierItems = shown.filter((n) => istDay(new Date(n.createdAt)) !== todayKey);

  const markRead = (id: string) => {
    if (!readIds.has(id) && items.some((n) => n.id === id && n.unread)) persist(new Set([...readIds, id]));
  };
  const markAllRead = () => persist(new Set([...readIds, ...items.filter((n) => n.unread).map((n) => n.id)]));

  const tabList = useRef<HTMLDivElement>(null);
  const slider = useSlidingIndicator(tabList, filter);
  const tab = (id: Filter, label: string, count: number) => {
    const active = filter === id;
    return (
      <button
        type="button"
        role="tab"
        aria-selected={active}
        onClick={() => setFilter(id)}
        className={`relative z-10 flex h-[34px] cursor-pointer items-center gap-2 rounded-full px-3 text-base leading-5 transition-colors duration-200 ${
          active
            ? `font-semibold text-hex-ae0000 ${slider.ready ? "" : "bg-surface shadow-[0_1px_3px_rgba(199,63,80,0.08)]"}`
            : "font-medium text-body hover:text-brand-accent"
        }`}
      >
        {label}
        <span
          className={`grid h-[17px] min-w-[17px] place-items-center rounded-full px-1 text-[10px] font-medium leading-3 ${
            id === "unread" ? "bg-brand-accent dark:bg-[#c73f50] text-white" : "bg-hex-ffd9dd text-hex-7f7a7a"
          }`}
        >
          {count}
        </span>
      </button>
    );
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-5 sm:pt-[23px] pb-12 xl:pb-[50px]">
      <nav aria-label="Breadcrumb" className="[&_a]:relative [&_a]:before:absolute [&_a]:before:-inset-x-1 [&_a]:before:-inset-y-3.5 [&_a]:before:content-[''] flex items-center gap-2 text-xs leading-4 text-body">
        <Link href="/" className="hover:text-brand-accent">
          Home
        </Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <Link href="/account" className="hover:text-brand-accent">
          Account
        </Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <span className="font-medium text-brand-accent" aria-current="page">
          Notifications
        </span>
      </nav>

      {/* Heading + filter */}
      <div className="mt-8 flex flex-col gap-5 sm:mt-[41px] lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-[30px] font-bold leading-10 tracking-[-0.02em] text-foreground sm:text-4xl">Notifications</h1>
          <p className="mt-1.5 max-w-[610px] text-sm leading-[23px] text-body">
            Updates about your ticket bookings, events, and payments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3.5 lg:mb-px">
          <div ref={tabList} role="tablist" aria-label="Filter notifications" className="relative flex h-[42px] items-center rounded-full bg-blush p-1">
            <TabIndicator state={slider} className="rounded-full bg-surface shadow-[0_1px_3px_rgba(199,63,80,0.08)]" />
            {tab("all", "All", items.length)}
            {tab("unread", "Unread", unreadCount)}
          </div>
          <button
            type="button"
            onClick={markAllRead}
            disabled={!unreadCount}
            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3.5 text-xs font-medium leading-4 text-brand-accent shadow-[0_2px_8px_rgba(15,23,42,0.06)] transition hover:text-brand-deep disabled:cursor-default disabled:opacity-60"
          >
            <CheckCheck className="size-4" aria-hidden="true" />
            Mark all as read
          </button>
        </div>
      </div>

      {/* Feed */}
      <div className="mt-8 overflow-hidden rounded-sm border-t border-hex-fff8f8 bg-surface shadow-[0_1px_4px_rgba(15,23,42,0.05)] lg:mt-12">
        <TabFade tabKey={filter}>
        <Group label="Today" items={todayItems} today onRead={markRead} />
        <Group label="Earlier" items={earlierItems} today={false} onRead={markRead} />
        {!shown.length && (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-blush text-brand-accent">
              <CheckCheck className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-base font-semibold text-foreground">{items.length ? "You're all caught up" : "No notifications yet"}</p>
            <p className="mt-1 max-w-sm text-sm text-body">
              {items.length ? "No unread notifications right now." : "Your bookings and payments are always up to date in My Tickets and Orders / Payments."}
            </p>
          </div>
        )}
        </TabFade>
      </div>

    </div>
  );
}

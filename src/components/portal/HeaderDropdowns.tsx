"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, Bell, Building2, TriangleAlert, Undo2, User } from "lucide-react";
import { NEW_NOTIFICATION_COUNT, type PortalNotification } from "@/data/organizerNotifications";
import { portalActions, usePortalStore } from "@/lib/portalStore";

const TONE: Record<PortalNotification["tone"], { icon: React.ElementType; cls: string }> = {
  warning: { icon: TriangleAlert, cls: "bg-amber-50 text-amber-600" },
  info: { icon: Building2, cls: "bg-blue-50 text-blue-600" },
  success: { icon: Banknote, cls: "bg-emerald-50 text-emerald-700" },
  danger: { icon: Undo2, cls: "bg-rose-50 text-rose-600" },
  user: { icon: User, cls: "bg-zinc-100 text-zinc-600" },
};

/** Closes the open header dropdown on Esc. */
export function useEscape(active: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onEscape();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onEscape]);
}

export function NotificationsMenu() {
  const router = useRouter();
  const notifications = usePortalStore((s) => s.notifications);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  useEscape(open, close);
  const unread = notifications.some((n) => n.unread);

  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Notifications" className="relative grid size-9 place-items-center rounded-full text-zinc-600 hover:bg-zinc-50 cursor-pointer">
        <Bell className="size-[18px]" />
        {unread && <span className="absolute right-2 top-1.5 size-2 rounded-full bg-brand-accent ring-2 ring-white" />}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={close} aria-hidden />
          <div role="menu" aria-label="Notifications" className="fixed left-2 right-2 top-[60px] z-50 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg sm:absolute sm:left-auto sm:right-0 sm:top-11 sm:w-[400px]">
            <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-3.5">
              <span className="flex items-center gap-2 text-base font-semibold text-zinc-900">
                Notifications
                {unread && <span className="rounded-full bg-[#FFF1F2] px-2 text-[11px] font-medium leading-5 text-brand-accent">● {NEW_NOTIFICATION_COUNT} new</span>}
              </span>
              <button type="button" onClick={portalActions.markNotificationsRead} className="text-xs font-medium text-brand-accent hover:underline cursor-pointer">
                Mark all read
              </button>
            </div>
            <ul>
              {notifications.map((n) => {
                const tone = TONE[n.tone];
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        close();
                        router.push(n.href);
                      }}
                      className={`flex w-full items-start gap-3 border-b border-zinc-50 px-5 py-3 text-left cursor-pointer hover:bg-[#FFF1F2] ${n.unread ? "bg-[#FFF8F8]" : ""}`}
                    >
                      <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tone.cls}`}>
                        <tone.icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-semibold text-zinc-900">{n.title}</span>
                        <span className="block text-xs text-[#6C6C6C]">{n.subtitle}</span>
                        <span className="block text-[11px] text-zinc-400">{n.time}</span>
                      </span>
                      {n.unread && <span className="mt-1 size-2 shrink-0 rounded-full bg-brand-accent" aria-label="Unread" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            <button type="button" onClick={close} className="h-11 w-full text-[13px] font-medium text-brand-accent hover:bg-[#FFF1F2] cursor-pointer">
              View all notifications →
            </button>
          </div>
        </>
      )}
    </div>
  );
}

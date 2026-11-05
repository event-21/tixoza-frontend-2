"use client";

import React, { useEffect, useState } from "react";
import { Bell } from "lucide-react";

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
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  useEscape(open, close);

  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Notifications" className="relative grid size-9 place-items-center rounded-full text-zinc-600 hover:bg-zinc-50 cursor-pointer">
        <Bell className="size-[18px]" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={close} aria-hidden />
          <div role="menu" aria-label="Notifications" className="fixed left-2 right-2 top-[60px] z-50 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg sm:absolute sm:left-auto sm:right-0 sm:top-11 sm:w-[400px]">
            <div className="border-b border-zinc-100 px-5 py-3.5 text-base font-semibold text-zinc-900">Notifications</div>
            <p className="px-5 py-10 text-center text-[13px] text-[#6C6C6C]">No notifications</p>
          </div>
        </>
      )}
    </div>
  );
}

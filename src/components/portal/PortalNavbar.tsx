"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, CircleHelp, CircleUserRound, Globe, History, LogOut, Settings, ShieldCheck } from "lucide-react";
import { NotificationsMenu, useEscape } from "@/components/portal/HeaderDropdowns";
import { logout } from "@/lib/api/auth";
import { ORGANIZER_BOOKINGS, ORGANIZER_CATEGORIES, ORGANIZER_DASHBOARD, ORGANIZER_DIRECTORY, ORGANIZER_EVENTS, ORGANIZER_FINANCE, ORGANIZER_PLATFORM_RULES, ORGANIZER_PROFILE, ORGANIZER_USERS } from "@/lib/organizer";
import { useCurrentUser, usePortalRole } from "@/lib/session";

const NAV: { label: string; href: string; menu?: boolean; adminOnly?: boolean }[] = [
  { label: "Dashboard", href: ORGANIZER_DASHBOARD },
  { label: "Users", href: ORGANIZER_USERS, adminOnly: true },
  { label: "Organizers", href: ORGANIZER_DIRECTORY, adminOnly: true },
  { label: "Events", href: ORGANIZER_EVENTS },
  { label: "Bookings", href: ORGANIZER_BOOKINGS },
  { label: "Finance", href: ORGANIZER_FINANCE, menu: true },
  { label: "More", href: ORGANIZER_CATEGORIES, menu: true, adminOnly: true },
];

const MENU_LINK = "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm text-zinc-700 hover:bg-rose-50 hover:text-brand-accent";

/** First and last word: "System Super Admin" → "SA". */
const initials = (name: string) => {
  const words = name.split(/\s+/).filter(Boolean);
  return [words[0], words.length > 1 ? words.at(-1) : undefined]
    .filter((w): w is string => !!w)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";
};

export function PortalNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useCurrentUser().data;
  const admin = usePortalRole() === "admin";
  const nav = NAV.filter((item) => admin || !item.adminOnly);
  const [menuOpen, setMenuOpen] = useState(false);
  useEscape(menuOpen, () => setMenuOpen(false));

  const comingSoon = (label: string) => toast(`${label} is coming soon`, { description: "This page isn't part of the portal yet." });

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white print:hidden">
      <div className="flex h-16 items-center gap-4 px-4 sm:px-6">
        <Link href={ORGANIZER_DASHBOARD} className="flex shrink-0 items-center gap-[14px]" aria-label="TixOza organizer dashboard">
          <img src="/logo.svg" alt="TixOza" className="h-auto w-16" />
          <span className="hidden border-l border-zinc-200 pl-[11px] text-[11px] font-medium uppercase tracking-[0.06em] text-[#6C6C6C] sm:inline">
            {admin ? "Admin" : "Organizer"}
          </span>
        </Link>

        <nav aria-label="Organizer portal" className="ml-[28px] hidden items-center gap-1 lg:flex">
          {nav.map((item) => {
            const active = (pathname === item.href || pathname.startsWith(`${item.href}/`));
            const cls = `flex h-[34px] items-center rounded-lg px-3.5 text-sm font-medium transition-colors cursor-pointer ${
              item.menu ? "mr-3" : ""
            } ${active ? "bg-[#FFF1F2] text-brand-accent" : "text-[#6C6C6C] hover:bg-zinc-50 hover:text-zinc-900"}`;
            return (
              <Link key={item.label} href={item.href} className={cls} aria-current={active ? "page" : undefined}>
                {item.label}
              </Link>
            );
          })}
        </nav>

        {user && (
        <div className="ml-auto flex items-center gap-3 sm:gap-[13px]">
          <NotificationsMenu />
          <span className="hidden h-6 border-l border-zinc-200 sm:block" aria-hidden />

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="flex items-center gap-3 rounded-full py-1 pl-1 pr-1 text-left hover:bg-zinc-50 sm:ml-1 sm:pr-0 sm:-mr-1 cursor-pointer"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-accent text-xs font-semibold text-white">
                {initials(user.name)}
              </span>
              <span className="hidden min-w-0 sm:block lg:hidden xl:block">
                <span className="block max-w-[160px] truncate text-[13px] font-medium leading-4 text-black">{user.name}</span>
                <span className="block max-w-[160px] truncate text-[11px] leading-4 text-[#6C6C6C]">{user.email}</span>
              </span>
              <ChevronDown className={`hidden size-3 text-zinc-500 transition-transform sm:block lg:hidden xl:block ${menuOpen ? "rotate-180" : ""}`} />
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} aria-hidden />
                <div role="menu" className="absolute right-0 top-12 z-50 w-56 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg">
                  <Link role="menuitem" href={ORGANIZER_PROFILE} onClick={() => setMenuOpen(false)} className={MENU_LINK}>
                    <CircleUserRound className="size-4" /> My Profile
                  </Link>
                  {admin && (
                    <>
                      <Link role="menuitem" href={ORGANIZER_PLATFORM_RULES} onClick={() => setMenuOpen(false)} className={MENU_LINK}>
                        <Settings className="size-4" /> Platform Settings
                      </Link>
                      {[
                        { label: "Roles & Permissions", icon: ShieldCheck },
                        { label: "Audit Log", icon: History },
                      ].map((item) => (
                        <button
                          key={item.label}
                          role="menuitem"
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            comingSoon(item.label);
                          }}
                          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-zinc-700 hover:bg-rose-50 hover:text-brand-accent cursor-pointer"
                        >
                          <item.icon className="size-4" /> {item.label}
                        </button>
                      ))}
                    </>
                  )}
                  <Link role="menuitem" href="/help" onClick={() => setMenuOpen(false)} className={MENU_LINK}>
                    <CircleHelp className="size-4" /> Help &amp; Support
                  </Link>
                  <Link role="menuitem" href="/" onClick={() => setMenuOpen(false)} className={MENU_LINK}>
                    <Globe className="size-4" /> Back to website
                  </Link>
                  <div className="my-1 border-t border-zinc-100" />
                  <button
                    role="menuitem"
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await logout();
                      queryClient.clear();
                      router.push("/");
                    }}
                    className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="size-4" /> Log out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
        )}
      </div>

      {/* Below lg the section links scroll sideways under the bar, like an app tab strip. */}
      <nav aria-label="Organizer portal sections" className="flex gap-1 overflow-x-auto border-t border-zinc-100 px-3 py-2 [scrollbar-width:none] lg:hidden">
        {nav.map((item) => {
          const active = (pathname === item.href || pathname.startsWith(`${item.href}/`));
          const cls = `shrink-0 rounded-full px-3.5 py-1.5 text-[13px] ${active ? "bg-[#FFF1F2] font-medium text-brand-accent" : "text-zinc-600"}`;
          return (
            <Link key={item.label} href={item.href} className={cls}>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, CircleHelp, CircleUserRound, Globe, History, LogOut, Settings, ShieldCheck } from "lucide-react";
import { NotificationsMenu, useEscape } from "@/components/portal/HeaderDropdowns";
import { logout } from "@/lib/api/auth";
import { ADMIN_BOOKINGS, ADMIN_CATEGORIES, ADMIN_DASHBOARD, ADMIN_ORGANIZERS, ADMIN_EVENTS, ADMIN_FINANCE, ADMIN_PLATFORM_RULES, ADMIN_PROFILE, ADMIN_USERS } from "@/lib/organizer";
import { Bone } from "@/components/ui/skeletons";
import { useCurrentUser } from "@/lib/session";

const NAV: { label: string; href: string; menu?: boolean }[] = [
  { label: "Dashboard", href: ADMIN_DASHBOARD },
  { label: "Users", href: ADMIN_USERS },
  { label: "Organizers", href: ADMIN_ORGANIZERS },
  { label: "Events", href: ADMIN_EVENTS },
  { label: "Bookings", href: ADMIN_BOOKINGS },
  { label: "Finance", href: ADMIN_FINANCE, menu: true },
  { label: "More", href: ADMIN_CATEGORIES, menu: true },
];

/** The dashboard lives at /admin itself, so it only lights up on an exact match. */
const isActive = (pathname: string, href: string) => pathname === href || (href !== ADMIN_DASHBOARD && pathname.startsWith(`${href}/`));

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
  const [menuOpen, setMenuOpen] = useState(false);
  useEscape(menuOpen, () => setMenuOpen(false));

  const comingSoon = (label: string) => toast(`${label} is coming soon`, { description: "This page isn't part of the portal yet." });

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-surface print:hidden">
      <div className="flex h-16 items-center gap-4 px-4 sm:px-6">
        <Link href={ADMIN_DASHBOARD} className="flex shrink-0 items-center gap-[14px]" aria-label="TixOza admin dashboard">
          <img src="/logo.svg" alt="TixOza" className="h-auto w-16 dark:hidden" />
          <img src="/logo-dark.svg" alt="TixOza" className="h-auto w-16 hidden dark:inline" />
          <span className="hidden border-l border-zinc-200 pl-[11px] text-[11px] font-medium uppercase tracking-[0.06em] text-body sm:inline">
            Admin
          </span>
        </Link>

        <nav aria-label="Admin portal" className="ml-[28px] hidden items-center gap-1 lg:flex">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const cls = `flex h-[34px] items-center rounded-lg px-3.5 text-sm font-medium transition-colors cursor-pointer ${
              item.menu ? "mr-3" : ""
            } ${active ? "bg-blush text-brand-accent" : "text-body hover:bg-zinc-50 hover:text-zinc-900"}`;
            return (
              <Link key={item.label} href={item.href} className={cls} aria-current={active ? "page" : undefined}>
                {item.label}
              </Link>
            );
          })}
        </nav>

        {!user && (
          <div className="ml-auto flex items-center gap-3" aria-hidden="true">
            <Bone className="size-8 rounded-full" />
            <Bone className="hidden h-8 w-36 xl:block" />
          </div>
        )}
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
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-accent dark:bg-[#c73f50] text-xs font-semibold text-white">
                {initials(user.name)}
              </span>
              <span className="hidden min-w-0 sm:block lg:hidden xl:block">
                <span className="block max-w-[160px] truncate text-[13px] font-medium leading-4 text-foreground">{user.name}</span>
                <span className="block max-w-[160px] truncate text-[11px] leading-4 text-body">{user.email}</span>
              </span>
              <ChevronDown className={`hidden size-3 text-zinc-500 transition-transform sm:block lg:hidden xl:block ${menuOpen ? "rotate-180" : ""}`} />
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} aria-hidden />
                <div role="menu" className="absolute right-0 top-12 z-50 w-56 rounded-xl border border-zinc-200 bg-surface p-1.5 shadow-lg">
                  <Link role="menuitem" href={ADMIN_PROFILE} onClick={() => setMenuOpen(false)} className={MENU_LINK}>
                    <CircleUserRound className="size-4" /> My Profile
                  </Link>
                  <Link role="menuitem" href={ADMIN_PLATFORM_RULES} onClick={() => setMenuOpen(false)} className={MENU_LINK}>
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
      <nav aria-label="Admin portal sections" className="flex gap-1 overflow-x-auto border-t border-zinc-100 px-3 py-2 [scrollbar-width:none] lg:hidden">
        {NAV.map((item) => {
          const active = isActive(pathname, item.href);
          const cls = `shrink-0 rounded-full px-3.5 py-1.5 text-[13px] ${active ? "bg-blush font-medium text-brand-accent" : "text-zinc-600"}`;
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

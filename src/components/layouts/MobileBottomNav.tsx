"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Ticket, Heart, QrCode, User, Sparkles, LayoutGrid } from "lucide-react";
import { LoginModal } from "@/components/ui/LoginModal";
import { isOrganizerOnly, ORGANIZER_DASHBOARD, ORGANIZER_PROFILE } from "@/lib/organizer";
import { useCurrentUser, useSignedIn } from "@/lib/session";
import { useStickyBottom } from "@/lib/useStickyBottom";
import { useTyping } from "@/lib/useTyping";

interface MobileBottomNavProps {
  initialLoggedIn?: boolean;
}

export function MobileBottomNav({ initialLoggedIn = false }: MobileBottomNavProps) {
  const pathname = usePathname();
  const isLoggedIn = useSignedIn() || initialLoggedIn;
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const stickyBar = useStickyBottom<HTMLElement>();
  const typing = useTyping();
  // Organizers swap "Saved" for their dashboard, and "Profile" opens the organizer Profile & Settings page.
  const organizer = isOrganizerOnly(useCurrentUser().data);
  const inOrganizerArea = /^\/organizer(\/|$)/.test(pathname);

  // Dynamic tabs based on auth status:
  const navItems = isLoggedIn
    ? [
        {
          label: "Explore",
          href: "/",
          icon: Compass,
          isActive: pathname === "/",
        },
        {
          label: "Events",
          href: "/events",
          icon: Ticket,
          isActive: pathname.startsWith("/events"),
        },
        organizer
          ? {
              label: "Dashboard",
              href: ORGANIZER_DASHBOARD,
              icon: LayoutGrid,
              isActive: inOrganizerArea && !pathname.startsWith(ORGANIZER_PROFILE),
            }
          : {
              label: "Saved",
              href: "/saved",
              icon: Heart,
              isActive: pathname.startsWith("/saved"),
            },
        {
          label: "My Tickets",
          href: "/tickets",
          icon: QrCode,
          isActive: pathname.startsWith("/tickets"),
        },
        {
          label: "Profile",
          href: organizer ? ORGANIZER_PROFILE : "/account",
          icon: User,
          isActive: pathname.startsWith("/account") || pathname.startsWith(ORGANIZER_PROFILE),
        },
      ]
    : [
        {
          label: "Explore",
          href: "/",
          icon: Compass,
          isActive: pathname === "/",
        },
        {
          label: "Events",
          href: "/events",
          icon: Ticket,
          isActive: pathname.startsWith("/events"),
        },
        {
          label: "Organizers",
          href: "/organizer",
          icon: Sparkles,
          isActive: inOrganizerArea,
        },
        {
          label: "Login",
          href: "#login",
          icon: User,
          isActive: false,
          onClick: () => setIsLoginModalOpen(true),
        },
      ];

  // Event detail, checkout and the create/edit event wizard show their own bottom action bar instead of the tab bar.
  const hideTabBar =
    /^\/events\/[^/]+\/?$/.test(pathname) ||
    /^\/organizer\/events\/(new|[^/]+\/edit)\/?$/.test(pathname) ||
    (pathname.startsWith("/checkout") && !pathname.startsWith("/checkout/confirmation"));

  return (
    <>
      <nav
        ref={stickyBar}
        // Hidden while typing too: the keyboard needs the room, and on iPhone a fixed bar can't sit cleanly above it.
        hidden={hideTabBar || typing}
        aria-label="Mobile Navigation"
        className="lg:hidden print:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/92 backdrop-blur-2xl border-t border-slate-100 shadow-[0_-8px_30px_rgba(0,0,0,0.06)] pb-[max(10px,env(safe-area-inset-bottom))] pt-2 px-3 transition-all"
      >
        <div className="flex items-center justify-around max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.isActive;

            const content = (
              <div className="flex flex-col items-center justify-center w-full relative transition-all duration-200">
                {/* Active Indicator Pill */}
                <div
                  className={`w-12 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
                    active
                      ? "bg-rose-100/90 text-brand-accent scale-105"
                      : "text-slate-400 group-hover:text-slate-600"
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 transition-transform duration-200 ${
                      active ? "stroke-[2.4] scale-105" : "stroke-[1.8]"
                    }`}
                  />
                </div>

                {/* Label */}
                <span
                  className={`text-[11.5px] tracking-tight whitespace-nowrap mt-1 transition-colors duration-200 ${
                    active
                      ? "text-brand-accent font-black"
                      : "text-slate-500 font-medium group-hover:text-slate-800"
                  }`}
                >
                  {item.label}
                </span>
              </div>
            );

            if (item.onClick) {
              return (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  type="button"
                  aria-label={item.label}
                  className="flex-1 py-0.5 flex items-center justify-center cursor-pointer active:scale-90 transition-transform group focus:outline-none"
                >
                  {content}
                </button>
              );
            }

            return (
              <Link
                key={item.label}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className="flex-1 py-0.5 flex items-center justify-center active:scale-90 transition-transform group focus:outline-none"
              >
                {content}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Figma Login / Signup Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        initialMode="login"
        onClose={() => setIsLoginModalOpen(false)}
      />
    </>
  );
}

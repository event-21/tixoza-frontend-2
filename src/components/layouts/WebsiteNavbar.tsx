"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  MapPin,
  ChevronDown,
  Search,
  User,
  Ticket,
  Star,
  Settings,
  ArrowLeft,
  LayoutGrid,
} from "lucide-react";
import { LoginModal } from "@/components/ui/LoginModal";
import { ADMIN_DASHBOARD, isAdmin, isOrganizerOnly, ORGANIZER_DASHBOARD, ORGANIZER_PROFILE } from "@/lib/organizer";
import { CitySelectModal } from "@/components/ui/CitySelectModal";
import { HeaderSearch } from "@/components/layouts/HeaderSearch";
import { useQueryClient } from "@tanstack/react-query";
import { logout } from "@/lib/api/auth";
import { useCurrentUser, useSignedIn } from "@/lib/session";
import { onLoginRequest } from "@/lib/loginPrompt";
import { ALL_CITIES, useSelectedCity } from "@/lib/selectedCity";
import { Bone } from "@/components/ui/skeletons";

interface WebsiteNavbarProps {
  initialLoggedIn?: boolean;
}

export function WebsiteNavbar({ initialLoggedIn = false }: WebsiteNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const signedIn = useSignedIn();
  const isLoggedIn = signedIn || initialLoggedIn;
  const [selectedCity, setSelectedCity] = useSelectedCity();
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"login" | "signup">("login");

  // e.g. a signed-out user tapping a heart on an event card
  useEffect(
    () =>
      onLoginRequest(() => {
        setModalMode("login");
        setIsLoginModalOpen(true);
      }),
    [],
  );
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const queryClient = useQueryClient();
  const { data: me, isLoading: meLoading } = useCurrentUser();
  const user: MenuUser = {
    name: me?.name || me?.email.split("@")[0] || "My Account",
    // "HM" for Harshil Munjapara; empty until the profile loads, when the person icon shows instead.
    initials: me ? initialsOf(me.name || me.email.split("@")[0]) : "",
    role: "My Account",
    email: me?.email ?? "",
    organizerOnly: isOrganizerOnly(me),
    admin: isAdmin(me),
  };
  // "/organizers/…" (public organizer pages) isn't the organizer area.
  const inOrganizerArea = /^\/organizer(\/|$)/.test(pathname);

  const handleLogout = async () => {
    setIsUserMenuOpen(false);
    await logout();
    queryClient.clear();
    if (/^\/(account|saved|tickets)/.test(pathname) || (inOrganizerArea && pathname !== "/organizer")) router.push("/");
  };

  return (
    <>
    <header
      className={`sticky top-0 z-50 w-full transition-[background-color,box-shadow] duration-300 [font-family:'Roboto',Helvetica,sans-serif] print:hidden ${
        isScrolled ? "bg-brand-pink/95 backdrop-blur-md shadow-md" : "bg-surface"
      }`}
      aria-label="Primary navigation"
    >
      
      {/* ==================================================================== */}
      {/* MOBILE NATIVE APP HEADER (Logo + Location + Search Icon)             */}
      {/* ==================================================================== */}
      <div className="lg:hidden w-full bg-brand-pink px-4 py-2.5 border-b border-rose-200/60 shadow-xs">
        
        {/* Main Bar: Brand Logo on Left + Location & Search Icon on Right */}
        <div className="flex items-center justify-between w-full h-9">
          {/* Logo */}
          <Link href="/" className="relative flex items-center hover:opacity-90 transition-opacity before:absolute before:-inset-y-2 before:inset-x-0 before:content-['']">
            <Image
              src="/logo.svg"
              alt="TixOza"
              width={110}
              height={28}
              className="h-7 w-auto object-contain dark:hidden"
              // Only one of the two navbar logos is visible per breakpoint, so load eagerly without a preload hint.
              loading="eager"
            />
            <Image
              src="/logo-dark.svg"
              alt="TixOza"
              width={110}
              height={28}
              className="h-7 w-auto object-contain hidden dark:inline"
              // Only one of the two navbar logos is visible per breakpoint, so load eagerly without a preload hint.
              loading="eager"
            />
          </Link>

          {/* Tablets (md–lg) have room for the search field itself, so it sits inline instead of behind an icon. */}
          <HeaderSearch
            className="hidden md:flex flex-1 max-w-[420px] mx-6 h-9 bg-surface rounded-full border border-brand-accent/40 items-center px-3.5 shadow-2xs focus-within:border-brand-accent focus-within:ring-1 focus-within:ring-brand-accent/30 transition-all"
            inputClassName="text-sm text-neutral-900 placeholder-neutral-500"
          />

          {/* Location & Search Controls */}
          <div className="flex items-center gap-2">
            {/* Location Pill */}
            <button
              type="button"
              onClick={() => setIsCityModalOpen(true)}
              aria-label="Select City"
              className="relative before:absolute before:-inset-x-1 before:-inset-y-[7px] before:content-[''] flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface/95 border border-brand-accent/40 text-xs font-semibold text-slate-900 shadow-2xs active:scale-95 transition-all cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-brand-accent stroke-[2.2]" />
              <span className="max-w-[85px] truncate">{selectedCity ?? ALL_CITIES}</span>
              <ChevronDown className="w-3 h-3 text-brand-accent" />
            </button>

            {/* Search Icon Button */}
            <button
              type="button"
              onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
              aria-label="Toggle Search"
              className={`md:hidden relative before:absolute before:-inset-x-1 before:-inset-y-1.5 before:content-[''] w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 shadow-2xs ${
                isMobileSearchOpen
                  ? "bg-brand-accent text-white"
                  : "bg-surface/95 border border-brand-accent/40 text-slate-800 hover:bg-surface"
              }`}
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Account menu: the only way to log out below the desktop breakpoint */}
            {isLoggedIn && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  aria-label="User account menu"
                  aria-haspopup="menu"
                  aria-expanded={isUserMenuOpen}
                  className="relative before:absolute before:-inset-x-1 before:-inset-y-1.5 before:content-[''] size-8 rounded-full bg-[#490101] ring-2 ring-surface flex items-center justify-center text-white shadow-2xs active:scale-95 transition-transform cursor-pointer"
                >
                  {user.initials ? <span className="text-[11px] font-semibold leading-none">{user.initials}</span> : <User className="size-4" />}
                </button>
                {isUserMenuOpen && <UserMenu user={user} pathname={pathname} onClose={() => setIsUserMenuOpen(false)} onLogout={handleLogout} />}
              </div>
            )}
          </div>
        </div>

        {/* Expandable Full-Width Mobile Search Bar */}
        {isMobileSearchOpen && (
          <div className="md:hidden w-full mt-2.5 pt-2 border-t border-rose-200/60 animate-slideDown">
            <HeaderSearch
              autoFocus
              className="w-full h-9 bg-surface rounded-full border border-brand-accent flex items-center px-3.5 shadow-2xs focus-within:ring-1 focus-within:ring-brand-accent/30 transition-all"
              inputClassName="text-base text-neutral-900 placeholder-neutral-500"
            />
          </div>
        )}

      </div>

      {/* ==================================================================== */}
      {/* DESKTOP CENTER-ALIGNED HEADER (Flexbox + 100px Side Padding)        */}
      {/* ==================================================================== */}
      <div className="hidden lg:block w-full h-[60px] bg-brand-pink">
        <div className="w-full max-w-[1440px] mx-auto h-full px-4 sm:px-8 xl:px-[100px] flex items-center gap-3 xl:gap-[30px]">

          {/* Left Group: Logo + Location + Search Bar */}
          <div className="flex items-center gap-3 xl:gap-[30px] shrink-0">
            {/* 1. Logo */}
            <Link
              className="block h-[33px] w-[110px] xl:w-[130px] -translate-y-0.5 hover:opacity-90 transition-opacity shrink-0"
              href="/"
              aria-label="Go to homepage"
            >
              <Image
                className="h-[33px] w-[110px] xl:w-[130px] object-contain dark:hidden"
                alt="TixOza Logo"
                src="/logo.svg"
                width={130}
                height={33}
                loading="eager"
              />
              <Image
                className="h-[33px] w-[110px] xl:w-[130px] object-contain hidden dark:inline"
                alt="TixOza Logo"
                src="/logo-dark.svg"
                width={130}
                height={33}
                loading="eager"
              />
            </Link>

            {/* 2. Location Button */}
            <button
              className="flex h-9 gap-2.5 text-left items-center rounded-full cursor-pointer hover:opacity-80 transition-opacity shrink-0 focus-visible:outline-2 focus-visible:outline-brand-accent focus-visible:outline-offset-2"
              type="button"
              onClick={() => setIsCityModalOpen(true)}
              aria-label="Select location"
            >
              <span className="h-6 w-5 flex items-center justify-center shrink-0" aria-hidden="true">
                <MapPin className="size-6 shrink-0 text-brand-accent stroke-[1.8]" />
              </span>
              <span className="whitespace-nowrap [font-family:'Roboto',Helvetica] text-base font-normal leading-[normal] tracking-[0] text-foreground">
                {selectedCity ?? ALL_CITIES}
              </span>
              <span className="ml-0.5 flex size-5 items-center justify-center shrink-0" aria-hidden="true">
                <ChevronDown className="size-5 text-brand-accent" />
              </span>
            </button>

            {/* 3. Search Bar */}
            <HeaderSearch
              className="h-9 w-[160px] xl:w-[237px] rounded-full border border-brand-accent bg-surface flex items-center pl-3.5 pr-3 focus-within:ring-2 focus-within:ring-brand-accent/25 transition-shadow shrink-0"
              inputClassName="[font-family:'Roboto',Helvetica] text-xs font-normal text-neutral-800 placeholder-neutral-500"
            />
          </div>

          {/* Center Group: Navigation Links */}
          <nav className="flex items-center gap-4 xl:gap-[30px]">
            {/* Home Link */}
            <div className="relative flex flex-col items-center">
              <Link
                className="inline-flex items-center text-left py-1"
                href="/"
              >
                <span
                  className={`[font-family:'Roboto',Helvetica] text-base tracking-[0] leading-[normal] ${
                    pathname === "/"
                      ? "font-semibold text-transparent bg-clip-text bg-[linear-gradient(94.67deg,#421824_4.93%,var(--color-brand-accent)_94.03%)]"
                      : "font-normal text-foreground hover:text-brand-accent transition-colors"
                  }`}
                >
                  Home
                </span>
              </Link>
              {pathname === "/" && (
                <div
                  className="absolute bottom-[5px] left-0 right-0 h-[1.5px] rounded-full"
                  style={{
                    background: "linear-gradient(90deg, #421824 0%, #C73F50 100%)",
                  }}
                />
              )}
            </div>

            {/* Events Link */}
            <div className="relative flex flex-col items-center">
              <Link
                className="inline-flex items-center text-left py-1"
                href="/events"
              >
                <span
                  className={`[font-family:'Roboto',Helvetica] text-base tracking-[0] leading-[normal] ${
                    pathname.startsWith("/events")
                      ? "font-semibold text-transparent bg-clip-text bg-[linear-gradient(94.67deg,#421824_4.93%,var(--color-brand-accent)_94.03%)]"
                      : "font-normal text-foreground hover:text-brand-accent transition-colors"
                  }`}
                >
                  Events
                </span>
              </Link>
              {pathname.startsWith("/events") && (
                <div
                  className="absolute bottom-[5px] left-0 right-0 h-[1.5px] rounded-full"
                  style={{
                    background: "linear-gradient(90deg, #421824 0%, #C73F50 100%)",
                  }}
                />
              )}
            </div>

            {/* Third item: "Organizer Dashboard" for organizers (Figma organizer flow), "Admin Portal" for admins,
                "For Organizers" for everyone else */}
            {user.organizerOnly ? (
              <div className="relative flex flex-col items-center">
                <Link
                  className="inline-flex items-center text-left py-1"
                  href={ORGANIZER_DASHBOARD}
                  aria-current={inOrganizerArea ? "page" : undefined}
                >
                  <span
                    className={`[font-family:'Roboto',Helvetica] text-base tracking-[0] leading-[normal] ${
                      inOrganizerArea ? "font-medium text-brand-accent" : "font-normal text-foreground hover:text-brand-accent transition-colors"
                    }`}
                  >
                    Organizer Dashboard
                  </span>
                </Link>
                {inOrganizerArea && (
                  <div
                    className="absolute -bottom-[7px] left-0 right-0 h-[3px] rounded-full"
                    style={{ background: "linear-gradient(90deg, #421824 0%, #C73F50 100%)" }}
                  />
                )}
              </div>
            ) : user.admin ? (
              <div className="relative flex flex-col items-center">
                <Link className="inline-flex items-center text-left py-1" href={ADMIN_DASHBOARD}>
                  <span className="[font-family:'Roboto',Helvetica] text-base tracking-[0] leading-[normal] font-normal text-foreground hover:text-brand-accent transition-colors">
                    Admin Portal
                  </span>
                </Link>
              </div>
            ) : (
              <div className="relative flex flex-col items-center">
                <Link
                  className="inline-flex items-center text-left py-1"
                  href="/organizer"
                >
                  <span
                    className={`[font-family:'Roboto',Helvetica] text-base tracking-[0] leading-[normal] ${
                      inOrganizerArea
                        ? "font-semibold text-transparent bg-clip-text bg-[linear-gradient(94.67deg,#421824_4.93%,var(--color-brand-accent)_94.03%)]"
                        : "font-normal text-foreground hover:text-brand-accent transition-colors"
                    }`}
                  >
                    For Organizers
                  </span>
                </Link>
                {inOrganizerArea && (
                  <div
                    className="absolute bottom-[5px] left-0 right-0 h-[1.5px] rounded-full"
                    style={{
                      background: "linear-gradient(90deg, #421824 0%, #C73F50 100%)",
                    }}
                  />
                )}
              </div>
            )}
          </nav>

          {/* Right Group: User Account / Login & Signup */}
          <div className="ml-auto flex items-center gap-2.5 shrink-0">
            {isLoggedIn ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  // Gradient hairline: the fill is painted on the padding box, the gradient on the border box.
                  className={`h-[50px] pl-1.5 pr-3 rounded-full border border-transparent flex items-center cursor-pointer transition-[background] focus-visible:outline-2 focus-visible:outline-brand-accent focus-visible:outline-offset-2 ${
                    isUserMenuOpen
                      ? "[background:linear-gradient(var(--color-surface),var(--color-surface))_padding-box,linear-gradient(90deg,#421824,#C73F50)_border-box]"
                      : "[background:linear-gradient(var(--color-hex-ffebf1),var(--color-hex-ffebf1))_padding-box,linear-gradient(90deg,#421824,#C73F50)_border-box] hover:[background:linear-gradient(var(--color-surface),var(--color-surface))_padding-box,linear-gradient(90deg,#421824,#C73F50)_border-box]"
                  }`}
                  aria-label="User account menu"
                  aria-haspopup="menu"
                  aria-expanded={isUserMenuOpen}
                >
                  <div className="size-9 bg-[#490101] ring-2 ring-surface rounded-full flex justify-center items-center text-white shrink-0">
                    {user.initials ? <span className="text-xs font-semibold leading-none">{user.initials}</span> : <User className="size-[18px]" />}
                  </div>
                  <div className="ml-2.5 -mt-[3px] flex flex-col items-start text-left [font-family:'Roboto',Helvetica]">
                    {meLoading ? (
                      <Bone className="my-[3px] h-2.5 w-16" />
                    ) : (
                      <span className="block max-w-[110px] truncate text-foreground text-xs font-bold leading-[16.5px] whitespace-nowrap" title={user.name}>
                        {user.name}
                      </span>
                    )}
                    <span className="text-body text-[10px] font-normal leading-3 whitespace-nowrap">
                      {user.role}
                    </span>
                  </div>
                  <ChevronDown
                    className={`ml-2.5 size-4 text-body shrink-0 transition-transform duration-200 ${
                      isUserMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* User Menu Dropdown */}
                {isUserMenuOpen && <UserMenu user={user} pathname={pathname} onClose={() => setIsUserMenuOpen(false)} onLogout={handleLogout} />}
              </div>
            ) : (
              <>
                {/* Login Button */}
                <button
                  className="flex h-9 w-[100px] items-center justify-center rounded-[20px] border border-brand-accent bg-surface cursor-pointer hover:bg-rose-50/60 transition-colors shadow-2xs"
                  type="button"
                  onClick={() => {
                    setModalMode("login");
                    setIsLoginModalOpen(true);
                  }}
                >
                  <span className="font-['Roboto',sans-serif] text-base font-normal text-foreground leading-4">
                    Login
                  </span>
                </button>

                {/* Signup Button */}
                <button
                  className="flex h-9 w-[100px] items-center justify-center rounded-[20px] bg-[linear-gradient(97deg,rgba(66,24,36,1)_0%,rgba(199,63,80,1)_100%)] cursor-pointer hover:opacity-95 active:scale-[0.99] transition-all shadow-sm"
                  type="button"
                  onClick={() => {
                    setModalMode("signup");
                    setIsLoginModalOpen(true);
                  }}
                >
                  <span className="font-['Roboto',sans-serif] text-base font-semibold text-white leading-4">
                    Signup
                  </span>
                </button>
              </>
            )}
          </div>

        </div>
      </div>

      {/* Select City Modal */}
      <CitySelectModal
        isOpen={isCityModalOpen}
        onClose={() => setIsCityModalOpen(false)}
        selectedCity={selectedCity}
        onSelectCity={setSelectedCity}
      />

      {/* Figma Login / Signup Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        initialMode={modalMode}
        onClose={() => setIsLoginModalOpen(false)}
      />
    </header>
    </>
  );
}

/** First letters of the first two words: "Harshil Munjapara" → "HM", "riya" → "R". */
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

interface MenuUser {
  name: string;
  initials: string;
  role: string;
  email: string;
  organizerOnly: boolean;
  admin: boolean;
}

interface UserMenuProps {
  user: MenuUser;
  pathname: string;
  onClose: () => void;
  onLogout: () => void;
}

interface MenuItem {
  href: string;
  label: string;
  icon: React.ElementType;
  active: boolean;
}

/** Items per role. Organizers get Figma 31's list; attendees and admins keep their own pages in the same look. */
function menuItems(user: MenuUser, pathname: string): MenuItem[] {
  const tickets = { href: "/tickets", label: "My Tickets", icon: Ticket, active: pathname.startsWith("/tickets") };
  if (user.organizerOnly) {
    return [
      { href: ORGANIZER_PROFILE, label: "Profile & Settings", icon: User, active: pathname.startsWith(ORGANIZER_PROFILE) },
      tickets,
      { href: ORGANIZER_DASHBOARD, label: "Organizer Dashboard", icon: LayoutGrid, active: /^\/organizer(\/|$)/.test(pathname) && !pathname.startsWith(ORGANIZER_PROFILE) },
      { href: "/saved", label: "Wishlist", icon: Star, active: pathname.startsWith("/saved") },
    ];
  }
  return [
    ...(user.admin ? [{ href: ADMIN_DASHBOARD, label: "Admin Portal", icon: LayoutGrid, active: false }] : []),
    { href: "/account", label: "My Account", icon: User, active: pathname === "/account" },
    tickets,
    { href: "/saved", label: "Saved Events", icon: Star, active: pathname.startsWith("/saved") },
    { href: "/account/settings", label: "Settings", icon: Settings, active: pathname.startsWith("/account/settings") },
  ];
}

/** Figma 31: 280px card, tinted identity header, 36px rows, red "Log out" under a divider. */
function UserMenu({ user, pathname, onClose, onLogout }: UserMenuProps) {
  const items = menuItems(user, pathname);
  const row = "flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-[15px] font-medium leading-5 transition-colors";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden="true" />
      <div
        role="menu"
        aria-label="Account"
        className="absolute right-0 top-[58px] z-50 w-[280px] rounded-2xl border border-line bg-surface p-2 shadow-[0_16px_40px_rgba(66,24,36,0.12)] animate-fade-in font-['Roboto',Helvetica,sans-serif]"
      >
        <div className="flex items-center gap-3 rounded-xl bg-blush px-3 py-3">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-full bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)] text-base font-bold text-white"
            aria-hidden="true"
          >
            {user.initials || (user.name[0] ?? "?").toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold leading-5 text-ink">{user.name}</p>
            <p className="truncate text-[13px] leading-[18px] text-body">{user.email}</p>
          </div>
        </div>
        <div className="mt-[5px] space-y-1">
          {items.map((it) => (
            <Link
              key={it.label}
              href={it.href}
              role="menuitem"
              onClick={onClose}
              aria-current={it.active ? "page" : undefined}
              className={`${row} text-ink hover:bg-page ${it.active ? "bg-page" : ""}`}
            >
              <it.icon className="size-[18px] shrink-0 text-body" strokeWidth={1.75} aria-hidden="true" />
              {it.label}
            </Link>
          ))}
        </div>
        <div className="mx-0 my-1 border-t border-hex-eeeeee" />
        <button type="button" role="menuitem" onClick={onLogout} className={`${row} cursor-pointer text-left text-destructive hover:bg-hex-fef2f2`}>
          <ArrowLeft className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          Log out
        </button>
      </div>
    </>
  );
}

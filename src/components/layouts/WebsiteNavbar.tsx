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
  Heart,
  Settings,
  LogOut,
  X,
  CircleUserRound,
  ReceiptText,
  Bell,
  LayoutDashboard,
} from "lucide-react";
import { LoginModal } from "@/components/ui/LoginModal";
import { isOrganizer, ORGANIZER_DASHBOARD } from "@/lib/organizer";
import { CitySelectModal } from "@/components/ui/CitySelectModal";
import { useOrders, useSavedEvents } from "@/lib/attendeeQueries";
import { useQueryClient } from "@tanstack/react-query";
import { logout } from "@/lib/api/auth";
import { useCurrentUser, useSignedIn } from "@/lib/session";
import { onLoginRequest } from "@/lib/loginPrompt";

interface WebsiteNavbarProps {
  initialLoggedIn?: boolean;
}

export function WebsiteNavbar({ initialLoggedIn = false }: WebsiteNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const signedIn = useSignedIn();
  const isLoggedIn = signedIn || initialLoggedIn;
  const [selectedCity, setSelectedCity] = useState("Ahmedabad");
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
  const [searchQuery, setSearchQuery] = useState("");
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
  const { data: me } = useCurrentUser();
  const user = {
    name: me?.name || me?.email.split("@")[0] || "My Account",
    role: "My Account",
    email: me?.email ?? "",
    organizer: isOrganizer(me),
  };

  const cities = [
    "Ahmedabad",
    "Mumbai",
    "Delhi NCR",
    "Bengaluru",
    "Pune",
    "Hyderabad",
    "Kolkata",
    "Jaipur",
  ];

  return (
    <>
    {/* Desktop top gap lives outside the sticky header so it scrolls away naturally.
        Toggling it as header padding changed the page height on scroll, which flipped
        isScrolled back and forth and made the bar jitter. */}
    <div className="hidden xl:block h-5 shrink-0 bg-white print:hidden" aria-hidden="true" />
    <header
      className={`sticky top-0 z-50 w-full transition-[background-color,box-shadow] duration-300 [font-family:'Roboto',Helvetica,sans-serif] print:hidden ${
        isScrolled ? "bg-[#ffeaf0]/95 backdrop-blur-md shadow-md" : "bg-white"
      }`}
      aria-label="Primary navigation"
    >
      
      {/* ==================================================================== */}
      {/* MOBILE NATIVE APP HEADER (Logo + Location + Search Icon)             */}
      {/* ==================================================================== */}
      <div className="xl:hidden w-full bg-[#ffeaf0] px-4 py-2.5 border-b border-rose-200/60 shadow-xs">
        
        {/* Main Bar: Brand Logo on Left + Location & Search Icon on Right */}
        <div className="flex items-center justify-between w-full h-9">
          {/* Logo */}
          <Link href="/" className="flex items-center hover:opacity-90 transition-opacity">
            <Image
              src="/logo.svg"
              alt="TixOza"
              width={110}
              height={28}
              className="h-7 w-auto object-contain"
              // Only one of the two navbar logos is visible per breakpoint, so load eagerly without a preload hint.
              loading="eager"
            />
          </Link>

          {/* Location & Search Controls */}
          <div className="flex items-center gap-2">
            {/* Location Pill */}
            <button
              type="button"
              onClick={() => setIsCityModalOpen(true)}
              aria-label="Select City"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 border border-[#c73f50]/40 text-xs font-semibold text-slate-900 shadow-2xs active:scale-95 transition-all cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#c73f50] stroke-[2.2]" />
              <span className="max-w-[85px] truncate">{selectedCity}</span>
              <ChevronDown className="w-3 h-3 text-[#c73f50]" />
            </button>

            {/* Search Icon Button */}
            <button
              type="button"
              onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
              aria-label="Toggle Search"
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 shadow-2xs ${
                isMobileSearchOpen
                  ? "bg-[#c73f50] text-white"
                  : "bg-white/95 border border-[#c73f50]/40 text-slate-800 hover:bg-white"
              }`}
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Expandable Full-Width Mobile Search Bar */}
        {isMobileSearchOpen && (
          <div className="w-full mt-2.5 pt-2 border-t border-rose-200/60 animate-slideDown">
            <div className="w-full h-9 bg-white rounded-full border border-[#c73f50] flex items-center px-3.5 shadow-2xs focus-within:ring-1 focus-within:ring-[#c73f50]/30 transition-all">
              <Search className="w-4 h-4 text-[#c73f50] mr-2 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for movies, events, plays & activities..."
                className="w-full bg-transparent text-xs text-neutral-900 placeholder-neutral-500 outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-neutral-400 hover:text-neutral-600 p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

      </div>

      {/* ==================================================================== */}
      {/* DESKTOP CENTER-ALIGNED HEADER (Flexbox + 100px Side Padding)        */}
      {/* ==================================================================== */}
      <div className="hidden xl:block w-full h-[60px] bg-[#ffeaf0]">
        <div className="w-full max-w-[1440px] mx-auto h-full px-4 sm:px-8 xl:px-[100px] flex items-center gap-[30px]">

          {/* Left Group: Logo + Location + Search Bar */}
          <div className="flex items-center gap-[30px] shrink-0">
            {/* 1. Logo */}
            <Link
              className="block h-[33px] w-[130px] -translate-y-0.5 hover:opacity-90 transition-opacity shrink-0"
              href="/"
              aria-label="Go to homepage"
            >
              <Image
                className="h-[33px] w-[130px] object-contain"
                alt="TixOza Logo"
                src="/logo.svg"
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
              <span className="whitespace-nowrap [font-family:'Roboto',Helvetica] text-base font-normal leading-[normal] tracking-[0] text-black">
                {selectedCity}
              </span>
              <span className="ml-0.5 flex size-5 items-center justify-center shrink-0" aria-hidden="true">
                <ChevronDown className="size-5 text-brand-accent" />
              </span>
            </button>

            {/* 3. Search Bar */}
            <div className="h-9 w-[237px] rounded-full border border-brand-accent bg-white flex items-center pl-3.5 pr-3 focus-within:ring-2 focus-within:ring-brand-accent/25 transition-shadow shrink-0">
              <Search className="size-4 text-neutral-500 mr-2.5 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for events, venues, artists.."
                className="w-full bg-transparent [font-family:'Roboto',Helvetica] text-xs font-normal text-neutral-800 placeholder-neutral-500 outline-none"
              />
            </div>
          </div>

          {/* Center Group: Navigation Links */}
          <nav className="flex items-center gap-[30px]">
            {/* Home Link */}
            <div className="relative flex flex-col items-center">
              <Link
                className="inline-flex items-center text-left py-1"
                href="/"
              >
                <span
                  className={`[font-family:'Roboto',Helvetica] text-base tracking-[0] leading-[normal] ${
                    pathname === "/"
                      ? "font-semibold text-transparent bg-clip-text bg-[linear-gradient(94.67deg,#421824_4.93%,#C73F50_94.03%)]"
                      : "font-normal text-black hover:text-[#C73F50] transition-colors"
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
                      ? "font-semibold text-transparent bg-clip-text bg-[linear-gradient(94.67deg,#421824_4.93%,#C73F50_94.03%)]"
                      : "font-normal text-black hover:text-[#C73F50] transition-colors"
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

            {/* For Organizers Link */}
            <div className="relative flex flex-col items-center">
              <Link
                className="inline-flex items-center text-left py-1"
                href="/organizer"
              >
                <span
                  className={`[font-family:'Roboto',Helvetica] text-base tracking-[0] leading-[normal] ${
                    pathname.startsWith("/organizer")
                      ? "font-semibold text-transparent bg-clip-text bg-[linear-gradient(94.67deg,#421824_4.93%,#C73F50_94.03%)]"
                      : "font-normal text-black hover:text-[#C73F50] transition-colors"
                  }`}
                >
                  For Organizers
                </span>
              </Link>
              {pathname.startsWith("/organizer") && (
                <div
                  className="absolute bottom-[5px] left-0 right-0 h-[1.5px] rounded-full"
                  style={{
                    background: "linear-gradient(90deg, #421824 0%, #C73F50 100%)",
                  }}
                />
              )}
            </div>
          </nav>

          {/* Right Group: User Account / Login & Signup */}
          <div className="ml-auto flex items-center gap-2.5 shrink-0">
            {isLoggedIn ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className={`h-[50px] pl-1.5 pr-3 rounded-full border border-[#F4C9D1] flex items-center cursor-pointer transition-colors hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-brand-accent focus-visible:outline-offset-2 ${
                    isUserMenuOpen ? "bg-white/60" : "bg-transparent"
                  }`}
                  aria-label="User account menu"
                  aria-haspopup="menu"
                  aria-expanded={isUserMenuOpen}
                >
                  <div className="size-9 bg-rose-900 rounded-full flex justify-center items-center text-white shrink-0">
                    <User className="size-[18px]" />
                  </div>
                  <div className="ml-2.5 -mt-[3px] flex flex-col items-start text-left [font-family:'Roboto',Helvetica]">
                    <span className="text-black text-xs font-bold leading-[16.5px] whitespace-nowrap">
                      {user.name}
                    </span>
                    <span className="text-[#6C6C6C] text-[10px] font-normal leading-3 whitespace-nowrap">
                      {user.role}
                    </span>
                  </div>
                  <ChevronDown
                    className={`ml-2.5 size-4 text-[#6C6C6C] shrink-0 transition-transform duration-200 ${
                      isUserMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* User Menu Dropdown */}
                {isUserMenuOpen && <UserMenu user={user} pathname={pathname} onClose={() => setIsUserMenuOpen(false)} onLogout={async () => {
                  setIsUserMenuOpen(false);
                  await logout();
                  queryClient.clear();
                  if (/^\/(account|saved|tickets)/.test(pathname)) router.push("/");
                }} />}
              </div>
            ) : (
              <>
                {/* Login Button */}
                <button
                  className="flex h-9 w-[100px] items-center justify-center rounded-[20px] border border-[#C73F50] bg-white cursor-pointer hover:bg-rose-50/60 transition-colors shadow-2xs"
                  type="button"
                  onClick={() => {
                    setModalMode("login");
                    setIsLoginModalOpen(true);
                  }}
                >
                  <span className="font-['Roboto',sans-serif] text-base font-normal text-black leading-4">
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

interface UserMenuProps {
  user: { name: string; email: string; organizer: boolean };
  pathname: string;
  onClose: () => void;
  onLogout: () => void;
}

function UserMenu({ user, pathname, onClose, onLogout }: UserMenuProps) {
  const activeTickets = useOrders("upcoming").data?.count ?? 0;
  const savedEvents = useSavedEvents().data?.length ?? 0;
  const items = [
    ...(user.organizer ? [{ href: ORGANIZER_DASHBOARD, label: "Organizer Dashboard", icon: LayoutDashboard, active: false }] : []),
    { href: "/account", label: "My Account", icon: CircleUserRound, active: pathname === "/account" },
    {
      href: "/tickets",
      label: "My Tickets",
      icon: Ticket,
      active: pathname.startsWith("/tickets"),
      badge: <span className="rounded-full bg-[#FFE7EA] px-2 py-0.5 text-[10px] leading-3 font-medium text-brand-accent">{activeTickets} Active</span>,
    },
    {
      href: "/saved",
      label: "Saved Events",
      active: pathname.startsWith("/saved"),
      icon: Heart,
      badge: <span className="grid size-[18px] place-items-center rounded-full bg-[#E3E7F6] text-[10px] font-medium text-slate-700">{savedEvents}</span>,
    },
    { href: "/account/orders", label: "Orders / Payments", icon: ReceiptText, active: pathname.startsWith("/account/orders") },
    { href: "/account/notifications", label: "Notifications", icon: Bell, active: pathname.startsWith("/account/notifications") },
  ];
  const row = "flex h-[35px] items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors";

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden="true" />
      <div
        role="menu"
        aria-label="Account"
        className="absolute right-0 top-[58px] z-50 w-[286px] rounded-2xl border border-slate-100 bg-white px-[11px] pt-[19px] pb-[15px] shadow-[0_12px_40px_rgba(15,23,42,0.12)] animate-fade-in font-['Roboto',Helvetica,sans-serif]"
      >
        <div className="rounded-xl bg-[#FFF2F2] px-[11px] pt-3 pb-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-base font-semibold leading-5 text-slate-900">{user.name}</p>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] leading-3 font-semibold text-brand-accent">
              {user.organizer ? "Organizer" : "Member"}
            </span>
          </div>
          <p className="mt-2 truncate text-xs leading-4 text-slate-600">{user.email}</p>
        </div>
        <div className="mt-[13px] space-y-[3px]">
          {items.map((it) => (
            <Link
              key={it.label}
              href={it.href}
              role="menuitem"
              onClick={onClose}
              aria-current={it.active ? "page" : undefined}
              className={`${row} ${it.active ? "bg-[#E7EFFF] font-semibold text-brand-accent" : "text-slate-700 hover:bg-rose-50 hover:text-brand-accent"}`}
            >
              <it.icon className={`size-[18px] shrink-0 ${it.active ? "text-brand-accent" : "text-slate-600"}`} aria-hidden="true" />
              <span className="flex-1">{it.label}</span>
              {it.badge}
            </Link>
          ))}
        </div>
        <div className="my-[7px] border-t border-slate-100" />
        <Link
          href="/account/settings"
          role="menuitem"
          onClick={onClose}
          aria-current={pathname.startsWith("/account/settings") ? "page" : undefined}
          className={`${row} ${
            pathname.startsWith("/account/settings")
              ? "bg-[#E7EFFF] font-semibold text-brand-accent"
              : "text-slate-700 hover:bg-rose-50 hover:text-brand-accent"
          }`}
        >
          <Settings
            className={`size-[18px] shrink-0 ${pathname.startsWith("/account/settings") ? "text-brand-accent" : "text-slate-600"}`}
            aria-hidden="true"
          />
          Settings
        </Link>
        <div className="my-[7px] border-t border-slate-100" />
        <button type="button" role="menuitem" onClick={onLogout} className={`${row} w-full text-left text-slate-700 hover:bg-red-50 hover:text-red-700 cursor-pointer`}>
          <LogOut className="size-[18px] shrink-0 text-slate-600" aria-hidden="true" />
          Logout
        </button>
      </div>
    </>
  );
}

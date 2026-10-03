"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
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
} from "lucide-react";
import { LoginModal } from "@/components/ui/LoginModal";
import { CitySelectModal } from "@/components/ui/CitySelectModal";

interface WebsiteNavbarProps {
  initialLoggedIn?: boolean;
}

export function WebsiteNavbar({ initialLoggedIn = false }: WebsiteNavbarProps) {
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(initialLoggedIn);
  const [selectedCity, setSelectedCity] = useState("Ahmedabad");
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"login" | "signup">("login");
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

  const user = {
    name: "Yash Patel",
    role: "My Account",
    email: "yash.patel@example.com",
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
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 [font-family:'Roboto',Helvetica,sans-serif] print:hidden ${
        isScrolled
          ? "bg-[#ffeaf0]/95 backdrop-blur-md shadow-md pt-0"
          : "bg-white xl:pt-5"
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
              width={124}
              height={30}
              className="h-7 w-auto object-contain"
              priority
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
                height={32}
                priority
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
                {isUserMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setIsUserMenuOpen(false)}
                    />
                    <div className="absolute right-0 top-[58px] w-52 bg-white rounded-2xl shadow-xl border border-red-200/80 py-2 z-50 animate-fade-in font-['Roboto',Helvetica,sans-serif]">
                      <div className="px-4 py-2 border-b border-neutral-100">
                        <p className="text-xs font-bold text-slate-900">{user.name}</p>
                        <p className="text-[11px] text-neutral-500 truncate">{user.email}</p>
                      </div>

                      <div className="py-1">
                        <Link
                          href="/tickets"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:bg-rose-50 hover:text-[#C73F50] transition-colors"
                        >
                          <Ticket className="size-4" />
                          <span>My Bookings</span>
                        </Link>
                        <Link
                          href="/saved"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:bg-rose-50 hover:text-[#C73F50] transition-colors"
                        >
                          <Heart className="size-4" />
                          <span>Saved Events</span>
                        </Link>
                        <Link
                          href="/settings"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-neutral-700 hover:bg-rose-50 hover:text-[#C73F50] transition-colors"
                        >
                          <Settings className="size-4" />
                          <span>Account Settings</span>
                        </Link>
                      </div>

                      <div className="pt-1 border-t border-neutral-100">
                        <button
                          type="button"
                          onClick={() => {
                            setIsLoggedIn(false);
                            setIsUserMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors text-left"
                        >
                          <LogOut className="size-4" />
                          <span>Logout</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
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
        onSuccess={() => setIsLoggedIn(true)}
      />
    </header>
  );
}

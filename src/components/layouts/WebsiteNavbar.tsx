"use client";

import React, { useState } from "react";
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
    <header className="sticky top-0 z-50 w-full bg-white xl:pt-5 [font-family:'Roboto',Helvetica,sans-serif]" aria-label="Primary navigation">
      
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
      {/* DESKTOP 100% EXACT 1440px MATCHING HEADER (Figma Blueprint)          */}
      {/* ==================================================================== */}
      <div className="hidden xl:block w-full h-[60px] bg-[#ffeaf0] mx-auto relative px-0">
        <div className="w-full h-[60px] relative">

          {/* 1. Logo at left-[100px] top-3 */}
          <Link
            className="absolute left-[100px] top-3 block h-8 w-[130px] aspect-[4.01] hover:opacity-90 transition-opacity"
            href="/"
            aria-label="Go to homepage"
          >
            <Image
              className="h-8 w-[130px] aspect-[4.01] object-contain"
              alt="TixOza Logo"
              src="/logo.svg"
              width={130}
              height={32}
              priority
            />
          </Link>

          {/* 2. Location Button at left-[260px] top-[18px] */}
          <div className="absolute left-[260px] top-[18px]">
            <button
              className="flex h-5 w-[149px] gap-2.5 text-left items-center cursor-pointer hover:opacity-80 transition-opacity"
              type="button"
              onClick={() => setIsCityModalOpen(true)}
              aria-label="Select location"
            >
              <span className="h-5 w-5 aspect-[1] flex items-center justify-center text-[#c73f50] shrink-0" aria-hidden="true">
                <MapPin className="w-4 h-4 text-[#c73f50] stroke-[2.2]" />
              </span>
              <span className="mt-px h-[19px] whitespace-nowrap [font-family:'Roboto',Helvetica] text-base font-normal leading-[normal] tracking-[0] text-black">
                {selectedCity}
              </span>
              <span className="flex h-5 w-5 aspect-[1] items-center justify-center text-red-500 shrink-0" aria-hidden="true">
                <ChevronDown className="w-3.5 h-3.5 text-red-500" />
              </span>
            </button>
          </div>

          {/* 3. Search Bar at left-[429px] top-[14px] width: 330px, height: 32px */}
          <div className="absolute left-[429px] top-[14px] h-8 w-[330px] rounded-[20px] border-[0.5px] border-[#c73f50] bg-white flex items-center pl-3.5 pr-2 focus-within:ring-1 focus-within:ring-[#c73f50]">
            <Search className="h-4 w-4 text-neutral-500 mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for events, venues, artists.."
              className="w-full bg-transparent [font-family:'Roboto',Helvetica] text-xs font-normal text-neutral-800 placeholder-neutral-500 outline-none"
            />
          </div>

          {/* 4. Navigation Links (Home, Events, For Organizers) */}
          {/* Home Link at left-[799px] top-[19px] */}
          <Link
            className="absolute left-[799px] top-[19px] inline-flex items-center text-left"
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
              className="absolute left-[799px] top-[42px] h-[2px] w-[30px] rounded-full"
              style={{
                background: "linear-gradient(90deg, #421824 0%, #C73F50 100%)",
              }}
            />
          )}

          {/* Events Link at left-[869px] top-[19px] */}
          <Link
            className="absolute left-[869px] top-[19px] inline-flex items-center text-left"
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
              className="absolute left-[869px] top-[42px] h-[2px] w-[30px] rounded-full"
              style={{
                background: "linear-gradient(90deg, #421824 0%, #C73F50 100%)",
              }}
            />
          )}

          {/* For Organizers Link at left-[945px] top-[19px] */}
          <Link
            className="absolute left-[945px] top-[19px] inline-flex items-center text-left"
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
              className="absolute left-[945px] top-[42px] h-[2px] w-[30px] rounded-full"
              style={{
                background: "linear-gradient(90deg, #421824 0%, #C73F50 100%)",
              }}
            />
          )}

          {/* 5. User Account Pill / Login & Signup Buttons */}
          {isLoggedIn ? (
            <div className="absolute right-[100px] top-[14px]">
              <button
                type="button"
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="h-8 pl-1 pr-3 rounded-full bg-white outline outline-1 outline-[#c73f50] flex items-center gap-2 cursor-pointer hover:bg-neutral-50 transition-colors"
                aria-label="User account menu"
              >
                <div className="size-6 bg-gradient-to-r from-[#421824] to-[#C73F50] rounded-full flex justify-center items-center text-white">
                  <User className="size-3.5" />
                </div>
                <span className="text-black text-xs font-semibold [font-family:'Roboto',Helvetica]">
                  {user.name}
                </span>
                <ChevronDown className="size-3.5 text-neutral-500" />
              </button>

              {/* User Menu Dropdown */}
              {isUserMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsUserMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-10 w-52 bg-white rounded-2xl shadow-xl border border-red-200/80 py-2 z-50 animate-fade-in font-['Roboto',Helvetica,sans-serif]">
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
              {/* Login Button: w-[100px], h-[36px], left-[1130px], top-[12px] (top 32px canvas), border: 1px solid #C73F50 */}
              <button
                className="absolute left-[1130px] top-3 flex h-9 w-[100px] items-center justify-center rounded-[20px] border border-[#C73F50] bg-white cursor-pointer hover:bg-rose-50/60 transition-colors shadow-2xs"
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

              {/* Signup Button: w-[100px], h-[36px], left-[1240px], top-[12px] (top 32px canvas), gradient background */}
              <button
                className="absolute left-[1240px] top-3 flex h-9 w-[100px] items-center justify-center rounded-[20px] bg-[linear-gradient(97deg,rgba(66,24,36,1)_0%,rgba(199,63,80,1)_100%)] cursor-pointer hover:opacity-95 active:scale-[0.99] transition-all shadow-sm"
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

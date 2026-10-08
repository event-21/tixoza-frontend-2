"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarSearch, CircleHelp, Home, LockKeyhole, LogIn, RotateCw, SearchX, ServerCrash, Ticket } from "lucide-react";
import { LoginModal } from "@/components/ui/LoginModal";
import { setSignedIn } from "@/lib/session";

export type StatusCode = 401 | 404 | 500;

interface StatusConfig {
  eyebrow: string;
  stub: string;
  title: string;
  text: string;
  icon: React.ElementType;
}

const CONFIG: Record<StatusCode, StatusConfig> = {
  404: {
    eyebrow: "Error 404",
    stub: "Page Not Found",
    title: "This page left before the encore",
    text: "The page you're looking for has moved, ended, or never existed. Let's get you back to the show.",
    icon: SearchX,
  },
  401: {
    eyebrow: "Error 401",
    stub: "Sign In Required",
    title: "Members-only area",
    text: "Log in to view your tickets, gate passes, saved events and account settings.",
    icon: LockKeyhole,
  },
  500: {
    eyebrow: "Error 500",
    stub: "Server Error",
    title: "Something went wrong backstage",
    text: "Our servers missed a beat. Please try again in a moment. Your bookings and payments are safe.",
    icon: ServerCrash,
  },
};

const QUICK_LINKS = [
  { href: "/events", label: "Browse Events", icon: CalendarSearch },
  { href: "/tickets", label: "My Tickets", icon: Ticket },
  { href: "tel:+917940008800", label: "Helpdesk", icon: CircleHelp },
];

const primary =
  "flex h-11 items-center justify-center gap-2 rounded-full bg-[linear-gradient(97deg,#421824_0%,#C73F50_100%)] px-6 text-sm font-semibold text-white transition hover:opacity-95 active:scale-[0.98] cursor-pointer";
const secondary =
  "flex h-11 items-center justify-center gap-2 rounded-full border border-brand-accent bg-white px-6 text-sm font-medium text-slate-900 transition hover:bg-rose-50 active:scale-[0.98] cursor-pointer";

interface StatusScreenProps {
  code: StatusCode;
  /** 500 only: re-render the failed segment */
  onRetry?: () => void;
  /** 500 only: server error identifier to quote to support */
  digest?: string;
}

export function StatusScreen({ code, onRetry, digest }: StatusScreenProps) {
  const cfg = CONFIG[code];
  const router = useRouter();
  const [loginOpen, setLoginOpen] = useState(false);

  return (
    <section
      aria-labelledby="status-title"
      className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] py-10 sm:py-16 xl:py-20 grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_460px] xl:gap-20"
    >
      {/* Ticket graphic */}
      <div className="order-first mx-auto w-full max-w-[460px] lg:order-last" aria-hidden="true">
        <div className="relative flex h-[200px] sm:h-[240px] overflow-hidden rounded-3xl bg-[linear-gradient(118deg,#5a1a2b_0%,#9b2c3f_55%,#c73f50_100%)] text-white shadow-[0_24px_60px_rgba(199,63,80,0.25)]">
          <div className="flex flex-1 flex-col justify-between p-5 sm:p-7">
            <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
              <Ticket className="size-4" />
              TixOZA • Admit None
            </span>
            <span className="text-[84px] sm:text-[104px] font-bold leading-none tracking-[-0.04em]">{code}</span>
            <span className="text-sm font-medium text-white/85">{cfg.stub}</span>
          </div>
          <div className="relative flex w-[92px] sm:w-[110px] flex-col items-center justify-center gap-4 border-l-2 border-dashed border-white/35">
            <span className="grid size-12 place-items-center rounded-full bg-white/15">
              <cfg.icon className="size-6" />
            </span>
            {/* Decorative barcode */}
            <span className="flex h-10 items-end gap-[3px]">
              {[3, 1, 2, 1, 3, 2, 1, 1, 3].map((w, i) => (
                <span key={i} className="h-full bg-white/70" style={{ width: w }} />
              ))}
            </span>
          </div>
          {/* Punched notches where the stub tears off */}
          <span className="absolute -top-4 right-[76px] sm:right-[94px] size-8 rounded-full bg-white" />
          <span className="absolute -bottom-4 right-[76px] sm:right-[94px] size-8 rounded-full bg-white" />
        </div>
      </div>

      <div className="text-center lg:text-left">
        <span className="mx-auto flex h-7 w-fit items-center rounded-full bg-[#FFE4EA] px-3 text-xs font-semibold text-brand-accent lg:mx-0">
          {cfg.eyebrow}
        </span>
        <h1 id="status-title" className="mt-4 text-[28px] sm:text-4xl xl:text-[44px] font-bold leading-tight tracking-[-0.02em] text-slate-900">
          {cfg.title}
        </h1>
        <p className="mx-auto mt-3 max-w-[520px] text-sm sm:text-base leading-6 text-slate-600 lg:mx-0">{cfg.text}</p>
        {digest && <p className="mt-2 text-xs text-slate-500">Error ID: {digest}</p>}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
          {code === 401 && (
            <button type="button" onClick={() => setLoginOpen(true)} className={primary}>
              <LogIn className="size-4" aria-hidden="true" />
              Log In to Continue
            </button>
          )}
          {code === 500 && onRetry && (
            <button type="button" onClick={onRetry} className={primary}>
              <RotateCw className="size-4" aria-hidden="true" />
              Try Again
            </button>
          )}
          {code === 404 ? (
            <>
              <Link href="/" className={primary}>
                <Home className="size-4" aria-hidden="true" />
                Back to Home
              </Link>
              <button type="button" onClick={() => router.back()} className={secondary}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                Go Back
              </button>
            </>
          ) : (
            <Link href="/" className={secondary}>
              <Home className="size-4" aria-hidden="true" />
              Back to Home
            </Link>
          )}
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-slate-500">Popular right now</p>
          <ul className="mt-3 flex flex-nowrap justify-center gap-1.5 sm:gap-2 lg:justify-start">
            {QUICK_LINKS.map((l) => (
              <li key={l.label} className="min-w-0">
                <Link
                  href={l.href}
                  className="flex h-9 items-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-full bg-[#FFF2F2] px-2.5 sm:px-4 text-[11px] sm:text-xs font-medium text-slate-800 transition hover:bg-rose-100 hover:text-brand-accent"
                >
                  <l.icon className="size-3.5 sm:size-4 shrink-0 text-brand-accent" aria-hidden="true" />
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {code === 401 && (
        <LoginModal
          isOpen={loginOpen}
          initialMode="login"
          onClose={() => setLoginOpen(false)}
          onSuccess={() => {
            setSignedIn(true);
            setLoginOpen(false);
            router.refresh();
          }}
        />
      )}
    </section>
  );
}

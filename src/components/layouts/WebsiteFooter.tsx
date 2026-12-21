"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";

type FooterLinkItem = { href: string; label: string; short?: string };

const FOOTER_COLUMNS: { title: string; links: FooterLinkItem[] }[] = [
  {
    title: "Company",
    links: [
      { href: "/about", label: "About Us" },
      { href: "/careers", label: "Careers" },
      { href: "/blog", label: "Blog" },
      { href: "/press", label: "Press" },
    ],
  },
  {
    title: "Support",
    links: [
      { href: "/help", label: "Help Center" },
      { href: "/faq", label: "FAQs" },
      { href: "/terms", label: "Terms & Conditions", short: "Terms" },
      { href: "/privacy", label: "Privacy Policy", short: "Privacy" },
    ],
  },
  {
    title: "Categories",
    links: [
      { href: "/movies", label: "Movies" },
      { href: "/sports", label: "Sports" },
      { href: "/plays", label: "Plays" },
      { href: "/activities", label: "Activities" },
    ],
  },
];

const isCurrent = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** Footer link: only the open page's link is crimson and underlined; the rest stay grey. */
function FooterLink({ item, active, compact }: { item: FooterLinkItem; active: boolean; compact?: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      // Compact (phones/tablets): a 44px-tall row so each link is an easy tap target.
      className={`${compact ? "flex min-h-11 w-full items-center text-sm" : "text-sm transition-colors"} font-normal font-['Roboto'] ${
        active ? `w-fit text-brand-accent underline underline-offset-2${compact ? "" : " hover:text-brand-deep"}` : "text-neutral-500 hover:text-brand-accent"
      }`}
    >
      {compact ? (item.short ?? item.label) : item.label}
    </Link>
  );
}

function InstagramIcon({ className = "size-6" }: { className?: string }) {
  // Unique per instance: the desktop footer copy is display:none on mobile, and a
  // shared id would resolve to the hidden gradient and render the icon blank.
  const gradientId = `igIconGradient-${React.useId().replace(/:/g, "")}`;
  return (
    <svg className={className} viewBox="0 0 24 24">
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f09433" />
          <stop offset="25%" stopColor="#e6683c" />
          <stop offset="50%" stopColor="#dc2743" />
          <stop offset="75%" stopColor="#cc2366" />
          <stop offset="100%" stopColor="#bc1888" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${gradientId})`}
        d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"
      />
    </svg>
  );
}

function FacebookIcon({ className = "size-6" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path
        fill="#1877F2"
        d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
      />
    </svg>
  );
}

function XIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path
        className="fill-foreground"
        d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
      />
    </svg>
  );
}

function YouTubeIcon({ className = "size-6" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path
        fill="#FF0000"
        d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"
      />
      <path fill="#FFFFFF" d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

const SOCIALS = [
  { href: "https://instagram.com", label: "Instagram", Icon: InstagramIcon, small: false },
  { href: "https://facebook.com", label: "Facebook", Icon: FacebookIcon, small: false },
  { href: "https://x.com", label: "X", Icon: XIcon, small: true },
  { href: "https://youtube.com", label: "YouTube", Icon: YouTubeIcon, small: false },
];

/** Circle sizes: desktop 48px, tablet 44px, phone 40px. X's glyph is drawn a step smaller to look the same weight. */
const SOCIAL_SIZES = {
  lg: { circle: "size-12", icon: "size-6", small: "size-5" },
  md: { circle: "size-11", icon: "size-5", small: "size-4" },
  sm: { circle: "size-10", icon: "size-[18px]", small: "size-4" },
  xs: { circle: "size-9", icon: "size-4", small: "size-3.5" },
};

function SocialLinks({ className, size }: { className: string; size: keyof typeof SOCIAL_SIZES }) {
  const s = SOCIAL_SIZES[size];
  return (
    <div className={className}>
      {SOCIALS.map(({ href, label, Icon, small }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          className={`${s.circle} shrink-0 rounded-full bg-surface border border-brand-deep flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-xs cursor-pointer`}
        >
          <Icon className={small ? s.small : s.icon} />
        </a>
      ))}
    </div>
  );
}

function FooterLogo({ className = "h-[33px]" }: { className?: string }) {
  return (
    <Link href="/" className="inline-flex items-center hover:opacity-90 transition-opacity">
      <Image src="/logo.svg" alt="TixOza" width={130} height={33} className={`${className} w-auto object-contain dark:hidden`} />
      <Image src="/logo-dark.svg" alt="TixOza" width={130} height={33} className={`${className} w-auto object-contain hidden dark:inline`} />
    </Link>
  );
}

export function WebsiteFooter() {
  const currentYear = new Date().getFullYear();
  const pathname = usePathname() ?? "";
  const anyCurrent = FOOTER_COLUMNS.some((col) => col.links.some((item) => isCurrent(pathname, item.href)));
  // Phone link groups: folded, except on a page the footer links to (re-checked on every page change).
  const [linksOpen, setLinksOpen] = React.useState(anyCurrent);
  const [openFor, setOpenFor] = React.useState(pathname);
  if (openFor !== pathname) {
    setOpenFor(pathname);
    setLinksOpen(anyCurrent);
  }

  return (
    <footer className="w-full mt-auto font-['Roboto',sans-serif] print:hidden">
      {/* 100% Full-Width Pink Background Band */}
      <div className="w-full bg-brand-pink">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] py-6 md:py-10 xl:py-12">
          
          {/* DESKTOP (>= 1024px / lg) - Exact Figma Horizontal 3-Section Layout */}
          <div className="hidden lg:flex items-start justify-between">
            {/* 1. Brand & Tagline */}
            <div className="flex flex-col items-start max-w-[200px]">
              <FooterLogo />
              <p className="w-full max-w-[190px] mt-4 text-foreground text-sm font-normal font-['Roboto'] leading-4">
                Your gateway to unforgettable experiences, Discover, book and enjoy the best events around you.
              </p>
            </div>

            {/* 2. Middle Social Media Circles (Figma position & Brand Colors) */}
            <SocialLinks className="flex items-center gap-[13px] pt-[35px]" size="lg" />

            {/* 3. Link Columns: Company | Support | Categories */}
            <div className="flex items-start">
              {FOOTER_COLUMNS.map((col, i) => (
                <div key={col.title} className={i === 0 ? "w-[205px]" : i === 1 ? "w-[260px]" : undefined}>
                  <div className="text-brand-accent text-base font-bold font-['Roboto'] mb-3">{col.title}</div>
                  <div className="flex flex-col space-y-2">
                    {col.links.map((item) => (
                      <FooterLink key={item.href} item={item} active={isCurrent(pathname, item.href)} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* TABLET (768–1023px): brand on the left, three link columns on the right */}
          <div className="hidden md:grid lg:hidden grid-cols-12 gap-8 items-start">
            <div className="col-span-5 flex flex-col items-start">
              <FooterLogo />
              <p className="w-full max-w-[280px] mt-4 text-foreground text-sm font-normal font-['Roboto'] leading-relaxed">
                Your gateway to unforgettable experiences, Discover, book and enjoy the best events around you.
              </p>
              <SocialLinks className="flex items-center gap-3 mt-5" size="md" />
            </div>

            <div className="col-span-7 grid grid-cols-3 gap-8">
              {FOOTER_COLUMNS.map((col) => (
                <div key={col.title}>
                  <div className="text-brand-accent text-base font-bold font-['Roboto'] mb-1">{col.title}</div>
                  <div className="flex flex-col">
                    {col.links.map((item) => (
                      <FooterLink key={item.href} item={item} active={isCurrent(pathname, item.href)} compact />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* PHONE (< 768px): logo and socials in one row with a toggle between them; the link groups fold away
              behind it so the footer stays short. It starts open on a page the footer links to. */}
          <div className="md:hidden">
            <div className="flex items-center justify-between gap-3">
              <FooterLogo className="h-6" />
              <div className="flex items-center gap-1">
                <SocialLinks className="flex items-center gap-1.5" size="xs" />
                {/* Same plain chevron as the link groups below, at the row's right end. */}
                <button
                  type="button"
                  onClick={() => setLinksOpen((v) => !v)}
                  aria-expanded={linksOpen}
                  aria-controls="footer-links"
                  aria-label={linksOpen ? "Hide footer links" : "Show footer links"}
                  className="-mr-3 grid size-10 shrink-0 cursor-pointer place-items-center text-brand-accent"
                >
                  <ChevronDown className={`size-4 transition-transform ${linksOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div id="footer-links" hidden={!linksOpen} className="mt-5 border-t border-brand-accent/15">
              {FOOTER_COLUMNS.map((col) => {
                const hasCurrent = col.links.some((item) => isCurrent(pathname, item.href));
                return (
                  // key includes the open state so moving to a page in another group re-opens the right one.
                  <details key={`${col.title}-${hasCurrent}`} open={hasCurrent} className="group border-b border-brand-accent/15">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-bold text-brand-accent [&::-webkit-details-marker]:hidden">
                      {col.title}
                      <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <ul className="grid grid-cols-2 gap-x-4 pb-2">
                      {col.links.map((item) => (
                        <li key={item.href}>
                          <FooterLink item={item} active={isCurrent(pathname, item.href)} compact />
                        </li>
                      ))}
                    </ul>
                  </details>
                );
              })}
            </div>
          </div>

        </div>
      </div>

      {/* 100% Full-Width Dark Burgundy Sub-footer Bar */}
      <div className="w-full h-12 bg-brand-deep dark:bg-[#421824] flex items-center justify-center mb-[calc(61px+max(10px,env(safe-area-inset-bottom)))] lg:mb-0">
        <div className="text-center">
          <span className="text-white text-xs sm:text-sm font-normal font-['Roboto']">
            © {currentYear}{" "}
          </span>
          <span className="text-white text-xs sm:text-sm font-extrabold font-['Roboto']">
            TixOza
          </span>
          <span className="text-white text-xs sm:text-sm font-normal font-['Roboto']">
            , All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  );
}

"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatLongDate, type EventCardData } from "@/data/events";

const eventLine = (e: EventCardData) => `${formatLongDate(e.startsAt)} | ${e.venue}`;

/** How long each slide stays up; the active dot fills over this time and its animation end moves to the next. */
const AUTOPLAY_MS = 5000;

/** Stands in when no current event can be promoted; carries no date, so it can't go stale. */
function BrandBanner() {
  return (
    <section aria-label="Welcome to TixOza" className="w-full max-w-[1240px] mx-auto px-4 xl:px-0 pt-3 mb-6 xl:mb-[30px]">
      <div className="flex min-h-[200px] sm:min-h-[260px] flex-col items-center justify-center rounded-[20px] border-[0.5px] border-brand-accent bg-[linear-gradient(118deg,#421824_0%,var(--color-brand-accent)_100%)] px-6 py-8 text-center shadow-lg">
        <h2 className="text-white text-2xl sm:text-4xl font-black font-['Martel_Sans'] leading-tight">Discover &amp; book unforgettable live events</h2>
        <p className="mt-2 max-w-[560px] text-sm sm:text-base font-semibold font-['Martel_Sans'] text-white/90">
          Concerts, sports, comedy, workshops and festivals around you.
        </p>
        <Link
          href="/events"
          className="mt-5 flex h-10 items-center gap-2 rounded-[10px] bg-surface px-5 text-sm font-bold text-brand-deep transition hover:bg-rose-50 active:scale-95"
        >
          Explore Events
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

/** Current events, each opening its page. `undefined` while a selected city's events load. */
export function HeroSection({ events }: { events?: EventCardData[] }) {
  const slides = events ?? [];
  const [index, setCurrentIndex] = useState(0);
  // The list changes with the city, so an old position may no longer exist.
  const currentIndex = slides.length ? index % slides.length : 0;
  const [isHovered, setIsHovered] = useState(false);
  /** Which way the last move went, so the incoming slide enters from that side. */
  const [direction, setDirection] = useState<"next" | "prev">("next");
  /** The slide shown before the last move (null until the first one): it animates out, and nothing animates on load. */
  const [fromIndex, setFromIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const isDragging = useRef<boolean>(false);
  const dragStartX = useRef<number>(0);

  const totalSlides = slides.length;
  const hasPeeks = totalSlides > 1;
  /** A drag that moved the carousel shouldn't also open the banner under the pointer. */
  const dragged = useRef(false);

  const move = useCallback(
    (to: number, dir: "next" | "prev") => {
      setFromIndex(currentIndex);
      setDirection(dir);
      setCurrentIndex(to);
    },
    [currentIndex],
  );
  const nextSlide = useCallback(() => move((currentIndex + 1) % totalSlides, "next"), [move, currentIndex, totalSlides]);
  const prevSlide = useCallback(() => move((currentIndex - 1 + totalSlides) % totalSlides, "prev"), [move, currentIndex, totalSlides]);
  const goTo = (i: number) => {
    if (i !== currentIndex) move(i, i > currentIndex ? "next" : "prev");
  };

  // Autoplay is the active dot's fill animation: it pauses on hover and advances the slide when it ends (see the dots).
  const moved = fromIndex !== null && fromIndex !== currentIndex;
  /** Slow zoom-and-pan while a slide is up; alternates direction so consecutive slides don't drift the same way. */
  const kenBurns = currentIndex % 2 ? "animate-hero-kb-b" : "animate-hero-kb-a";

  // Keyboard navigation
  useEffect(() => {
    if (!hasPeeks) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prevSlide();
      if (e.key === "ArrowRight") nextSlide();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasPeeks, nextSlide, prevSlide]);

  // Touch Swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    dragged.current = Math.abs(distance) > 35;
    if (distance > 35) {
      nextSlide();
    } else if (distance < -35) {
      prevSlide();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  // Mouse Drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    dragStartX.current = e.clientX;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    const distance = dragStartX.current - e.clientX;
    dragged.current = Math.abs(distance) > 60;
    if (distance > 60) {
      nextSlide();
    } else if (distance < -60) {
      prevSlide();
    }
    isDragging.current = false;
  };

  const handleMouseLeave = () => {
    isDragging.current = false;
    setIsHovered(false);
  };

  if (events && !totalSlides) return <BrandBanner />;
  if (!events) {
    return <div className="mx-4 md:mx-auto mt-3 mb-6 xl:mb-[30px] aspect-video md:aspect-auto md:h-[394px] md:w-[700px] animate-pulse rounded-[20px] bg-slate-100" aria-hidden="true" />;
  }

  const leftSlide = slides[(currentIndex - 1 + totalSlides) % totalSlides];
  const centerSlide = slides[currentIndex];
  const rightSlide = slides[(currentIndex + 1) % totalSlides];
  const centerHref = `/events/${centerSlide.id}`;
  const openUnlessDragged = (e: React.MouseEvent) => {
    if (dragged.current) e.preventDefault();
    dragged.current = false;
  };

  return (
    <section
      aria-label="Featured Event Carousel"
      className="relative w-full overflow-hidden pt-3 pb-0 mb-6 xl:mb-[30px] select-none group touch-pan-y"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      {/* MOBILE NATIVE APP VIEW (Screen < md) */}
      <div className="block md:hidden px-4">
        <Link
          href={centerHref}
          onClick={openUnlessDragged}
          draggable={false}
          className="relative block aspect-video w-full rounded-[20px] border-[0.5px] border-brand-accent overflow-hidden shadow-lg bg-brand-deep dark:bg-[#421824]"
        >
          {moved && fromIndex !== null && slides[fromIndex] && (
            <div
              key={`mobile-out-${fromIndex}-${currentIndex}`}
              aria-hidden="true"
              className={`absolute inset-0 overflow-hidden ${direction === "next" ? "animate-hero-out-next" : "animate-hero-out-prev"}`}
            >
              <img src={slides[fromIndex].image} alt="" draggable={false} className="w-full h-full object-cover" />
            </div>
          )}
          <div
            key={`mobile-${centerSlide.id}`}
            className={`absolute inset-0 overflow-hidden ${moved ? (direction === "next" ? "animate-hero-push-next" : "animate-hero-push-prev") : ""}`}
          >
            <img
              src={centerSlide.image}
              alt={centerSlide.title}
              draggable={false}
              className={`w-full h-full object-cover ${kenBurns}`}
            />
            <span className="hero-shine" aria-hidden="true" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

          {/* Bottom Event Details */}
          <div key={`mobile-text-${centerSlide.id}`} className="absolute bottom-4 right-4 left-4 text-right space-y-0.5 drop-shadow-md pointer-events-none">
            <h2 className="animate-hero-text [--hero-delay:150ms] text-white text-xl sm:text-2xl font-black font-['Martel_Sans'] leading-tight">
              {centerSlide.title}
            </h2>
            {/* Phone width: date and venue on their own lines, so a long venue never leaves one word hanging. */}
            <p className="animate-hero-text [--hero-delay:250ms] truncate text-white text-xs sm:text-sm font-semibold font-['Martel_Sans'] leading-tight">{formatLongDate(centerSlide.startsAt)}</p>
            <p className="animate-hero-text [--hero-delay:320ms] truncate text-white/90 text-xs sm:text-sm font-semibold font-['Martel_Sans'] leading-tight">{centerSlide.venue}</p>
          </div>
        </Link>
      </div>

      {/* DESKTOP & TABLET 3-PANEL 3D CAROUSEL CONTAINER (Screen >= md) — all banners use the 16:9 YouTube banner template ratio (2560x1440) */}
      {/* Keyed by slide, so after each move the strip starts one panel over and glides back: the side banner travels into the middle. */}
      <div
        key={`strip-${currentIndex}`}
        className={`hidden md:block relative h-[394px] w-[2032px] left-1/2 -translate-x-1/2 rounded-[20px] ${moved ? (direction === "next" ? "animate-hero-strip-next" : "animate-hero-strip-prev") : ""}`}
      >

        {/* Left Peek Banner (Clickable, 10px gap from center banner) */}
        {hasPeeks && <button
          onClick={prevSlide}
          type="button"
          aria-label="Previous slide"
          className="w-[656px] aspect-video left-[calc(50%-350px-10px-656px)] top-[12.5px] absolute rounded-[20px] border-[0.5px] border-brand-accent overflow-hidden shadow-xs cursor-pointer text-left transition-all duration-500 hover:brightness-105 active:scale-[0.99] focus:outline-none opacity-100"
        >
          <img
            key={`left-${leftSlide.id}`}
            src={leftSlide.image}
            alt={leftSlide.title}
            className="w-full h-full object-cover opacity-85 hover:opacity-95 transition-all duration-500"
          />
          <div className="absolute inset-0 bg-black/40 hover:bg-black/25 transition-colors duration-300" />

          {/* Subtle Left Peek Title */}
          <div className="absolute bottom-4 left-6 text-white font-['Martel_Sans'] drop-shadow-md">
            <span className="text-sm font-bold opacity-90">{leftSlide.title}</span>
          </div>
        </button>}

        {/* Center Main Active Banner: 700px wide at 16:9 (~394px tall), border-radius 20px, border 0.5px #C73F50 */}
        <Link
          href={centerHref}
          onClick={openUnlessDragged}
          draggable={false}
          className="block w-[700px] aspect-video left-[calc(50%-350px)] top-0 absolute rounded-[20px] border-[0.5px] border-brand-accent overflow-hidden shadow-xl group/main opacity-100 bg-brand-deep dark:bg-[#421824]"
        >
          <div className="absolute inset-0 overflow-hidden">
            {/* Ken Burns moves via `transform`; hover adds the `scale` property on top, so the two don't fight. */}
            <img
              src={centerSlide.image}
              alt={centerSlide.title}
              draggable={false}
              className={`w-full h-full object-cover group-hover/main:scale-105 transition-[scale] duration-700 ${kenBurns}`}
            />
            <span className="hero-shine" aria-hidden="true" />
          </div>

          {/* Bottom Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-black/10" />

          {/* Bottom Right Event Details */}
          <div key={`center-text-${centerSlide.id}`} className="absolute bottom-5 right-6 text-right space-y-1 drop-shadow-md pointer-events-none">
            <h2 className="animate-hero-text [--hero-delay:200ms] text-white text-2xl sm:text-3xl font-black font-['Martel_Sans'] leading-tight">
              {centerSlide.title}
            </h2>
            <p className="animate-hero-text [--hero-delay:320ms] text-white text-sm sm:text-base font-semibold font-['Martel_Sans'] leading-tight">{eventLine(centerSlide)}</p>
          </div>
        </Link>

        {/* Right Peek Banner (Clickable, 10px gap from center banner) */}
        {hasPeeks && <button
          onClick={nextSlide}
          type="button"
          aria-label="Next slide"
          className="w-[656px] aspect-video left-[calc(50%+350px+10px)] top-[12.5px] absolute rounded-[20px] border-[0.5px] border-brand-accent overflow-hidden shadow-xs cursor-pointer text-left transition-all duration-500 hover:brightness-105 active:scale-[0.99] focus:outline-none opacity-100"
        >
          <img
            key={`right-${rightSlide.id}`}
            src={rightSlide.image}
            alt={rightSlide.title}
            className="w-full h-full object-cover opacity-85 hover:opacity-95 transition-all duration-500"
          />
          <div className="absolute inset-0 bg-black/40 hover:bg-black/25 transition-colors duration-300" />

          {/* Subtle Right Peek Title */}
          <div className="absolute bottom-4 right-6 text-white font-['Martel_Sans'] drop-shadow-md text-right">
            <span className="text-sm font-bold opacity-90">{rightSlide.title}</span>
          </div>
        </button>}

      </div>

      {/* Interactive Carousel Pagination Dots */}
      {hasPeeks && <nav
        aria-label="Carousel Pagination"
        className="flex items-center justify-center gap-0 mt-1 md:mt-0"
      >
        {slides.map((slide, index) => {
          const isActive = index === currentIndex;
          return (
            <button
              key={slide.id}
              onClick={() => goTo(index)}
              type="button"
              aria-label={`Go to slide ${index + 1}: ${slide.title}`}
              aria-current={isActive ? "true" : "false"}
              className={`${isActive ? "w-12" : "w-8"} h-11 flex items-center justify-center cursor-pointer transition-[width] duration-300 group/dot focus:outline-none`}
            >
              {isActive ? (
                // The fill is the autoplay timer: paused while hovered, and its end moves to the next slide.
                <span className="block h-1.5 w-7 overflow-hidden rounded-full bg-hex-f3d9de">
                  <span
                    key={`progress-${currentIndex}`}
                    className="block h-full w-full rounded-full bg-brand-deep dark:bg-[#421824] animate-hero-progress"
                    style={{ animationDuration: `${AUTOPLAY_MS}ms`, animationPlayState: isHovered ? "paused" : "running" }}
                    onAnimationEnd={nextSlide}
                  />
                </span>
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-line-neutral group-hover/dot:bg-brand-accent/50 transition-all duration-300" />
              )}
            </button>
          );
        })}
      </nav>}
    </section>
  );
}

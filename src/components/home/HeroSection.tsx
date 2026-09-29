"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";

interface HeroSlide {
  id: number;
  image: string;
  title: string;
  director: string;
  adText: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 1,
    image:
      "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=1400&auto=format&fit=crop",
    title: "5 - 6 Oct | Mumbai",
    director: "Priti & Aman",
    adText: "Abhishek",
  },
  {
    id: 2,
    image:
      "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=1400&auto=format&fit=crop",
    title: "25 Oct | Ahmedabad",
    director: "Alan Walker & Team",
    adText: "Walkerworld India",
  },
  {
    id: 3,
    image:
      "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?q=80&w=1400&auto=format&fit=crop",
    title: "28 - 29 Oct | Gujarat",
    director: "Karnavati Cultural Club",
    adText: "Grand Garba 2026",
  },
  {
    id: 4,
    image:
      "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?q=80&w=1400&auto=format&fit=crop",
    title: "18 Jan 2027 | Mumbai",
    director: "Music of the Spheres",
    adText: "Coldplay Live India",
  },
];

export function HeroSection() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const isDragging = useRef<boolean>(false);
  const dragStartX = useRef<number>(0);

  const totalSlides = HERO_SLIDES.length;

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  // Autoplay
  useEffect(() => {
    if (isHovered) return;
    const interval = setInterval(() => {
      nextSlide();
    }, 5000);
    return () => clearInterval(interval);
  }, [isHovered, nextSlide]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prevSlide();
      if (e.key === "ArrowRight") nextSlide();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nextSlide, prevSlide]);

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

  const leftIndex = (currentIndex - 1 + totalSlides) % totalSlides;
  const centerIndex = currentIndex;
  const rightIndex = (currentIndex + 1) % totalSlides;

  const leftSlide = HERO_SLIDES[leftIndex];
  const centerSlide = HERO_SLIDES[centerIndex];
  const rightSlide = HERO_SLIDES[rightIndex];

  return (
    <section
      aria-label="Featured Event Carousel"
      className="relative w-full overflow-hidden pt-3 sm:pt-4 pb-0 mb-[30px] sm:mb-[50px] select-none group touch-pan-y"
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
        <div className="relative h-56 sm:h-64 w-full rounded-[20px] border-[0.5px] border-[#C73F50] overflow-hidden shadow-lg">
          <img
            key={`mobile-${centerSlide.id}`}
            src={centerSlide.image}
            alt={centerSlide.title}
            className="w-full h-full object-cover animate-fadeIn"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

          {/* Bottom Event Details */}
          <div className="absolute bottom-4 right-4 left-4 text-right space-y-0.5 drop-shadow-md pointer-events-none">
            <h2 className="text-white text-xl sm:text-2xl font-black font-['Martel_Sans'] leading-tight">
              {centerSlide.title}
            </h2>
            <p className="text-white text-xs sm:text-sm font-semibold font-['Martel_Sans'] leading-tight">
              Directed &amp; Designed by - <span className="font-black">{centerSlide.director}</span>
            </p>
            <p className="text-white text-[11px] sm:text-xs font-semibold font-['Martel_Sans']">
              Ad - <span className="font-black">{centerSlide.adText}</span>
            </p>
          </div>
        </div>
      </div>

      {/* DESKTOP & TABLET 3-PANEL 3D CAROUSEL CONTAINER (Screen >= md) */}
      <div className="hidden md:block relative h-[250px] w-[2032px] left-1/2 -translate-x-1/2 rounded-[20px]">

        {/* Left Peek Banner (Clickable, 10px gap from center banner) */}
        <button
          onClick={prevSlide}
          type="button"
          aria-label="Previous slide"
          className="w-[656px] h-[232.14px] left-[calc(50%-350px-10px-656px)] top-[8.93px] absolute rounded-[20px] border-[0.5px] border-[#C73F50] overflow-hidden shadow-xs cursor-pointer text-left transition-all duration-500 hover:brightness-105 active:scale-[0.99] focus:outline-none opacity-100"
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
        </button>

        {/* Center Main Active Banner: width 700px, height 250px, border-radius 20px, border 0.5px #C73F50 */}
        <div className="w-[700px] h-[250px] left-[calc(50%-350px)] top-0 absolute rounded-[20px] border-[0.5px] border-[#C73F50] overflow-hidden shadow-xl group/main opacity-100">
          <img
            key={`center-${centerSlide.id}`}
            src={centerSlide.image}
            alt={centerSlide.title}
            className="w-full h-full object-cover group-hover/main:scale-105 transition-transform duration-700 animate-fadeIn"
          />

          {/* Bottom Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-black/10" />

          {/* Bottom Right Event Details */}
          <div className="absolute bottom-5 right-6 text-right space-y-1 drop-shadow-md pointer-events-none">
            <h2 className="text-white text-2xl sm:text-3xl font-black font-['Martel_Sans'] leading-tight">
              {centerSlide.title}
            </h2>
            <p className="text-white text-sm sm:text-base font-semibold font-['Martel_Sans'] leading-tight">
              Directed &amp; Designed by - <span className="font-black">{centerSlide.director}</span>
            </p>
            <p className="text-white text-xs sm:text-sm font-semibold font-['Martel_Sans']">
              Ad - <span className="font-black">{centerSlide.adText}</span>
            </p>
          </div>
        </div>

        {/* Right Peek Banner (Clickable, 10px gap from center banner) */}
        <button
          onClick={nextSlide}
          type="button"
          aria-label="Next slide"
          className="w-[656px] h-[232.14px] left-[calc(50%+350px+10px)] top-[8.93px] absolute rounded-[20px] border-[0.5px] border-[#C73F50] overflow-hidden shadow-xs cursor-pointer text-left transition-all duration-500 hover:brightness-105 active:scale-[0.99] focus:outline-none opacity-100"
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
        </button>

      </div>

      {/* Interactive Carousel Pagination Dots */}
      <nav
        aria-label="Carousel Pagination"
        className="flex items-center justify-center gap-2 mt-3 sm:mt-4"
      >
        {HERO_SLIDES.map((slide, index) => {
          const isActive = index === currentIndex;
          return (
            <button
              key={slide.id}
              onClick={() => setCurrentIndex(index)}
              type="button"
              aria-label={`Go to slide ${index + 1}: ${slide.title}`}
              aria-current={isActive ? "true" : "false"}
              className="w-5 h-5 flex items-center justify-center cursor-pointer transition-all duration-300 group/dot focus:outline-none"
            >
              {isActive ? (
                <span className="w-3.5 h-3.5 rounded-full border-[1.5px] border-[#C73F50] bg-white flex items-center justify-center transition-all duration-300 shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C73F50]" />
                </span>
              ) : (
                <span className="w-2 h-2 rounded-full bg-[#D4D4D8] group-hover/dot:bg-[#C73F50]/50 transition-all duration-300" />
              )}
            </button>
          );
        })}
      </nav>
    </section>
  );
}

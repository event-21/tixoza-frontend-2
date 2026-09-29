"use client";

import React from "react";
import { Calendar, MapPin, ChevronRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";

export function FeaturedEventBanner() {
  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-[100px] font-['Roboto']">
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#421824] via-[#7B0D23] to-[#C73F50] border border-rose-300/30 p-5 sm:p-8 lg:p-12 text-white shadow-xl">
        
        {/* Background glow & subtle pattern */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center relative z-10">
          
          {/* Left Event Info */}
          <div className="lg:col-span-7 space-y-3 sm:space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase bg-white/20 text-white backdrop-blur-md shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Featured Highlight</span>
            </div>
            
            <h2 className="text-2xl sm:text-4xl md:text-5xl font-black text-white leading-tight font-['Martel_Sans']">
              Coldplay: Music of the Spheres Tour
            </h2>
            
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs sm:text-sm text-white/90 pt-1">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-rose-200" />
                <span>18 Jan, 2027</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-rose-200" />
                <span>D.Y. Patil Stadium, Mumbai</span>
              </div>
            </div>

            <div className="pt-2 sm:pt-4 flex items-center gap-3">
              <button
                type="button"
                className="w-full sm:w-auto px-6 py-3 bg-white text-[#421824] hover:bg-rose-50 active:scale-95 font-extrabold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer font-['Martel_Sans']"
              >
                <span>Book Tickets</span>
                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </div>

          {/* Right Social Proof & Guarantees */}
          <div className="lg:col-span-5 flex flex-col gap-3 sm:gap-4">
            {/* Interested Card */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-4 sm:p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="text-xl sm:text-2xl font-black text-white font-['Martel_Sans']">
                  5.4K+
                </div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-rose-200 bg-rose-950/40 px-2 py-0.5 rounded-md">
                  Live Demand
                </span>
              </div>
              <div className="text-xs text-white/80 font-medium mb-3">
                People actively booking seats right now
              </div>
              <div className="flex -space-x-2 overflow-hidden items-center">
                <img
                  className="inline-block h-8 w-8 rounded-full ring-2 ring-white object-cover"
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop"
                  alt="User"
                />
                <img
                  className="inline-block h-8 w-8 rounded-full ring-2 ring-white object-cover"
                  src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop"
                  alt="User"
                />
                <img
                  className="inline-block h-8 w-8 rounded-full ring-2 ring-white object-cover"
                  src="https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=200&auto=format&fit=crop"
                  alt="User"
                />
                <div className="h-8 w-8 rounded-full ring-2 ring-white bg-[#C73F50] text-white text-[11px] font-bold flex items-center justify-center">
                  +5k
                </div>
              </div>
            </div>

            {/* Guarantees */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <div className="bg-white/10 backdrop-blur-xs rounded-xl border border-white/20 p-2.5 sm:p-3 flex items-center gap-2 sm:gap-3">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Best Seats</div>
                  <div className="text-[10px] text-white/70">Guaranteed</div>
                </div>
              </div>
              
              <div className="bg-white/10 backdrop-blur-xs rounded-xl border border-white/20 p-2.5 sm:p-3 flex items-center gap-2 sm:gap-3">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Instant QR</div>
                  <div className="text-[10px] text-white/70">100% Verified</div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

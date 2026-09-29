"use client";

import React from "react";
import { ShieldCheck, Ticket, QrCode } from "lucide-react";

export function WhyTixOza() {
  const features = [
    {
      icon: ShieldCheck,
      title: "Secure Payments",
      description:
        "Protected ticket transactions with instant confirmation and encrypted gateways.",
    },
    {
      icon: Ticket,
      title: "Easy Ticketing",
      description:
        "Simple booking, seat selection, and 1-click checkout with no hidden charges.",
    },
    {
      icon: QrCode,
      title: "Fast QR Check-in",
      description:
        "Digital QR tickets directly on your phone for seamless, contactless event entry.",
    },
  ];

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-[100px] font-['Roboto']">
      <div className="text-center mb-6 sm:mb-10">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-950 tracking-tight font-['Martel_Sans']">
          Why Experience Live with TixOZA
        </h2>
        <p className="text-xs text-neutral-500 max-w-md mx-auto mt-1">
          The official ticketing experience designed for real fans and seamless event access.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-8 lg:p-12 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 text-center">
          {features.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col items-center space-y-2.5 p-4 rounded-xl hover:bg-rose-50/40 transition-colors"
              >
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-rose-50 flex items-center justify-center text-[#C73F50] shadow-xs">
                  <Icon className="w-7 h-7 sm:w-8 sm:h-8 stroke-[1.8]" />
                </div>
                <h3 className="text-base font-bold text-slate-900 font-['Martel_Sans']">
                  {item.title}
                </h3>
                <p className="text-xs text-neutral-500 max-w-xs leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

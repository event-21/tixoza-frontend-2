import React from "react";
import { ShieldCheck, Ticket, QrCode } from "lucide-react";

interface BenefitItem {
  icon: React.ReactNode;
  mobileIcon: React.ReactNode;
  title: string;
  description: string;
}

const BENEFITS: BenefitItem[] = [
  {
    icon: <ShieldCheck className="size-7 text-[#c73f50] stroke-[2.2]" />,
    mobileIcon: <ShieldCheck className="size-5 text-[#c73f50] stroke-[2.2]" />,
    title: "Secure Payments",
    description: "Protected ticket transactions.",
  },
  {
    icon: <Ticket className="size-7 text-[#c73f50] stroke-[2.2]" />,
    mobileIcon: <Ticket className="size-5 text-[#c73f50] stroke-[2.2]" />,
    title: "Easy Ticketing",
    description: "Simple booking and checkout.",
  },
  {
    icon: <QrCode className="size-7 text-[#c73f50] stroke-[2.2]" />,
    mobileIcon: <QrCode className="size-5 text-[#c73f50] stroke-[2.2]" />,
    title: "QR Check-in",
    description: "Digital QR tickets for event entry.",
  },
];

export function WhyExperienceLive() {
  return (
    <section
      aria-label="Why Experience Live with TixOZA"
      className="w-full my-6 sm:my-10 md:my-14 px-4 sm:px-6 xl:px-0 font-['Roboto',sans-serif]"
    >
      {/* Centered Desktop Content Container (max 1240px, non-stretching on wide screens) */}
      <div className="w-full max-w-[1240px] mx-auto flex flex-col items-center gap-3.5 sm:gap-5">
        {/* Section Heading */}
        <h2 className="w-full text-center text-black text-base sm:text-lg md:text-[20px] font-semibold font-['Roboto',sans-serif] leading-tight">
          Why Experience Live with TixOZA
        </h2>

        {/* Benefits Card Container */}
        <div className="w-full bg-white rounded-2xl border border-slate-200 shadow-[0px_1px_3px_-1px_rgba(15,23,42,0.03),0px_4px_4px_0px_rgba(15,23,42,0.02)] p-4 sm:p-6 md:py-8 md:px-12">
          {/* Responsive 3-Column Grid on all screen sizes */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4 md:gap-8 items-start">
            {BENEFITS.map((benefit, index) => (
              <div
                key={index}
                className="flex flex-col items-center text-center w-full"
              >
                {/* Icon Circle */}
                <div className="size-11 sm:size-14 md:size-16 bg-[#FFD9DC] rounded-full flex justify-center items-center shrink-0">
                  <span className="hidden sm:block">{benefit.icon}</span>
                  <span className="block sm:hidden">{benefit.mobileIcon}</span>
                </div>

                {/* Title */}
                <div className="text-slate-900 text-xs sm:text-sm md:text-base font-semibold font-['Roboto',sans-serif] leading-tight mt-2 sm:mt-3">
                  {benefit.title}
                </div>

                {/* Description */}
                <div className="text-neutral-500 text-[10px] sm:text-xs font-normal font-['Roboto',sans-serif] leading-tight mt-1 max-w-[130px] sm:max-w-none">
                  {benefit.description}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

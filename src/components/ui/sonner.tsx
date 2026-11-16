"use client";

// Site-wide toasts in the organizer flow's design (Figma 32): white card, tinted round icon, top-right, 3 seconds.
import { Toaster as Sonner } from "sonner";
import React from "react";
import { AlertTriangle, Check, Info, Loader2, X } from "lucide-react";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const icon = (className: string, Icon: React.ElementType, spin = false) => (
  <span className={`grid size-8 shrink-0 place-items-center rounded-full ${className}`}>
    <Icon className={`size-4 ${spin ? "animate-spin" : ""}`} strokeWidth={2.25} aria-hidden="true" />
  </span>
);

export const Toaster = ({ toastOptions, ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      position="top-right"
      duration={3000}
      closeButton
      // Clears the sticky website header (60px + 20px gap) on desktop.
      offset={{ top: 84, right: 24 }}
      mobileOffset={{ top: 72, left: 16, right: 16 }}
      className="toaster group"
      icons={{
        success: icon("bg-[#ECFDF5] text-[#059669]", Check),
        error: icon("bg-[#FEF2F2] text-[#DC2626]", X),
        warning: icon("bg-[#FFFBEB] text-[#D97706]", AlertTriangle),
        info: icon("bg-[#EFF6FF] text-[#2563EB]", Info),
        loading: icon("bg-[#F4F4F5] text-[#6C6C6C]", Loader2, true),
      }}
      toastOptions={{
        unstyled: true,
        ...toastOptions,
        classNames: {
          toast:
            "group toast font-['Roboto',sans-serif] flex w-fit min-w-[248px] max-w-[min(380px,calc(100vw-32px))] items-center gap-3 rounded-xl border border-[#F0E2E4] bg-white py-[14px] pl-4 pr-3 text-[#131B2E] shadow-[0_10px_30px_rgba(19,27,46,0.10)] data-[type=success]:border-[#A7F3D0] data-[type=error]:border-[#FECACA] data-[type=warning]:border-[#FDE68A] data-[type=info]:border-[#BFDBFE]",
          content: "flex min-w-0 flex-1 flex-col gap-0.5",
          title: "text-sm font-semibold leading-5 text-[#131B2E]",
          description: "text-[13px] leading-[18px] text-[#6C6C6C]",
          icon: "shrink-0",
          closeButton: "order-last ml-1 grid size-6 shrink-0 cursor-pointer place-items-center rounded-full text-[#6C6C6C] transition-colors hover:bg-[#F4F4F5] hover:text-[#131B2E] [&_svg]:size-4",
          actionButton: "order-last h-8 shrink-0 cursor-pointer rounded-lg bg-[linear-gradient(90deg,#421824_0%,#C73F50_100%)] px-3 text-[13px] font-semibold text-white",
          cancelButton: "order-last h-8 shrink-0 cursor-pointer rounded-lg bg-[#F4F4F5] px-3 text-[13px] font-semibold text-[#131B2E]",
          ...toastOptions?.classNames,
        },
      }}
      {...props}
    />
  );
};

export default Toaster;

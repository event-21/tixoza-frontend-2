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
        success: icon("bg-hex-ecfdf5 text-hex-059669", Check),
        error: icon("bg-hex-fef2f2 text-destructive", X),
        warning: icon("bg-hex-fffbeb text-hex-d97706", AlertTriangle),
        info: icon("bg-hex-eff6ff text-hex-2563eb", Info),
        loading: icon("bg-hex-f4f4f5 text-body", Loader2, true),
      }}
      toastOptions={{
        unstyled: true,
        ...toastOptions,
        classNames: {
          toast:
            "group toast font-['Roboto',sans-serif] flex w-fit min-w-[248px] max-w-[min(380px,calc(100vw-32px))] items-center gap-3 rounded-xl border border-line bg-surface py-[14px] pl-4 pr-3 text-ink shadow-[0_10px_30px_rgba(19,27,46,0.10)] data-[type=success]:border-hex-a7f3d0 data-[type=error]:border-hex-fecaca data-[type=warning]:border-hex-fde68a data-[type=info]:border-hex-bfdbfe",
          content: "flex min-w-0 flex-1 flex-col gap-0.5",
          title: "text-sm font-semibold leading-5 text-ink",
          description: "text-[13px] leading-[18px] text-body",
          icon: "shrink-0",
          closeButton: "order-last ml-1 grid size-6 shrink-0 cursor-pointer place-items-center rounded-full text-body transition-colors hover:bg-hex-f4f4f5 hover:text-ink [&_svg]:size-4",
          actionButton: "order-last h-8 shrink-0 cursor-pointer rounded-lg bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)] px-3 text-[13px] font-semibold text-white",
          cancelButton: "order-last h-8 shrink-0 cursor-pointer rounded-lg bg-hex-f4f4f5 px-3 text-[13px] font-semibold text-ink",
          ...toastOptions?.classNames,
        },
      }}
      {...props}
    />
  );
};

export default Toaster;

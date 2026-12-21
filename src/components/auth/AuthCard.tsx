import React from "react";

/** Centered card for the email-link pages (reset password, verify email). */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[460px] px-4 py-12 sm:py-20 font-['Roboto',sans-serif]">
      <div className="rounded-3xl border border-brand-accent/60 bg-surface px-5 py-7 sm:px-8 shadow-[0_12px_40px_rgba(199,63,80,0.12)]">
        <h1 className="text-center text-2xl font-bold tracking-tight text-foreground">{title}</h1>
        {subtitle && <p className="mt-1.5 text-center text-xs text-neutral-500">{subtitle}</p>}
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

export const primaryButton =
  "flex h-10 w-full items-center justify-center gap-2 rounded-3xl bg-[linear-gradient(97deg,#421824_30%,var(--color-brand-accent)_100%)] text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-70 disabled:cursor-wait cursor-pointer";

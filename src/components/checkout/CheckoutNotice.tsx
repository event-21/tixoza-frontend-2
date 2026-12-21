import React from "react";
import Link from "next/link";

const LINK =
  "inline-flex h-11 items-center rounded-full bg-[linear-gradient(97deg,#421824_0%,var(--color-brand-accent)_100%)] px-6 text-sm font-semibold text-white";

/** Full-page message for an order or selection that can't go ahead. */
export function CheckoutNotice({ title, text, href, label, children }: { title: string; text: string; href: string; label: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center font-['Roboto',sans-serif]">
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">{text}</p>
      <Link href={href} className={`mt-6 ${LINK}`}>
        {label}
      </Link>
      {children}
    </div>
  );
}

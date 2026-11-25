// Shown in place of the page content while the next page loads (route-group loading.tsx). The navbar and footer stay put.
import React from "react";

export function PageLoader({ label = "Loading…", className = "" }: { label?: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={`flex min-h-[60vh] w-full flex-col items-center justify-center gap-4 ${className}`}>
      <span className="relative grid size-14 place-items-center">
        <span className="absolute inset-0 rounded-full border-[3px] border-[#F6DDE2]" />
        <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-brand-accent border-r-brand-accent [animation-duration:0.8s]" />
        <span className="size-2.5 animate-pulse rounded-full bg-brand-deep" />
      </span>
      <span className="text-sm font-medium text-[#6C6C6C]">{label}</span>
    </div>
  );
}

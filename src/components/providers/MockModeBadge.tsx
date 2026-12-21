"use client";

import React from "react";
import { FlaskConical, RotateCcw } from "lucide-react";
import { env } from "@/env";
import { setTokens } from "@/lib/auth/tokens";

/** Visible reminder that the site is running on mock data, with a reset for the mock session. */
export function MockModeBadge() {
  if (!env.NEXT_PUBLIC_API_MOCK) return null;

  const reset = async () => {
    const { resetMockState } = await import("@/lib/api/mock/handler");
    resetMockState();
    setTokens(null);
    window.location.reload();
  };

  return (
    <div className="fixed left-3 bottom-24 lg:bottom-4 z-[60] flex items-center gap-1 rounded-full bg-amber-400 pl-3 pr-1 py-1 text-[11px] font-bold text-amber-950 shadow-lg print:hidden">
      <FlaskConical className="size-3.5" aria-hidden="true" />
      Mock data
      <button
        type="button"
        onClick={reset}
        title="Reset mock data and log out"
        className="ml-1 inline-flex items-center gap-1 rounded-full bg-amber-950/10 dark:bg-[#461901]/10 px-2 py-0.5 hover:bg-amber-950/20 dark:hover:bg-[#461901]/20 cursor-pointer"
      >
        <RotateCcw className="size-3" aria-hidden="true" />
        Reset
      </button>
    </div>
  );
}

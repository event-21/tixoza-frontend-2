import React from "react";
import { DollarSign, RefreshCcw } from "lucide-react";
import { cn } from "@/lib/utils";

/** Refresh arrows with a currency mark in the middle — lucide has no single "refund" glyph. */
export function RefundIcon({ className }: { className?: string }) {
  return (
    <span className={cn("relative grid size-4 shrink-0 place-items-center", className)} aria-hidden="true">
      <RefreshCcw className="absolute inset-0 size-full" />
      <DollarSign className="size-1/2 stroke-[3]" />
    </span>
  );
}

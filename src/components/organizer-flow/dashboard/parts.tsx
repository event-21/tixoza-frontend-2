"use client";

import React from "react";
import { Search } from "lucide-react";
import { cx } from "../ui/kit";
import { controlClass } from "../ui/form";

/** The dashboard toolbars draw search as a 44px field with 10px corners, not the kit's pill. */
export function ToolbarSearch({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={controlClass(false, cx("flex h-11 items-center gap-2.5 px-3.5 focus-within:border-brand-accent", className))}>
      <Search className="size-4 shrink-0 text-hint" aria-hidden="true" />
      <input type="search" {...props} className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-hint" />
    </div>
  );
}

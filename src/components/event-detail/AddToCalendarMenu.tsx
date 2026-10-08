"use client";

import React from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { EventDetail } from "@/data/eventDetails";
import { downloadIcs, googleCalendarUrl } from "@/lib/eventLinks";

interface AddToCalendarMenuProps {
  event: EventDetail;
  /** Classes for the trigger button */
  className?: string;
  /** Show the chevron next to the label */
  chevron?: boolean;
  align?: "left" | "right";
  /** Shorter label shown below `sm` so the trigger fits in tight rows */
  shortLabel?: string;
}

export function AddToCalendarMenu({ event, className, chevron = true, align = "right", shortLabel }: AddToCalendarMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className={className}>
          <CalendarDays className="size-3.5 text-brand-accent" aria-hidden="true" />
          {shortLabel ? (
            <>
              <span className="truncate sm:hidden">{shortLabel}</span>
              <span className="hidden sm:inline">Add to Calendar</span>
            </>
          ) : (
            "Add to Calendar"
          )}
          {chevron && <ChevronDown className="size-3" aria-hidden="true" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-52 rounded-xl border-slate-200 p-1 shadow-lg">
        <DropdownMenuItem
          className="h-9 rounded-lg text-xs"
          onClick={() => window.open(googleCalendarUrl(event), "_blank", "noopener,noreferrer")}
        >
          Google Calendar
        </DropdownMenuItem>
        <DropdownMenuItem className="h-9 rounded-lg text-xs" onClick={() => downloadIcs(event)}>
          Apple / Outlook (.ics)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

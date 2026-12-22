"use client";

import React, { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Palette, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const noop = () => () => {};
/** False during server render and hydration, true after: the saved theme is only known in the browser. */
function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}

type ThemeChoice = "light" | "dark" | "system";

const OPTIONS: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/**
 * "Appearance" row for the settings pages (attendee Settings, organizer Profile & Settings, admin My Profile):
 * Light / Dark / System. The choice is saved in this browser (next-themes, localStorage "theme").
 */
export function AppearanceSettings({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const current: ThemeChoice | null = mounted ? ((theme as ThemeChoice) ?? "system") : null;

  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between", className)}>
      <div className="flex gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-hex-ffd9dd text-brand-accent">
          <Palette className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 id="appearance-title" className="text-base font-semibold leading-5 text-ink">
            Appearance
          </h3>
          <p className="mt-[5px] text-xs leading-4 text-hex-574144">Light or dark look. System follows your device setting.</p>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-labelledby="appearance-title"
        className="ml-[60px] grid w-fit shrink-0 grid-cols-3 gap-1 rounded-full bg-blush p-1 sm:ml-0"
      >
        {OPTIONS.map(({ value, label, icon: Icon }) => {
          const active = current === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(value)}
              className={cn(
                "flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors",
                active ? "bg-brand-accent dark:bg-[#c73f50] text-white shadow-2xs" : "text-body hover:text-brand-accent",
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

"use client";

// Brand-styled replacement for the native <select>: same look on every OS, with keyboard support and a portal popup (never clipped by tables or modals).
import React from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type DropdownOption = { value: string; label: string };

export function Dropdown({
  value,
  onValueChange,
  options,
  placeholder,
  id,
  name,
  disabled,
  invalid,
  icon: Icon,
  className,
  popupClassName,
  align = "start",
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: DropdownOption[];
  /** Shown first as an "empty" choice (value ""), like a native placeholder option. */
  placeholder?: string;
  id?: string;
  name?: string;
  disabled?: boolean;
  invalid?: boolean;
  /** Leading icon inside the trigger. */
  icon?: React.ElementType;
  /** Classes for the trigger: size, border, background, text. */
  className?: string;
  popupClassName?: string;
  align?: "start" | "center" | "end";
  "aria-label"?: string;
  "aria-describedby"?: string;
}) {
  const items = placeholder !== undefined && !options.some((o) => o.value === "") ? [{ value: "", label: placeholder }, ...options] : options;
  const empty = value === "" && placeholder !== undefined;

  return (
    <SelectPrimitive.Root items={items} value={value} onValueChange={(v) => onValueChange(v == null ? "" : String(v))} disabled={disabled} name={name}>
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-invalid={invalid || undefined}
        className={cn(
          "group flex w-full min-w-0 cursor-pointer items-center gap-2 text-left outline-none transition-colors select-none",
          "focus-visible:ring-2 focus-visible:ring-brand-accent/40 disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
      >
        {Icon && <Icon className="size-4 shrink-0 text-brand-accent" aria-hidden="true" />}
        <SelectPrimitive.Value className={cn("min-w-0 flex-1 truncate", empty && "text-hint")} />
        <ChevronDown className="size-4 shrink-0 text-[#6C6C6C] transition-transform duration-150 group-data-[popup-open]:rotate-180" aria-hidden="true" />
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner side="bottom" sideOffset={6} align={align} alignItemWithTrigger={false} className="isolate z-[200] outline-none">
          <SelectPrimitive.Popup
            className={cn(
              "max-h-[min(320px,var(--available-height))] w-[var(--anchor-width)] min-w-[160px] overflow-y-auto overscroll-contain rounded-xl border border-[#F1E4E7] bg-white p-1.5",
              "shadow-[0_18px_40px_-16px_rgba(66,24,36,0.35)] outline-none origin-[var(--transform-origin)]",
              "transition-[opacity,transform] duration-150 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
              popupClassName,
            )}
          >
            <SelectPrimitive.List>
              {items.map((o) => (
                <SelectPrimitive.Item
                  key={o.value}
                  value={o.value}
                  className={cn(
                    "relative flex min-h-9 cursor-pointer items-center gap-2 rounded-lg py-2 pl-3 pr-8 text-sm text-[#2A1218] outline-none select-none",
                    "data-[highlighted]:bg-[#FFF1F2] data-[selected]:font-semibold data-[selected]:text-brand-accent",
                    o.value === "" && placeholder !== undefined && "text-[#6C6C6C]",
                  )}
                >
                  <SelectPrimitive.ItemText className="min-w-0 flex-1 truncate">{o.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="absolute right-2.5 flex items-center">
                    <Check className="size-4 text-brand-accent" aria-hidden="true" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

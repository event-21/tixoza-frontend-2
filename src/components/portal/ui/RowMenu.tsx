"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EllipsisVertical } from "lucide-react";

export interface RowMenuItem {
  label: string;
  onSelect: () => void;
  danger?: boolean;
}

const MENU_WIDTH = 176;

/** Kebab menu. It renders in a portal because the portal's tables clip their overflow. */
export function RowMenu({ label, items, className = "" }: { label: string; items: RowMenuItem[]; className?: string }) {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!position) return;
    const close = () => setPosition(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      button.current?.focus();
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [position]);

  const toggle = () => {
    const box = button.current?.getBoundingClientRect();
    if (position || !box) return setPosition(null);
    const height = items.length * 36 + 8;
    const below = box.bottom + 4;
    setPosition({ top: below + height > window.innerHeight ? Math.max(8, box.top - height - 4) : below, left: Math.max(8, box.right - MENU_WIDTH) });
  };

  return (
    <>
      <button ref={button} type="button" onClick={toggle} aria-label={label} aria-haspopup="menu" aria-expanded={!!position} className={`grid place-items-center text-zinc-700 hover:text-brand-accent cursor-pointer ${className}`}>
        <EllipsisVertical className="size-4" />
      </button>
      {position &&
        createPortal(
          <>
            <div className="fixed inset-0 z-[90]" onClick={() => setPosition(null)} aria-hidden />
            <div role="menu" className="fixed z-[91] rounded-lg border border-zinc-200 bg-white p-1 font-['Roboto',sans-serif] shadow-lg" style={{ ...position, width: MENU_WIDTH }}>
              {items.map((item) => (
                <button
                  key={item.label}
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setPosition(null);
                    item.onSelect();
                  }}
                  className={`flex h-9 w-full items-center rounded-md px-2.5 text-left text-[13px] cursor-pointer ${item.danger ? "text-[#BA1A1A] hover:bg-red-50" : "text-zinc-700 hover:bg-[#FFF1F2] hover:text-brand-accent"}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </>,
          document.body,
        )}
    </>
  );
}

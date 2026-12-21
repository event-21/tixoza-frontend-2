"use client";

import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button, cx, type ButtonVariant } from "./kit";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const ICON_TONE = {
  red: "bg-hex-fef2f2 text-destructive",
  pink: "bg-blush text-brand-accent",
  amber: "bg-hex-fffbeb text-hex-d97706",
  green: "bg-hex-ecfdf5 text-hex-059669",
  blue: "bg-hex-eff6ff text-hex-2563eb",
} as const;

/**
 * Centered dialog: dark backdrop, icon circle and title in the header, tinted footer. Closes on ✕, Esc and backdrop
 * click (unless `busy`), keeps Tab inside, and gives focus back to the opener.
 */
export function Modal({
  title,
  subtitle,
  icon: Icon,
  tone = "pink",
  width = 460,
  onClose,
  busy,
  footer,
  headerExtra,
  headerAside,
  children,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ElementType;
  tone?: keyof typeof ICON_TONE;
  width?: number;
  onClose: () => void;
  /** While a request runs the dialog can't be dismissed. */
  busy?: boolean;
  footer?: React.ReactNode;
  /** Rendered next to the title (badges) */
  headerExtra?: React.ReactNode;
  /** Rendered at the right end of the header, before ✕ (the order status badge in Order Details) */
  headerAside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const close = () => !busy && onClose();

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // On touch screens focusing an input pops the keyboard over half the dialog, so focus the dialog itself there.
    const touch = window.matchMedia("(pointer: coarse)").matches;
    ((touch ? null : panel.current?.querySelector<HTMLElement>("input,select,textarea")) ?? panel.current)?.focus({ preventScroll: touch });
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);

  // iOS keeps fixed elements on the full screen when the keyboard opens and pans the page to show the input, which
  // pushes the dialog's header off the top. Fit the overlay to the visible area instead so it scrolls inside it.
  useEffect(() => {
    const vv = window.visualViewport;
    const el = overlay.current;
    if (!vv || !el) return;
    const fit = () => {
      el.style.top = `${vv.offsetTop}px`;
      el.style.height = `${vv.height}px`;
      el.style.bottom = "auto";
    };
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
    }
    if (e.key !== "Tab" || !panel.current) return;
    const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    // The dialog never grows past the visible area: header and footer stay put and only the body scrolls, so nothing
    // ends up above the screen or under the phone keyboard.
    <div ref={overlay} className="fixed inset-0 z-[100] flex items-center justify-center overscroll-contain bg-black/45 p-4 font-['Roboto',sans-serif] sm:p-8" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="flex max-h-full w-full flex-col overflow-hidden rounded-[20px] bg-surface shadow-[0_24px_60px_rgba(0,0,0,0.18)] outline-none"
        style={{ maxWidth: width }}
      >
        <header className="flex shrink-0 items-center gap-3.5 border-b border-hex-eeeeee px-6 py-5">
          {Icon && (
            <span className={cx("grid size-10 shrink-0 place-items-center rounded-full", ICON_TONE[tone])}>
              <Icon className="size-5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={titleId} className="text-[19px] font-bold leading-6 text-ink">
                {title}
              </h2>
              {headerExtra}
            </div>
            {subtitle && <p className="mt-0.5 text-[13px] text-body">{subtitle}</p>}
          </div>
          {headerAside}
          <button type="button" onClick={close} disabled={busy} aria-label="Close" className="grid size-8 shrink-0 place-items-center rounded-full bg-hex-f4f4f5 text-body transition-colors hover:text-ink disabled:opacity-50 cursor-pointer">
            <X className="size-4" />
          </button>
        </header>
        {children && <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5 text-sm leading-6 text-body">{children}</div>}
        {footer && <footer className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-hex-eeeeee bg-page px-6 py-4">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Yes/no dialog for one action. `onConfirm` may return a promise: the dialog shows a spinner, stays open on failure
 * (show the error via `error`) and is closed by the caller on success.
 */
export function ConfirmDialog({
  title,
  icon,
  tone = "red",
  confirmLabel,
  confirmVariant = "danger",
  onConfirm,
  onClose,
  busy,
  disabled,
  error,
  width = 460,
  children,
}: {
  title: React.ReactNode;
  icon: React.ElementType;
  tone?: "red" | "pink" | "amber" | "green" | "blue";
  confirmLabel: string;
  confirmVariant?: ButtonVariant;
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
  disabled?: boolean;
  error?: string | null;
  width?: number;
  children?: React.ReactNode;
}) {
  return (
    <Modal
      title={title}
      icon={icon}
      tone={tone}
      width={width}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm} loading={busy} disabled={disabled}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {children}
        {error && (
          <p role="alert" className="rounded-lg bg-hex-fef2f2 px-3.5 py-2.5 text-[13px] font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

/** Event summary inside destructive dialogs: gradient thumb (or poster), title, "Dec 20, 2026 · Vadodara". */
export function EventMiniCard({ title, meta, image }: { title: string; meta: string; image?: string | null }) {
  return (
    <div className="flex items-center gap-3.5 rounded-xl border border-line bg-page p-3">
      {image ? (
        <img src={image} alt="" className="h-9 w-16 shrink-0 rounded-md object-cover" />
      ) : (
        <span className="h-9 w-16 shrink-0 rounded-md bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)]" aria-hidden="true" />
      )}
      <div className="min-w-0">
        <div className="truncate text-[15px] font-bold text-ink">{title}</div>
        <div className="text-[13px] text-body">{meta}</div>
      </div>
    </div>
  );
}

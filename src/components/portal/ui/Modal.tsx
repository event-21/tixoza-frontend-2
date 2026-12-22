"use client";

import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Dropdown } from "@/components/ui/Dropdown";

export type ModalTone = "rose" | "red" | "green" | "amber";

const TONE: Record<ModalTone, string> = {
  rose: "bg-blush text-brand-accent",
  red: "bg-hex-ffe4e6 text-primary-dark",
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
};

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

interface ModalProps {
  title: string;
  subtitle?: string;
  icon: React.ElementType;
  tone?: ModalTone;
  width: number;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}

/** Closes on ✕, Esc and overlay click; keeps Tab inside and returns focus to the opener. */
export function Modal({ title, subtitle, icon: Icon, tone = "rose", width, onClose, children, footer }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (panel.current?.querySelector<HTMLElement>("input,select,textarea") ?? panel.current)?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus?.();
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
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
    <div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-black/50 p-4 font-['Roboto',sans-serif]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="w-full overflow-hidden rounded-lg bg-surface shadow-[0_20px_40px_rgba(0,0,0,0.15)] outline-none"
        style={{ maxWidth: width }}
      >
        <header className="flex items-start gap-3 border-b border-zinc-100 px-6 py-5">
          <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${TONE[tone]}`}>
            <Icon className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-semibold leading-6 text-zinc-900">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-[13px] leading-[18px] text-body">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-zinc-500 hover:text-zinc-900 cursor-pointer">
            <X className="size-5" />
          </button>
        </header>
        <div className="space-y-4 px-6 py-5">{children}</div>
        <footer className="flex flex-wrap justify-end gap-2.5 border-t border-zinc-100 bg-zinc-50 px-6 py-4">{footer}</footer>
      </div>
    </div>,
    document.body,
  );
}

const BUTTON = {
  outline: "border border-zinc-200 bg-surface text-zinc-800 hover:bg-zinc-50",
  primary: "bg-brand-accent dark:bg-[#c73f50] text-white hover:bg-hex-b23546",
  danger: "bg-hex-ba1a1a text-white hover:bg-hex-a11414",
  success: "bg-emerald-700 text-white hover:bg-emerald-800 dark:hover:bg-[#005f46]",
};

export function ModalButton({ variant = "outline", className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON }) {
  return (
    <button
      type="button"
      {...props}
      className={`flex h-10 items-center justify-center gap-1.5 rounded-md px-4 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${BUTTON[variant]} ${className}`}
    />
  );
}

const CONTROL = "w-full rounded-md border border-zinc-200 bg-surface text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-brand-accent disabled:bg-zinc-100 disabled:text-zinc-500";

export function Field({ label, required, hint, className = "", children }: { label: string; required?: boolean; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[13px] font-medium text-zinc-800">
        {label}
        {required && " *"}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-body">{hint}</span>}
    </label>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`h-10 px-3 ${CONTROL} ${props.className ?? ""}`} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={`resize-none px-3 py-2.5 ${CONTROL} ${props.className ?? ""}`} />;
}

export function SelectInput({
  options,
  placeholder,
  value,
  onChange,
  disabled,
  id,
  className,
}: {
  options: string[];
  placeholder?: string;
  value?: string;
  onChange?: (e: { target: { value: string } }) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
}) {
  return (
    <Dropdown
      id={id}
      value={value ?? ""}
      onValueChange={(v) => onChange?.({ target: { value: v } })}
      options={options.map((o) => ({ value: o, label: o }))}
      placeholder={placeholder}
      disabled={disabled}
      className={`h-10 px-3 data-[popup-open]:border-brand-accent ${CONTROL} ${className ?? ""}`}
    />
  );
}

export function StatTile({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-zinc-100 px-3 py-2.5">
      <div className="text-[11px] text-body">{label}</div>
      <div className="text-sm font-bold text-zinc-900">{value}</div>
    </div>
  );
}

"use client";

import React, { useId, useRef, useState } from "react";
import { Info, Search, Upload, X } from "lucide-react";
import { cx } from "./kit";
import { Dropdown } from "@/components/ui/Dropdown";

/** Hairline input look shared by every control; `invalid` switches to the red error border. */
export const controlClass = (invalid?: boolean, className?: string) =>
  cx(
    "w-full rounded-[10px] border bg-white text-sm text-ink outline-none transition-colors placeholder:text-hint disabled:bg-[#F4F4F5] disabled:text-body",
    invalid ? "border-[#DC2626] focus:border-[#DC2626]" : "border-line-neutral focus:border-brand-accent",
    className,
  );

/** Label, control, helper and error. Pass the control as children; `htmlFor` ties the label to it. */
export function Field({
  label,
  required,
  hint,
  info,
  error,
  htmlFor,
  className,
  children,
}: {
  label: React.ReactNode;
  required?: boolean;
  /** Helper text under the control */
  hint?: React.ReactNode;
  /** Tooltip text for the ⓘ icon next to the label */
  info?: string;
  error?: string;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-2 flex items-center gap-1 text-[13px] font-semibold text-ink">
        {label}
        {required && <span className="text-brand-accent">*</span>}
        {info && (
          <span title={info} className="text-hint">
            <Info className="size-3.5" aria-label={info} />
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-body">{hint}</p>
      )}
    </div>
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function Input({ invalid, className, ...props }, ref) {
  return <input ref={ref} aria-invalid={invalid || undefined} {...props} className={controlClass(invalid, cx("h-11 px-3.5", className))} />;
});

/** Input with a fixed prefix ("₹", "+91"). */
export const PrefixInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { prefix: string; invalid?: boolean }>(function PrefixInput(
  { prefix, invalid, className, ...props },
  ref,
) {
  return (
    <div className={controlClass(invalid, cx("flex h-11 items-center gap-2 px-3.5 focus-within:border-brand-accent", className))}>
      <span className="text-sm font-medium text-body">{prefix}</span>
      <input ref={ref} aria-invalid={invalid || undefined} {...props} className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-hint" />
    </div>
  );
});

export function SearchInput({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cx("flex h-10 items-center gap-2 rounded-full border border-line-neutral bg-white px-4 focus-within:border-brand-accent", className)}>
      <Search className="size-4 shrink-0 text-hint" aria-hidden="true" />
      <input type="search" {...props} className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-hint" />
    </div>
  );
}

/** Brand dropdown (custom, not the OS one). `onChange` gets `{ target: { value } }` so it reads like a native select. */
export function Select({
  options,
  invalid,
  placeholder,
  className,
  triggerClassName,
  pill,
  value,
  onChange,
  id,
  name,
  disabled,
  align,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
}: {
  options: { value: string; label: string }[];
  invalid?: boolean;
  placeholder?: string;
  className?: string;
  triggerClassName?: string;
  pill?: boolean;
  value?: string;
  onChange?: (e: { target: { value: string } }) => void;
  id?: string;
  name?: string;
  disabled?: boolean;
  align?: "start" | "center" | "end";
  "aria-label"?: string;
  "aria-describedby"?: string;
}) {
  return (
    <span className={cx("relative block", className)}>
      <Dropdown
        id={id}
        name={name}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        value={value ?? ""}
        onValueChange={(v) => onChange?.({ target: { value: v } })}
        options={options}
        placeholder={placeholder}
        disabled={disabled}
        invalid={invalid}
        align={align}
        className={controlClass(invalid, cx("px-3.5 data-[popup-open]:border-brand-accent", pill ? "h-10 rounded-full" : "h-11", triggerClassName))}
      />
    </span>
  );
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(function Textarea(
  { invalid, className, ...props },
  ref,
) {
  return <textarea ref={ref} rows={5} aria-invalid={invalid || undefined} {...props} className={controlClass(invalid, cx("resize-y px-3.5 py-3 leading-6", className))} />;
});

/** Chips typed in and confirmed with Enter (or comma); Backspace on an empty input removes the last one. */
export function TagInput({
  value,
  onChange,
  placeholder,
  invalid,
  id,
  max = 30,
  maxLength = 50,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  invalid?: boolean;
  id?: string;
  max?: number;
  maxLength?: number;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const tag = draft.trim().replace(/,$/, "").trim();
    if (tag && !value.some((v) => v.toLowerCase() === tag.toLowerCase()) && value.length < max) onChange([...value, tag.slice(0, maxLength)]);
    setDraft("");
  };
  return (
    <div className={controlClass(invalid, "flex min-h-11 flex-wrap items-center gap-2 px-3 py-[7px] focus-within:border-brand-accent")}>
      {value.map((tag) => (
        <span key={tag} className="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-blush px-2.5 text-[12.5px] font-medium text-brand-accent">
          {tag}
          <button type="button" onClick={() => onChange(value.filter((v) => v !== tag))} aria-label={`Remove ${tag}`} className="cursor-pointer">
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={add}
        aria-invalid={invalid || undefined}
        placeholder={value.length >= max ? "" : placeholder}
        className="h-[28px] min-w-[160px] flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-hint"
      />
    </div>
  );
}

/**
 * Dashed drop area. Calls `onFiles` with the picked or dropped files; validation is the caller's job so each use can
 * show its own message.
 */
export function UploadDropzone({
  onFiles,
  accept,
  multiple,
  title,
  subtitle,
  button,
  disabled,
  invalid,
  className,
}: {
  onFiles: (files: File[]) => void;
  accept: string;
  multiple?: boolean;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Optional button label rendered under the text ("Browse Files") */
  button?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!disabled && e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]);
      }}
      onClick={() => !disabled && input.current?.click()}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-describedby={id}
      aria-disabled={disabled || undefined}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !disabled) {
          e.preventDefault();
          input.current?.click();
        }
      }}
      className={cx(
        "flex cursor-pointer flex-col items-center justify-center rounded-xl border-[1.5px] border-dashed px-6 py-8 text-center transition-colors",
        invalid ? "border-[#DC2626] bg-[#FEF2F2]" : over ? "border-brand-accent bg-blush" : "border-[#F2B8C2] bg-page hover:bg-blush",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      <span className="grid size-10 place-items-center rounded-full bg-blush text-brand-accent">
        <Upload className="size-[18px]" aria-hidden="true" />
      </span>
      <div className="mt-3 text-sm font-medium text-ink">{title}</div>
      {subtitle && (
        <div id={id} className="mt-1 text-xs text-body">
          {subtitle}
        </div>
      )}
      {button && <span className="mt-4 inline-flex h-9 items-center rounded-lg border border-brand-accent bg-white px-4 text-[13px] font-semibold text-brand-accent">{button}</span>}
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onFiles([...e.target.files]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/** Selectable card with a radio on the right ("Public" / "Private"). */
export function RadioCard({
  checked,
  onSelect,
  icon: Icon,
  title,
  badge,
  text,
  name,
}: {
  checked: boolean;
  onSelect: () => void;
  icon: React.ElementType;
  title: string;
  badge?: string;
  text: string;
  name: string;
}) {
  return (
    <label className={cx("flex cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-[15px] transition-colors", checked ? "border-brand-accent bg-blush" : "border-line-neutral bg-white hover:bg-page")}>
      <span className="grid size-[38px] shrink-0 place-items-center rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.08)]">
        <Icon className={cx("size-[18px]", checked ? "text-brand-accent" : "text-body")} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm font-semibold text-ink">
          {title}
          {badge && <span className="rounded-full bg-brand-accent px-2 py-0.5 text-[10.5px] font-medium text-white">{badge}</span>}
        </span>
        <span className="mt-0.5 block text-xs text-body">{text}</span>
      </span>
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="size-[18px] shrink-0 cursor-pointer accent-brand-accent" />
    </label>
  );
}

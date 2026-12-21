"use client";

// Pieces shared by the Profile & Settings tabs.
import React, { useState } from "react";
import { Eye, EyeOff, Pencil } from "lucide-react";
import { Button, cx } from "../ui/kit";
import { controlClass } from "../ui/form";

/** White card with the soft pink hairline used by every block on this page. */
export function Panel({ children, className, as: Tag = "section", ...rest }: { children: React.ReactNode; className?: string; as?: "section" | "div" } & React.AriaAttributes) {
  return (
    <Tag {...rest} className={cx("rounded-2xl border border-line bg-surface shadow-[0_4px_20px_rgba(0,0,0,0.04)]", className)}>
      {children}
    </Tag>
  );
}

export function PanelTitle({ title, subtitle, action, id }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode; id?: string }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="text-lg font-bold leading-6 text-ink">
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-[13px] leading-5 text-body">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** "Edit" in the card corner; while editing it turns into Cancel + Save. */
export function EditActions({ editing, saving, onEdit, onCancel, onSave, formId }: { editing: boolean; saving: boolean; onEdit: () => void; onCancel: () => void; onSave?: () => void; formId?: string }) {
  if (!editing)
    return (
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-brand-accent bg-surface px-3.5 text-[13px] font-semibold text-brand-accent transition-colors hover:bg-blush"
      >
        <Pencil className="size-3.5" aria-hidden="true" />
        Edit
      </button>
    );
  return (
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="sm" onClick={onCancel} disabled={saving}>
        Cancel
      </Button>
      <Button size="sm" type={formId ? "submit" : "button"} form={formId} onClick={onSave} loading={saving}>
        Save
      </Button>
    </div>
  );
}

/** Password field with the eye toggle on the right. */
export const PasswordInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function PasswordInput({ invalid, className, ...props }, ref) {
  const [shown, setShown] = useState(false);
  return (
    <div className={controlClass(invalid, cx("flex h-11 items-center gap-2 pl-3.5 pr-2 focus-within:border-brand-accent", className))}>
      <input ref={ref} type={shown ? "text" : "password"} aria-invalid={invalid || undefined} {...props} className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-hint" />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? "Hide password" : "Show password"}
        aria-pressed={shown}
        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-body transition-colors hover:text-ink"
      >
        {shown ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
      </button>
    </div>
  );
});

/** Gradient circle with initials ("A", "MW"). */
export function InitialsAvatar({ text, className }: { text: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx("grid shrink-0 place-items-center rounded-full bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)] font-bold text-white", className)}
    >
      {text}
    </span>
  );
}

/** Drops a key from an errors map as the user edits that field. */
export const without = (errors: Record<string, string>, key: string) => {
  if (!(key in errors)) return errors;
  const next = { ...errors };
  delete next[key];
  return next;
};

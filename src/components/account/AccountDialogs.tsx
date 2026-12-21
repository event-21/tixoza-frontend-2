"use client";

import React, { useState } from "react";
import { Check, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { citySchema, validate } from "@/lib/validation";

export interface Profile {
  name: string;
  email: string;
  city: string;
}

const field = "mt-1.5 h-11 rounded-lg border-slate-200 shadow-none";
const label = "mt-3 block text-xs font-semibold text-slate-900 first:mt-4";
const primary =
  "mt-5 h-11 w-full rounded-full bg-[linear-gradient(97deg,#5a1a2b_0%,var(--color-brand-accent)_100%)] text-sm font-semibold text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-60";

function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mt-2 text-[11px] text-red-600">
      {children}
    </p>
  );
}

const message = (err: unknown) => (err instanceof Error && err.message ? err.message : "Something went wrong. Please try again.");

export function EditProfileDialog({
  open,
  profile,
  onClose,
  onSave,
}: {
  open: boolean;
  profile: Profile;
  onClose: () => void;
  /** Rejects with the server's message (e.g. "Email already in use.") */
  onSave: (p: Profile) => Promise<void>;
}) {
  const [draft, setDraft] = useState(profile);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  // Start each edit from the saved profile.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraft(profile);
      setError(null);
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.name.trim().length < 2) return setError("Enter your full name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) return setError("Enter a valid email address");
    if (draft.city.trim().length < 2) return setError("Enter your city");
    const city = validate(citySchema, draft.city);
    if (!city.ok) return setError(Object.values(city.errors)[0] ?? "Enter a valid city");
    setBusy(true);
    try {
      await onSave({ name: draft.name.trim(), email: draft.email.trim(), city: draft.city.trim() });
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <form onSubmit={submit} noValidate>
        <h2 className="text-base font-semibold text-slate-900">Edit Profile Details</h2>
        <label htmlFor="profile-name" className={label}>
          Full name
        </label>
        <Input id="profile-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={field} autoComplete="name" />
        <label htmlFor="profile-email" className={label}>
          Email address
        </label>
        <Input
          id="profile-email"
          type="email"
          value={draft.email}
          onChange={(e) => setDraft({ ...draft, email: e.target.value })}
          className={field}
          autoComplete="email"
        />
        <label htmlFor="profile-city" className={label}>
          City
        </label>
        <Input id="profile-city" value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} className={field} autoComplete="address-level2" />
        {error && <ErrorText>{error}</ErrorText>}
        <button type="submit" disabled={busy} className={primary}>
          {busy ? "Saving…" : "Save Changes"}
        </button>
      </form>
    </Dialog>
  );
}

export function ChangePasswordDialog({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  /** Rejects with the server's message (e.g. "Wrong password.") */
  onSubmit: (current: string, next: string) => Promise<void>;
}) {
  const empty = { current: "", next: "", confirm: "" };
  const [values, setValues] = useState(empty);
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setValues(empty);
      setError(null);
      setDone(false);
    }
  }

  const rules = [
    { ok: values.next.length >= 8, text: "At least 8 characters" },
    { ok: /[A-Z]/.test(values.next) && /[a-z]/.test(values.next), text: "Upper and lower case letters" },
    { ok: /\d/.test(values.next), text: "At least one number" },
  ];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!values.current) return setError("Enter your current password");
    if (!rules.every((r) => r.ok)) return setError("New password doesn't meet the requirements");
    if (values.next === values.current) return setError("New password must be different from the current one");
    if (values.next !== values.confirm) return setError("Passwords don't match");
    setError(null);
    setBusy(true);
    try {
      await onSubmit(values.current, values.next);
      setDone(true);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  const type = show ? "text" : "password";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      {done ? (
        <div className="py-2 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">Password updated</h2>
          <p className="mt-1.5 text-sm text-slate-500">Other devices were signed out. Use your new password the next time you sign in there.</p>
          <button type="button" onClick={onClose} className={primary}>
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <h2 className="text-base font-semibold text-slate-900">Change Password</h2>
          <p className="mt-1 text-xs text-slate-500">You&apos;ll stay signed in on this device.</p>
          <label htmlFor="pw-current" className={label}>
            Current password
          </label>
          <Input
            id="pw-current"
            type={type}
            value={values.current}
            onChange={(e) => setValues({ ...values, current: e.target.value })}
            className={field}
            autoComplete="current-password"
          />
          <label htmlFor="pw-new" className={label}>
            New password
          </label>
          <div className="relative">
            <Input
              id="pw-new"
              type={type}
              value={values.next}
              onChange={(e) => setValues({ ...values, next: e.target.value })}
              className={`${field} pr-10`}
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Hide passwords" : "Show passwords"}
              className="absolute right-3 top-1/2 mt-[3px] -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <ul className="mt-2 space-y-1">
            {rules.map((r) => (
              <li key={r.text} className={`flex items-center gap-1.5 text-[11px] ${r.ok ? "text-emerald-700" : "text-slate-500"}`}>
                <Check className={`size-3 ${r.ok ? "opacity-100" : "opacity-30"}`} aria-hidden="true" />
                {r.text}
              </li>
            ))}
          </ul>
          <label htmlFor="pw-confirm" className={label}>
            Confirm new password
          </label>
          <Input
            id="pw-confirm"
            type={type}
            value={values.confirm}
            onChange={(e) => setValues({ ...values, confirm: e.target.value })}
            className={field}
            autoComplete="new-password"
          />
          {error && <ErrorText>{error}</ErrorText>}
          <button type="submit" disabled={busy} className={primary}>
            {busy ? "Updating…" : "Update Password"}
          </button>
        </form>
      )}
    </Dialog>
  );
}

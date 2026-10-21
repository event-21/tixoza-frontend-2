"use client";

import React, { useState } from "react";
import { Check, CheckCircle2, Eye, EyeOff, TriangleAlert } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export interface Profile {
  name: string;
  email: string;
  city: string;
}

const field = "mt-1.5 h-11 rounded-lg border-slate-200 shadow-none";
const label = "mt-3 block text-xs font-semibold text-slate-900 first:mt-4";
const primary =
  "mt-5 h-11 w-full rounded-full bg-[linear-gradient(97deg,#5a1a2b_0%,#C73F50_100%)] text-sm font-semibold text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-60";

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
    if (draft.name.trim().length < 2) return setError("Enter your full name as on your photo ID");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) return setError("Enter a valid email address");
    if (draft.city.trim().length < 2) return setError("Enter your city");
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
        <p className="mt-1 text-xs text-slate-500">Your legal name must match the photo ID you carry to venues.</p>
        <label htmlFor="profile-name" className={label}>
          Legal name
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

export function DeleteAccountDialog({ open, phone, onClose }: { open: boolean; phone: string; onClose: () => void }) {
  const [step, setStep] = useState<"confirm" | "otp" | "done">("confirm");
  const [agreed, setAgreed] = useState(false);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setStep("confirm");
      setAgreed(false);
      setOtp("");
      setError(null);
    }
  }

  // Keep the country code and last two digits visible: +91 ••••• •••10
  const masked = `${phone.slice(0, 4)}${phone.slice(4, -2).replace(/\d/g, "•")}${phone.slice(-2)}`;

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) return setError("Enter the 6-digit code sent to your phone");
    setError(null);
    // Placeholder: the account API will verify the OTP and schedule deletion.
    setStep("done");
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      {step === "confirm" && (
        <div>
          <span className="grid size-10 place-items-center rounded-lg bg-red-50 text-red-700">
            <TriangleAlert className="size-5" aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-base font-semibold text-red-700">Delete your TixOZA account?</h2>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600">
            <li>Saved passes, booking history and invoices will be erased.</li>
            <li>Active tickets are invalidated without a refund.</li>
            <li>This cannot be undone.</li>
          </ul>
          <label className="mt-4 flex items-start gap-2 text-xs text-slate-800 cursor-pointer">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-4 accent-red-700" />I
            understand that my account and active tickets will be permanently deleted.
          </label>
          <button
            type="button"
            disabled={!agreed}
            onClick={() => setStep("otp")}
            className="mt-5 h-11 w-full rounded-full bg-red-700 text-sm font-semibold text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            Send OTP to {masked}
          </button>
        </div>
      )}
      {step === "otp" && (
        <form onSubmit={verify} noValidate>
          <h2 className="text-base font-semibold text-slate-900">Enter verification code</h2>
          <p className="mt-1 text-xs text-slate-500">We sent a 6-digit code to {masked}.</p>
          <label htmlFor="delete-otp" className="sr-only">
            Verification code
          </label>
          <Input
            id="delete-otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            className={`${field} mt-4 text-center text-lg tracking-[0.5em]`}
            autoFocus
          />
          {error && <ErrorText>{error}</ErrorText>}
          <button type="submit" className="mt-5 h-11 w-full rounded-full bg-red-700 text-sm font-semibold text-white cursor-pointer">
            Confirm Deletion
          </button>
          <button type="button" onClick={() => setStep("confirm")} className="mt-2 h-9 w-full text-xs text-slate-600 hover:text-slate-900 cursor-pointer">
            Back
          </button>
        </form>
      )}
      {step === "done" && (
        <div className="py-2 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-red-50 text-red-700">
            <CheckCircle2 className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">Deletion request received</h2>
          <p className="mt-1.5 text-sm text-slate-500">We&apos;ve emailed a confirmation. Your account will be removed once the request is processed.</p>
          <button type="button" onClick={onClose} className={primary}>
            Close
          </button>
        </div>
      )}
    </Dialog>
  );
}

const PROTOCOL = [
  "Gates open 3 hours before the first ball; arrive early for security screening.",
  "Carry the photo ID matching the attendee name on your pass.",
  "Bags larger than A4, power banks, outside food and flags with poles are not allowed.",
  "Keep your QR pass ready; it refreshes every 15 seconds so screenshots won't scan.",
  "Re-entry is not permitted once your pass has been scanned.",
];

export function GateProtocolDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <h2 className="text-base font-semibold text-slate-900">Narendra Modi Stadium Gate Protocol</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs leading-5 text-slate-600">
        {PROTOCOL.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ol>
      <button type="button" onClick={onClose} className={primary}>
        Got it
      </button>
    </Dialog>
  );
}

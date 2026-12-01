"use client";

// Figma 20: "Account Settings" → change password, or email a reset link.
import React, { useState } from "react";
import { toast } from "sonner";
import { Lock, Mail } from "lucide-react";
import { errorText, passwordFormSchema, useChangePassword, useRequestPasswordReset } from "@/lib/organizer-flow/profile";
import { apiFieldErrors } from "@/lib/api/client";
import { ValidationError, validate } from "@/lib/validation";
import { useCurrentUser } from "@/lib/session";
import { Button } from "../ui/kit";
import { Field } from "../ui/form";
import { ConfirmDialog } from "../ui/modal";
import { Panel, PanelTitle, PasswordInput, without } from "./parts";
import { DeviceSessions } from "./DeviceSessions";

type Key = "current" | "next" | "confirm";
const EMPTY: Record<Key, string> = { current: "", next: "", confirm: "" };

export function SettingsTab() {
  return (
    <Panel className="p-6">
      <PanelTitle title="Account Settings" subtitle="Manage your account preferences and security" />
      <ChangePassword />
      <DeviceSessions />
    </Panel>
  );
}

function ChangePassword() {
  const change = useChangePassword();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [resetOpen, setResetOpen] = useState(false);

  const set = (key: Key, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((current) => without(current, key));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (change.isPending) return;
    const form = validate(passwordFormSchema, values);
    setErrors(form.errors);
    if (!form.ok) return;
    change.mutate(
      { current: form.data.current, next: form.data.next },
      {
        onSuccess: () => {
          setValues(EMPTY);
          toast.success("Password changed");
        },
        onError: (err) => {
          // 400 bodies name the API's fields; map them onto this form's.
          const api = err instanceof ValidationError ? err.fields : apiFieldErrors(err);
          const mapped: Record<string, string> = {};
          if (api.old_password) mapped.current = api.old_password;
          if (api.new_password) mapped.next = api.new_password;
          setErrors(mapped);
          if (!mapped.current && !mapped.next) toast.error(errorText(err));
        },
      },
    );
  };

  return (
    <div className="mt-[13px] rounded-xl border border-line p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blush text-brand-accent">
          <Lock className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-base font-bold leading-[22px] text-ink">Security · Change Password</h3>
          <p className="text-[13px] leading-5 text-body">Use at least 8 characters with a number and a symbol.</p>
        </div>
      </div>
      <form onSubmit={submit} noValidate className="mt-[18px] max-w-[520px] space-y-5 [&_label]:mb-px [&_label]:leading-4">
        <Field label="Current Password" htmlFor="pw-current" error={errors.current}>
          <PasswordInput id="pw-current" value={values.current} onChange={(e) => set("current", e.target.value)} invalid={!!errors.current} autoComplete="current-password" maxLength={128} />
        </Field>
        <Field label="New Password" htmlFor="pw-new" error={errors.next}>
          <PasswordInput id="pw-new" value={values.next} onChange={(e) => set("next", e.target.value)} invalid={!!errors.next} autoComplete="new-password" maxLength={128} />
        </Field>
        <Field label="Confirm New Password" htmlFor="pw-confirm" error={errors.confirm}>
          <PasswordInput id="pw-confirm" value={values.confirm} onChange={(e) => set("confirm", e.target.value)} invalid={!!errors.confirm} autoComplete="new-password" maxLength={128} />
        </Field>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-[1px]">
          <Button type="submit" loading={change.isPending} className="px-[18px]">
            Change Password
          </Button>
          <button type="button" onClick={() => setResetOpen(true)} className="cursor-pointer text-sm font-semibold text-brand-accent hover:underline">
            Reset Password / Forgot Old Password
          </button>
        </div>
      </form>
      {resetOpen && <ResetPasswordDialog onClose={() => setResetOpen(false)} />}
    </div>
  );
}

function ResetPasswordDialog({ onClose }: { onClose: () => void }) {
  const email = useCurrentUser().data?.email ?? "";
  const reset = useRequestPasswordReset();
  const [error, setError] = useState<string | null>(null);
  const send = () => {
    if (!email || reset.isPending) return;
    setError(null);
    reset.mutate(email, {
      onSuccess: () => {
        toast.success(`Reset link sent to ${email}`);
        onClose();
      },
      onError: (err) => setError(errorText(err)),
    });
  };
  return (
    <ConfirmDialog
      title="Send a password reset link?"
      icon={Mail}
      tone="pink"
      confirmLabel="Send Reset Link"
      confirmVariant="primary"
      onConfirm={send}
      onClose={onClose}
      busy={reset.isPending}
      disabled={!email}
      error={error}
    >
      <p>
        We&apos;ll email a link to <span className="font-semibold text-ink">{email || "your account email"}</span>. Open it to choose a new password.
      </p>
    </ConfirmDialog>
  );
}

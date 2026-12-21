"use client";

// Settings tab: "Security & Login" like the attendee account page → password (change it, or email a reset link) and
// the devices signed in to the account.
import React, { useState } from "react";
import { toast } from "sonner";
import { Mail, RectangleEllipsis, RotateCcwKey } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { errorText, passwordFormSchema, useChangePassword, useRequestPasswordReset } from "@/lib/organizer-flow/profile";
import { apiFieldErrors } from "@/lib/api/client";
import { ValidationError, validate } from "@/lib/validation";
import { ME_QUERY_KEY, useCurrentUser } from "@/lib/session";
import { Button } from "../ui/kit";
import { Field } from "../ui/form";
import { ConfirmDialog } from "../ui/modal";
import { Panel, PanelTitle, PasswordInput, without } from "./parts";
import { DeviceSessions } from "./DeviceSessions";
import { AppearanceSettings } from "@/components/ui/AppearanceSettings";

type Key = "current" | "next" | "confirm";
const EMPTY: Record<Key, string> = { current: "", next: "", confirm: "" };

const fullDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

/** Same "Security & Login" block as the attendee account page: password status, then signed-in devices. */
export function SettingsTab() {
  const user = useCurrentUser().data;
  const [changing, setChanging] = useState(false);
  const changedAt = user?.password_changed_at;

  return (
    <div className="space-y-4 sm:space-y-6">
      <Panel className="p-4 sm:p-6" aria-labelledby="security-title">
        <PanelTitle
          id="security-title"
          title={
            <span className="flex items-center gap-2">
              <RotateCcwKey className="size-5 text-brand-accent" aria-hidden="true" />
              Security &amp; Login
            </span>
          }
          subtitle="Manage your authentication credentials and monitor active sessions across web browsers and mobile apps."
        />

        <div className="mt-[18px] rounded-xl bg-blush px-4 py-4">
          <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface text-brand-accent">
              <RectangleEllipsis className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold leading-5 text-ink">Password</p>
              <p className="mt-0.5 text-[13px] leading-5 text-body">{changedAt ? `Last updated ${fullDate(changedAt)}` : "Never changed"} (••••••••••••)</p>
            </div>
            <button
              type="button"
              onClick={() => setChanging((v) => !v)}
              aria-expanded={changing}
              aria-controls="change-password"
              className="h-9 w-full cursor-pointer rounded-full bg-surface px-4 text-[13px] font-semibold text-brand-accent shadow-2xs transition hover:bg-rose-50 sm:w-auto"
            >
              {changing ? "Cancel" : "Change Password"}
            </button>
          </div>
          {changing && <ChangePassword onDone={() => setChanging(false)} />}
        </div>

        <DeviceSessions />
      </Panel>

      <Panel className="p-4 sm:p-6" aria-labelledby="appearance-title">
        <AppearanceSettings />
      </Panel>
    </div>
  );
}

function ChangePassword({ onDone }: { onDone: () => void }) {
  const change = useChangePassword();
  const queryClient = useQueryClient();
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
          // Refreshes "Last updated" in the row above.
          queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
          onDone();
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
    <div id="change-password" className="mt-4 rounded-xl bg-surface p-4 sm:p-5">
      <p className="text-[13px] leading-5 text-body">Use at least 8 characters with a number and a symbol.</p>
      <form onSubmit={submit} noValidate className="mt-4 max-w-[520px] space-y-5 [&_label]:mb-px [&_label]:leading-4">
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

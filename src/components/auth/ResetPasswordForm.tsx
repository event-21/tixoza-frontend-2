"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { confirmPasswordReset } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { AuthCard, primaryButton } from "./AuthCard";

const field =
  "h-10 w-full rounded-md bg-brand-pink px-3.5 text-xs text-neutral-800 placeholder-neutral-500 outline-none focus:ring-1 focus:ring-brand-accent";

/** `uid` and `token` come from the link in the reset email. */
export function ResetPasswordForm({ uid, token }: { uid: string; token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!uid || !token) {
    return (
      <AuthCard title="Invalid reset link" subtitle="This link is incomplete. Request a new one from the login screen.">
        <Link href="/" className={primaryButton}>Go to Home</Link>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard title="Password updated">
        <p className="flex items-center justify-center gap-2 text-sm text-slate-600">
          <CheckCircle2 className="size-5 text-emerald-600" aria-hidden="true" />
          You can now log in with your new password.
        </p>
        <Link href="/" className={`${primaryButton} mt-5`}>Go to Home</Link>
      </AuthCard>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await confirmPasswordReset(uid, token, password);
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard title="Set a new password" subtitle="Choose a password you haven't used before.">
      <form onSubmit={submit} className="space-y-3.5">
        <div className="space-y-1">
          <label htmlFor="new-password" className="block text-sm font-medium text-foreground">New Password</label>
          <input
            id="new-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={field}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="confirm-password" className="block text-sm font-medium text-foreground">Confirm Password</label>
          <input
            id="confirm-password"
            type="password"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={field}
          />
        </div>
        {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          Update password
        </button>
      </form>
    </AuthCard>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { LoginModal } from "@/components/ui/LoginModal";
import { confirmEmail } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { AuthCard, primaryButton } from "./AuthCard";

type State = { kind: "checking" } | { kind: "verified" } | { kind: "failed"; message: string };

/** Confirms the `uid`/`token` from the verification email once, on arrival. */
export function VerifyEmail({ uid, token }: { uid: string; token: string }) {
  const [state, setState] = useState<State>(
    uid && token ? { kind: "checking" } : { kind: "failed", message: "This verification link is incomplete." },
  );
  const [loginOpen, setLoginOpen] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    // Tokens are single-use; Strict Mode's double effect must not send it twice.
    if (!uid || !token || started.current) return;
    started.current = true;
    confirmEmail(uid, token)
      .then(() => setState({ kind: "verified" }))
      .catch((err) =>
        setState({
          kind: "failed",
          message: err instanceof ApiError ? err.message : "Something went wrong. Please try again.",
        }),
      );
  }, [uid, token]);

  return (
    <AuthCard title={state.kind === "verified" ? "Email verified" : state.kind === "failed" ? "Verification failed" : "Verifying your email"}>
      <div className="flex flex-col items-center text-center" aria-live="polite">
        {state.kind === "checking" && <Loader2 className="size-8 animate-spin text-brand-accent" aria-hidden="true" />}
        {state.kind === "verified" && (
          <>
            <CheckCircle2 className="size-10 text-emerald-600" aria-hidden="true" />
            <p className="mt-3 text-sm text-slate-600">Your account is active. Log in to book tickets.</p>
          </>
        )}
        {state.kind === "failed" && (
          <>
            <XCircle className="size-10 text-red-500" aria-hidden="true" />
            <p className="mt-3 text-sm text-slate-600">{state.message}</p>
            <p className="mt-1 text-xs text-slate-500">You can request a new link from the login screen.</p>
          </>
        )}
        {state.kind !== "checking" && (
          <button type="button" onClick={() => setLoginOpen(true)} className={`${primaryButton} mt-5`}>
            Log in
          </button>
        )}
      </div>
      <LoginModal isOpen={loginOpen} initialMode="login" onClose={() => setLoginOpen(false)} />
    </AuthCard>
  );
}

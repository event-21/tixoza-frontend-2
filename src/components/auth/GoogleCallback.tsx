"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { LoginModal } from "@/components/ui/LoginModal";
import { exchangeGoogleCode, getMe, takeGoogleIntent } from "@/lib/api/auth";
import { onboardOrganizer } from "@/lib/api/organizers";
import { homeFor, isOrganizer, ORGANIZER_DASHBOARD, ORGANIZER_ONBOARD, ORGANIZER_PROFILE } from "@/lib/organizer";
import { ME_QUERY_KEY } from "@/lib/session";
import { onboardSchema } from "@/lib/validation";
import { startNavigationProgress } from "@/components/layouts/NavigationProgress";
import { AuthCard, primaryButton } from "./AuthCard";

/** ?error= values the backend (or Google) sends back. Anything else gets the generic message. */
const MESSAGES: Record<string, string> = {
  access_denied: "Sign-in was cancelled.",
  invalid_state: "Your sign-in expired. Please try again.",
  token_exchange_failed: "Could not reach Google. Please try again.",
  no_email: "Your Google account did not share an email.",
  config_error: "Google sign-in is unavailable right now.",
};
const GENERIC = "Something went wrong. Please try again.";

/**
 * /auth/google/callback: the backend sends every Google sign-in here with ?code= (success) or ?error= (failure).
 * The code is single use and lives 60 seconds, so it is cleared from the address bar first and exchanged exactly once.
 */
export function GoogleCallback() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    // Strict Mode runs effects twice; a second exchange would spend a used code and fail.
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.search);
    const err = params.get("error");
    const code = params.get("code");
    // Keep the code out of the address bar, history and anything that reads the URL later.
    window.history.replaceState(null, "", window.location.pathname);

    const intent = takeGoogleIntent();
    const go = (path: string) => {
      startNavigationProgress(path);
      router.replace(path);
    };

    (async () => {
      // Check error first, then code (the backend's contract).
      if (err) return setError(MESSAGES[err] ?? GENERIC);
      if (!code) return setError(GENERIC);
      try {
        // Same clean-up as a password login: drop the previous person's data before the new session's fetches.
        queryClient.removeQueries({ queryKey: ["attendee"] });
        queryClient.removeQueries({ queryKey: ME_QUERY_KEY });
        const { created } = await exchangeGoogleCode(code);
        queryClient.invalidateQueries({ queryKey: ["events"] });
        const me = await queryClient.fetchQuery({ queryKey: ME_QUERY_KEY, queryFn: getMe }).catch(() => null);
        toast.success(created ? "Welcome to TixOza" : "Logged in successfully");

        if (isOrganizer(me)) return go(homeFor(me));
        if (me && intent?.organizer) {
          // Chose Organizer on the sign-up form before going to Google: create the organizer profile now.
          const org = onboardSchema.safeParse({ organization_name: intent.organizationName ?? "" });
          if (!org.success) return go(ORGANIZER_ONBOARD);
          try {
            await onboardOrganizer({ organization_name: org.data.organization_name });
            await queryClient.invalidateQueries({ queryKey: ["organizer"] });
            const fresh = await queryClient.fetchQuery({ queryKey: ME_QUERY_KEY, queryFn: getMe, staleTime: 0 }).catch(() => null);
            toast.success(`Organizer profile created for ${org.data.organization_name}`);
            return go(isOrganizer(fresh) ? ORGANIZER_PROFILE : ORGANIZER_DASHBOARD);
          } catch {
            toast.error("Couldn't create the organizer profile. Please finish it here.");
            return go(ORGANIZER_ONBOARD);
          }
        }
        if (me?.signup_role === "organizer") return go(ORGANIZER_ONBOARD);
        go(intent?.returnTo ?? "/");
      } catch {
        // A used or expired code can't be retried: the person starts sign-in again.
        setError(GENERIC);
      }
    })();
  }, [router, queryClient]);

  return (
    <AuthCard title={error ? "Google sign-in failed" : "Signing you in"}>
      <div className="flex flex-col items-center text-center" aria-live="polite">
        {error ? (
          <>
            <XCircle className="size-10 text-red-500" aria-hidden="true" />
            <p className="mt-3 text-sm text-slate-600">{error}</p>
            <button type="button" onClick={() => setLoginOpen(true)} className={`${primaryButton} mt-5`}>
              Back to log in
            </button>
          </>
        ) : (
          <>
            <Loader2 className="size-8 animate-spin text-brand-accent" aria-hidden="true" />
            <p className="mt-3 text-sm text-slate-600">Finishing Google sign-in…</p>
          </>
        )}
      </div>
      <LoginModal isOpen={loginOpen} initialMode="login" onClose={() => setLoginOpen(false)} />
    </AuthCard>
  );
}

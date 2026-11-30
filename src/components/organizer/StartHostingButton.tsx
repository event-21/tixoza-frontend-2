"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Store } from "lucide-react";
import { useOnboardForm } from "@/components/organizer/OnboardFields";
import { Field, Modal, ModalButton, TextInput } from "@/components/portal/ui/Modal";
import { getMe } from "@/lib/api/auth";
import { requestLogin } from "@/lib/loginPrompt";
import { isOrganizer, ORGANIZER_DASHBOARD, ORGANIZER_NEW_EVENT, ORGANIZER_PROFILE } from "@/lib/organizer";
import { ME_QUERY_KEY, useAuthStatus, useCurrentUser } from "@/lib/session";
import { startNavigationProgress } from "@/components/layouts/NavigationProgress";

function BecomeOrganizerModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [waitingForRole, setWaitingForRole] = useState(false);
  const form = useOnboardForm(async () => {
    // The role may only change after a backend step, so the fresh profile decides where to go next.
    const me = await queryClient.fetchQuery({ queryKey: ME_QUERY_KEY, queryFn: getMe, staleTime: 0 }).catch(() => null);
    if (isOrganizer(me)) {
      startNavigationProgress(ORGANIZER_PROFILE);
      router.push(ORGANIZER_PROFILE);
    }
    else setWaitingForRole(true);
  });

  if (waitingForRole) {
    return (
      <Modal title="Your organizer profile is created" icon={Store} tone="green" width={460} onClose={onClose} footer={<ModalButton onClick={onClose}>Close</ModalButton>}>
        <p className="text-[13px] leading-5 text-[#6C6C6C]">Your account hasn&apos;t switched to organizer yet. Sign out and sign back in to open the organizer portal.</p>
      </Modal>
    );
  }

  return (
    <Modal
      title="Become an organizer"
      subtitle="Name your organization. You can add details, KYC documents and a payout account next."
      icon={Store}
      width={460}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="primary" disabled={form.pending} onClick={form.submit}>
            {form.pending ? "Creating..." : "Create Organizer Profile"}
          </ModalButton>
        </>
      }
    >
      <Field label="Organization name" required>
        <TextInput value={form.name} onChange={(e) => form.setName(e.target.value)} maxLength={200} aria-invalid={!!form.error} />
      </Field>
      {form.error && (
        <p role="alert" className="text-[13px] text-[#BA1A1A]">
          {form.error}
        </p>
      )}
    </Modal>
  );
}

const subscribeNothing = () => () => {};

/**
 * Signed out: login. Attendee: onboarding. Organizer or admin: straight to the portal.
 * With a `label`, organizers keep that label and go to the event builder instead of the dashboard.
 */
export function StartHostingButton({ className, label, autoOpen = false }: { className: string; label?: string; autoOpen?: boolean }) {
  const status = useAuthStatus();
  const me = useCurrentUser();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  // The server can't know the session, so the first client render must match its HTML: react to the profile only
  // after hydration.
  const hydrated = useSyncExternalStore(subscribeNothing, () => true, () => false);

  if (hydrated && isOrganizer(me.data)) {
    return (
      <Link href={label ? ORGANIZER_NEW_EVENT : ORGANIZER_DASHBOARD} className={className}>
        {label ?? "Go to Dashboard"} <ArrowRight className="size-4" />
      </Link>
    );
  }

  // ORGANIZER_ONBOARD (?onboard=1, after signing up as an organizer) opens the form straight away for an attendee.
  // Read from the address directly (after hydration): useSearchParams would need a Suspense boundary on every page
  // that shows this button.
  const onboardRequested = hydrated && new URLSearchParams(window.location.search).get("onboard") === "1";
  const autoOpened = autoOpen && onboardRequested && !dismissed && status === "signed-in" && !!me.data;
  const close = () => {
    setOpen(false);
    if (autoOpened) {
      setDismissed(true);
      router.replace(ORGANIZER_DASHBOARD, { scroll: false });
    }
  };

  return (
    <>
      <button type="button" disabled={hydrated && me.isLoading} onClick={() => (status === "signed-in" ? setOpen(true) : requestLogin())} className={`${className} cursor-pointer disabled:cursor-wait`}>
        {label ?? "Start Hosting"} <ArrowRight className="size-4" />
      </button>
      {(open || autoOpened) && <BecomeOrganizerModal onClose={close} />}
    </>
  );
}

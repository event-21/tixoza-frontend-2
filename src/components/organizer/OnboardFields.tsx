"use client";

import { useState } from "react";
import { apiFieldErrors } from "@/lib/api/client";
import { onboardSchema, validate } from "@/lib/validation";
import { useOnboardOrganizer } from "@/lib/portal/peopleQueries";

/** Shared by the website's "Start Hosting" dialog and the portal profile page, so both validate and report the same way. */
export function useOnboardForm(onDone: () => void | Promise<void>) {
  const onboard = useOnboardOrganizer();
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    const form = validate(onboardSchema, { organization_name: name });
    if (!form.ok) return setError(form.errors.organization_name ?? "Check the organization name");
    setError("");
    onboard.mutate(form.data, {
      onSuccess: () => void onDone(),
      onError: (err) => setError(apiFieldErrors(err).organization_name ?? (err instanceof Error ? err.message : "That didn't work. Please try again.")),
    });
  };

  return { name, setName, error, submit, pending: onboard.isPending };
}

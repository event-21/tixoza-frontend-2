"use client";

// Figma 18/19: organizer banner, "Organizer Information", then documents and payout side by side. Accounts without an
// organizer profile (GET organizers/me/ → 404) get the onboarding form instead.
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, Store } from "lucide-react";
import { getEventsMeta } from "@/lib/api/platform";
import type { OrganizerProfile } from "@/lib/api/organizers";
import { errorText, fieldErrorsOf, isNotFound, localPhone, orgInitials, organizerSince, prettyPhone, useMyOrganizerProfile, useOnboardOrganizer, useUpdateOrganizer } from "@/lib/organizer-flow/profile";
import { onboardSchema, orgUpdateSchema, validate } from "@/lib/validation";
import { Button, ErrorState, Skeleton, StatusBadge } from "../ui/kit";
import { Field, Input, PrefixInput, Select, Textarea } from "../ui/form";
import { DocumentsCard } from "./DocumentsCard";
import { PayoutCard } from "./PayoutCard";
import { EditActions, InitialsAvatar, Panel, PanelTitle, without } from "./parts";

export function OrganizerProfileTab() {
  const org = useMyOrganizerProfile();
  if (org.isPending) return <OrgSkeleton />;
  if (org.isError) return isNotFound(org.error) ? <Onboarding /> : <Panel><ErrorState error={org.error} onRetry={() => org.refetch()} /></Panel>;
  const data = org.data;
  return (
    <div className="space-y-4 sm:space-y-[29px]">
      <Banner org={data} />
      <OrganizerInfo org={data} />
      <div className="grid grid-cols-1 items-stretch gap-4 sm:gap-6 lg:grid-cols-2">
        <DocumentsCard org={data} />
        <PayoutCard org={data} />
      </div>
    </div>
  );
}

function Banner({ org }: { org: OrganizerProfile }) {
  const since = organizerSince(org);
  const place = [org.city, org.country].filter((v): v is string => !!v?.trim()).join(", ");
  const meta = [since ? `Organizer since ${since}` : null, place || null].filter(Boolean).join(" · ");
  const badge = org.is_verified ? { label: "KYC Verified", tone: "green" as const } : { label: "KYC Pending", tone: "amber" as const };
  return (
    // Phones: one row, the KYC badge under the name. From sm up the badge sits at the right end.
    <Panel className="flex items-center gap-3.5 p-4 sm:gap-x-4 sm:p-6">
      <InitialsAvatar text={orgInitials(org.organization_name)} className="size-14 text-lg sm:size-[72px] sm:text-2xl" />
      <div className="min-w-0 flex-1">
        <h2 className="break-words text-lg font-bold leading-6 text-ink sm:text-[22px] sm:leading-7">{org.organization_name}</h2>
        {meta && <p className="mt-0.5 text-xs leading-4 text-body sm:text-[13px] sm:leading-5">{meta}</p>}
        <StatusBadge label={badge.label} tone={badge.tone} className="mt-2 sm:hidden" />
      </div>
      <span className="hidden shrink-0 sm:block">
        <StatusBadge label={badge.label} tone={badge.tone} />
      </span>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Organizer Information                                                */
/* ------------------------------------------------------------------ */

type Key = "organization_name" | "phone" | "tax_id" | "city" | "country" | "address" | "short_bio";
const KEYS: Key[] = ["organization_name", "phone", "tax_id", "city", "country", "address", "short_bio"];

const stored = (org: OrganizerProfile, key: Key) => {
  const value = org[key];
  if (typeof value !== "string") return "";
  return key === "phone" ? localPhone(value) : value;
};

const COUNTRIES = ["India"];

function OrganizerInfo({ org }: { org: OrganizerProfile }) {
  const update = useUpdateOrganizer();
  const [editing, setEditing] = useState(false);
  const initial = () => Object.fromEntries(KEYS.map((k) => [k, stored(org, k)])) as Record<Key, string>;
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Suggestions only: the field takes any city.
  const cities = useQuery({ queryKey: ["events-meta"], queryFn: getEventsMeta, staleTime: 5 * 60_000, retry: false, enabled: editing });
  const shown = editing ? values : initial();

  const start = () => {
    setValues(initial());
    setErrors({});
    setEditing(true);
  };
  const cancel = () => {
    setEditing(false);
    setErrors({});
  };
  const set = (key: Key, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((current) => without(current, key));
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (update.isPending) return;
    const changed = KEYS.filter((k) => values[k].trim() !== stored(org, k).trim());
    if (!changed.length) return cancel();
    const patch = Object.fromEntries(changed.map((k) => [k, k === "phone" ? `+91${values.phone.replace(/\D/g, "")}` : values[k]]));
    const form = validate(orgUpdateSchema, patch);
    setErrors(form.errors);
    if (!form.ok) return;
    update.mutate(form.data, {
      onSuccess: () => {
        toast.success("Organizer information saved");
        setEditing(false);
      },
      onError: (err) => {
        const fields = fieldErrorsOf(err);
        setErrors(fields);
        if (!KEYS.some((k) => fields[k])) toast.error(errorText(err));
      },
    });
  };

  const countryOptions = [...new Set([...COUNTRIES, shown.country].filter(Boolean))].map((c) => ({ value: c, label: c }));

  return (
    <Panel className="p-4 sm:p-6">
      <form id="org-info" onSubmit={save} noValidate>
        <PanelTitle
          title="Organizer Information"
          subtitle="Shown on your public organizer page"
          action={<EditActions editing={editing} saving={update.isPending} onEdit={start} onCancel={cancel} formId="org-info" />}
        />
        <div className="mt-4 grid grid-cols-1 gap-x-4 gap-y-4 sm:gap-y-5 md:grid-cols-2 xl:grid-cols-3 [&_label]:mb-1.5 [&_label]:leading-4">
          <Field label="Organization Name" htmlFor="org-name" error={errors.organization_name}>
            <Input id="org-name" value={shown.organization_name} readOnly={!editing} onChange={(e) => set("organization_name", e.target.value)} invalid={!!errors.organization_name} maxLength={200} />
          </Field>
          <Field label="Phone" htmlFor="org-phone" error={errors.phone}>
            <PrefixInput
              id="org-phone"
              prefix="+91"
              value={editing ? values.phone : prettyPhone(shown.phone)}
              readOnly={!editing}
              onChange={(e) => set("phone", e.target.value.replace(/[^\d ]/g, ""))}
              invalid={!!errors.phone}
              inputMode="numeric"
              maxLength={11}
              placeholder={editing ? "e.g. 98765 43210" : "—"}
            />
          </Field>
          <Field label="Tax ID (GSTIN)" htmlFor="org-tax" error={errors.tax_id} hint={editing ? "PAN or GSTIN" : undefined}>
            <Input
              id="org-tax"
              value={shown.tax_id}
              readOnly={!editing}
              onChange={(e) => set("tax_id", e.target.value.toUpperCase())}
              invalid={!!errors.tax_id}
              maxLength={15}
              autoComplete="off"
              placeholder={editing ? "e.g. 24ABCDE1234F1Z5" : "—"}
            />
          </Field>
          <Field label="City" htmlFor="org-city" error={errors.city}>
            <span className="relative block">
              <Input
                id="org-city"
                value={shown.city}
                readOnly={!editing}
                onChange={(e) => set("city", e.target.value)}
                invalid={!!errors.city}
                maxLength={100}
                list={editing ? "org-city-options" : undefined}
                autoComplete="address-level2"
                placeholder={editing ? "Choose or type a city" : "—"}
                className="pr-9"
              />
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-body" aria-hidden="true" />
              {editing && (
                <datalist id="org-city-options">
                  {(cities.data?.cities ?? []).map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              )}
            </span>
          </Field>
          <Field label="Country" htmlFor="org-country" error={errors.country}>
            <Select
              id="org-country"
              value={shown.country}
              disabled={!editing}
              onChange={(e) => set("country", e.target.value)}
              invalid={!!errors.country}
              options={countryOptions}
              placeholder={shown.country ? undefined : "Select country"}
              triggerClassName="disabled:bg-surface disabled:text-ink disabled:opacity-100 disabled:cursor-default"
            />
          </Field>
          <Field label="Address" htmlFor="org-address" error={errors.address}>
            <Input id="org-address" value={shown.address} readOnly={!editing} onChange={(e) => set("address", e.target.value)} invalid={!!errors.address} maxLength={300} autoComplete="street-address" placeholder={editing ? "e.g. CG Road, Navrangpura" : "—"} />
          </Field>
          <Field label="Short Bio" htmlFor="org-bio" error={errors.short_bio} className="md:col-span-2 xl:col-span-3">
            <Textarea
              id="org-bio"
              rows={2}
              value={shown.short_bio}
              readOnly={!editing}
              onChange={(e) => set("short_bio", e.target.value)}
              invalid={!!errors.short_bio}
              maxLength={500}
              placeholder={editing ? "Tell attendees what kind of events you host" : "—"}
              className="block h-[84px] !resize-none py-2.5"
            />
          </Field>
        </div>
      </form>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Onboarding (no organizer profile yet)                                */
/* ------------------------------------------------------------------ */

function Onboarding() {
  const onboard = useOnboardOrganizer();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onboard.isPending) return;
    const form = validate(onboardSchema, { organization_name: name });
    if (!form.ok) return setError(form.errors.organization_name ?? "Check the organization name");
    setError("");
    onboard.mutate(form.data, {
      onSuccess: () => toast.success("Organizer profile created"),
      onError: (err) => setError(fieldErrorsOf(err).organization_name ?? errorText(err)),
    });
  };
  return (
    <Panel className="mx-auto max-w-xl px-6 py-10 text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-blush">
        <Store className="size-7 text-brand-accent" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-bold text-ink">Set up your organizer profile</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-body">Name your organization to get started. You can then add its details, KYC documents and a payout account here.</p>
      <form onSubmit={submit} noValidate className="mx-auto mt-6 max-w-sm space-y-4 text-left">
        <Field label="Organization Name" required htmlFor="onboard-name" error={error}>
          <Input id="onboard-name" value={name} onChange={(e) => (setName(e.target.value), setError(""))} invalid={!!error} maxLength={200} placeholder="e.g. Rhythm Events" />
        </Field>
        <Button type="submit" loading={onboard.isPending} className="w-full">
          Create Organizer Profile
        </Button>
      </form>
    </Panel>
  );
}

function OrgSkeleton() {
  return (
    <div className="space-y-[29px]" aria-busy="true" aria-label="Loading organizer profile">
      <Panel className="flex items-center gap-4 p-6">
        <Skeleton className="size-[72px] rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
      </Panel>
      <Panel className="space-y-5 p-6">
        <Skeleton className="h-6 w-56" />
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-11" />
          ))}
        </div>
        <Skeleton className="h-20" />
      </Panel>
    </div>
  );
}

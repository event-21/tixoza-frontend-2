"use client";

// Figma 17: avatar card + "Personal Information" (name and mobile editable, email read-only).
import React, { useState } from "react";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import type { Profile } from "@/lib/api/auth";
import { errorText, fieldErrorsOf, localPhone, prettyPhone, useUpdateMe } from "@/lib/organizer-flow/profile";
import { safeHttpUrl } from "@/lib/security";
import { useCurrentUser } from "@/lib/session";
import { profileUpdateSchema, validate } from "@/lib/validation";
import { ErrorState, Skeleton, StatusBadge } from "../ui/kit";
import { Field, Input, PrefixInput, controlClass } from "../ui/form";
import { EditActions, InitialsAvatar, Panel, PanelTitle, without } from "./parts";

export function ProfileTab() {
  const me = useCurrentUser();
  if (me.isError) return <Panel><ErrorState error={me.error} onRetry={() => me.refetch()} /></Panel>;
  if (!me.data) return <ProfileSkeleton />;
  return (
    <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
      <IdentityCard me={me.data} />
      <PersonalInfo me={me.data} />
    </div>
  );
}

function IdentityCard({ me }: { me: Profile }) {
  const avatar = safeHttpUrl(me.avatar);
  const name = me.name || me.email.split("@")[0] || "";
  return (
    // Below lg the card is full width: a compact row (avatar left, details right). The lg sidebar keeps the centered card.
    <Panel className="flex items-center gap-4 p-4 sm:p-5 lg:flex-col lg:justify-center lg:gap-0 lg:px-6 lg:py-8 lg:text-center">
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element -- API-hosted avatar on an unknown host
        <img src={avatar} alt="" className="size-16 shrink-0 rounded-full object-cover lg:size-[110px]" />
      ) : (
        <InitialsAvatar text={(name[0] ?? "?").toUpperCase()} className="size-16 text-2xl lg:size-[110px] lg:text-[40px]" />
      )}
      <div className="min-w-0 flex-1 lg:flex lg:w-full lg:flex-col lg:items-center">
        <h2 className="max-w-full break-words text-lg font-bold leading-6 text-ink lg:mt-[11px] lg:text-xl lg:leading-7">{name}</h2>
        <p className="mt-0.5 max-w-full break-all text-[13px] leading-5 text-body lg:mt-2">{me.email}</p>
        <div className="mt-2 flex flex-wrap gap-2 lg:mt-2.5 lg:justify-center">
          <StatusBadge label="Organizer" tone="green" />
          {me.is_email_verified && <StatusBadge label="Verified" tone="green" />}
        </div>
      </div>
    </Panel>
  );
}

function PersonalInfo({ me }: { me: Profile }) {
  const update = useUpdateMe();
  const [editing, setEditing] = useState(false);
  const initial = () => ({ name: me.name ?? "", phone: localPhone(me.phone) });
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const start = () => {
    setValues(initial());
    setErrors({});
    setEditing(true);
  };
  const cancel = () => {
    setEditing(false);
    setErrors({});
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (update.isPending) return;
    const patch: { name?: string; phone?: string | null } = {};
    if (values.name.trim() !== (me.name ?? "").trim()) patch.name = values.name;
    if (values.phone.trim() !== localPhone(me.phone)) patch.phone = values.phone.trim() ? `+91${values.phone.replace(/\D/g, "")}` : null;
    if (!Object.keys(patch).length) return cancel();
    const form = validate(profileUpdateSchema, patch);
    setErrors(form.errors);
    if (!form.ok) return;
    update.mutate(form.data, {
      onSuccess: () => {
        toast.success("Profile updated");
        setEditing(false);
      },
      onError: (err) => {
        const fields = fieldErrorsOf(err);
        setErrors(fields);
        if (!fields.name && !fields.phone) toast.error(errorText(err));
      },
    });
  };

  const set = (key: "name" | "phone", value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((current) => without(current, key));
  };

  return (
    <Panel className="p-4 sm:p-6">
      <form id="personal-info" onSubmit={save} noValidate>
        <PanelTitle
          title="Personal Information"
          subtitle="Your basic account details"
          action={<EditActions editing={editing} saving={update.isPending} onEdit={start} onCancel={cancel} formId="personal-info" />}
        />
        <div className="mt-4 grid grid-cols-1 gap-x-4 gap-y-4 sm:gap-y-5 md:grid-cols-2 [&_label]:mb-1.5 [&_label]:leading-4">
          <Field label="Full Name" htmlFor="pi-name" error={errors.name}>
            <Input
              id="pi-name"
              value={editing ? values.name : me.name || ""}
              readOnly={!editing}
              onChange={(e) => set("name", e.target.value)}
              invalid={!!errors.name}
              maxLength={150}
              autoComplete="name"
              placeholder={editing ? "Your full name" : "—"}
            />
          </Field>
          <Field label="Mobile Number" htmlFor="pi-phone" error={errors.phone}>
            <PrefixInput
              id="pi-phone"
              prefix="+91"
              value={editing ? values.phone : prettyPhone(me.phone)}
              readOnly={!editing}
              onChange={(e) => set("phone", e.target.value.replace(/[^\d ]/g, ""))}
              invalid={!!errors.phone}
              inputMode="numeric"
              maxLength={11}
              autoComplete="tel-national"
              placeholder={editing ? "e.g. 98765 43210" : "Not added"}
            />
          </Field>
          <Field label="Email ID" htmlFor="pi-email" hint="Email cannot be changed as it's used for login" className="md:col-span-2">
            <div className={controlClass(false, "flex h-11 items-center gap-2.5 !bg-hex-f4f4f5 px-3.5")}>
              <Lock className="size-4 shrink-0 text-hint" aria-hidden="true" />
              <input id="pi-email" value={me.email} readOnly aria-readonly="true" className="h-full min-w-0 flex-1 bg-transparent text-base sm:text-sm text-ink outline-none" />
            </div>
          </Field>
        </div>
      </form>
    </Panel>
  );
}

function ProfileSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]" aria-busy="true" aria-label="Loading profile">
      <Panel className="flex flex-col items-center gap-3 p-8">
        <Skeleton className="size-[110px] rounded-full" />
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-48" />
      </Panel>
      <Panel className="space-y-5 p-6">
        <Skeleton className="h-6 w-56" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-11" />
          <Skeleton className="h-11" />
        </div>
        <Skeleton className="h-11" />
      </Panel>
    </div>
  );
}

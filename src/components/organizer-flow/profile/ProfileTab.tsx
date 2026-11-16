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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
      <IdentityCard me={me.data} />
      <PersonalInfo me={me.data} />
    </div>
  );
}

function IdentityCard({ me }: { me: Profile }) {
  const avatar = safeHttpUrl(me.avatar);
  const name = me.name || me.email.split("@")[0] || "";
  return (
    <Panel className="flex flex-col items-center justify-center px-6 py-8 text-center">
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element -- API-hosted avatar on an unknown host
        <img src={avatar} alt="" className="size-[110px] rounded-full object-cover" />
      ) : (
        <InitialsAvatar text={(name[0] ?? "?").toUpperCase()} className="size-[110px] text-[40px]" />
      )}
      <h2 className="mt-[11px] max-w-full break-words text-xl font-bold leading-7 text-ink">{name}</h2>
      <p className="mt-2 max-w-full break-all text-[13px] leading-5 text-body">{me.email}</p>
      <div className="mt-2.5 flex flex-wrap justify-center gap-2">
        <StatusBadge label="Organizer" tone="green" />
        {me.is_email_verified && <StatusBadge label="Verified" tone="green" />}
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
    <Panel className="p-6">
      <form id="personal-info" onSubmit={save} noValidate>
        <PanelTitle
          title="Personal Information"
          subtitle="Your basic account details"
          action={<EditActions editing={editing} saving={update.isPending} onEdit={start} onCancel={cancel} formId="personal-info" />}
        />
        <div className="mt-4 grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2 [&_label]:mb-1.5 [&_label]:leading-4">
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
              placeholder={editing ? "10-digit mobile number" : "Not added"}
            />
          </Field>
          <Field label="Email ID" htmlFor="pi-email" hint="Email cannot be changed as it's used for login" className="md:col-span-2">
            <div className={controlClass(false, "flex h-11 items-center gap-2.5 !bg-[#F4F4F5] px-3.5")}>
              <Lock className="size-4 shrink-0 text-hint" aria-hidden="true" />
              <input id="pi-email" value={me.email} readOnly aria-readonly="true" className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none" />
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

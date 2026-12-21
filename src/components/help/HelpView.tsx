"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2, ChevronDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { DataState } from "@/components/portal/ui/DataState";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiFieldErrors, unwrapList } from "@/lib/api/client";
import { getFaqs, submitSupportRequest, type Faq, type SupportRequest } from "@/lib/api/platform";
import { useCurrentUser } from "@/lib/session";
import { supportSchema, validate } from "@/lib/validation";
import { Bone, SkeletonRegion } from "@/components/ui/skeletons";

type Field = keyof SupportRequest;

const fieldClass = (invalid: boolean) =>
  `rounded-lg text-[13px] text-slate-900 shadow-none placeholder:text-slate-400 focus-visible:ring-2 ${
    invalid ? "border-red-400 focus-visible:ring-red-200" : "border-slate-200 focus-visible:border-brand-accent focus-visible:ring-brand-accent/15"
  }`;

function Faqs() {
  const query = useQuery({ queryKey: ["public", "faqs"], queryFn: async () => unwrapList<Faq & { order?: number }>(await getFaqs()) });
  const groups = useMemo(() => {
    const sorted = [...(query.data ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const byCategory = new Map<string, typeof sorted>();
    for (const faq of sorted) byCategory.set(faq.category ?? "", [...(byCategory.get(faq.category ?? "") ?? []), faq]);
    return [...byCategory];
  }, [query.data]);

  return (
    <section id="faqs" aria-labelledby="faqs-title" className="min-w-0 scroll-mt-24">
      <h2 id="faqs-title" className="text-lg sm:text-xl font-bold leading-7 text-slate-900">
        Frequently Asked Questions
      </h2>
      <DataState
        query={query}
        empty={groups.length === 0}
        emptyLabel="No FAQs have been published yet."
        skeleton={
          <SkeletonRegion label="Loading FAQs" className="mt-5 flex flex-col gap-2">
            <Bone className="mb-1 h-3 w-24" />
            {["w-3/4", "w-2/3", "w-4/5", "w-1/2", "w-3/5"].map((w) => (
              <div key={w} className="flex h-12 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-surface px-4">
                <Bone className={`h-3.5 ${w}`} />
                <Bone className="size-4 shrink-0 rounded" />
              </div>
            ))}
          </SkeletonRegion>
        }
      >
        {groups.map(([category, faqs]) => (
          <div key={category || "general"} className="mt-5">
            {category && <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-brand-accent">{category}</h3>}
            <div className="flex flex-col gap-2">
              {faqs.map((faq) => (
                <details key={faq.id ?? faq.question} className="group rounded-xl border border-slate-200 bg-surface px-4 open:border-rose-200">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 break-words">{faq.question}</span>
                    <ChevronDown className="size-4 shrink-0 text-brand-accent transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="whitespace-pre-line break-words pb-3.5 text-[13px] leading-5 text-slate-600">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        ))}
      </DataState>
    </section>
  );
}

function SupportForm() {
  const me = useCurrentUser();
  // Untouched name and email follow the profile, which can arrive after the first render.
  const [edits, setEdits] = useState<Partial<SupportRequest>>({});
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const send = useMutation({ mutationFn: submitSupportRequest });

  const form: SupportRequest = {
    name: edits.name ?? me.data?.name ?? "",
    email: edits.email ?? me.data?.email ?? "",
    subject: edits.subject ?? "",
    message: edits.message ?? "",
  };

  const bind = (field: Field) => ({
    id: `support-${field}`,
    value: form[field],
    disabled: send.isPending,
    "aria-invalid": Boolean(errors[field]) || undefined,
    "aria-describedby": errors[field] ? `support-${field}-error` : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setEdits((prev) => ({ ...prev, [field]: e.target.value }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    },
  });

  const label = (field: Field, text: string) => (
    <label htmlFor={`support-${field}`} className="mb-1.5 block text-xs font-semibold text-slate-900">
      {text}
    </label>
  );
  const error = (field: Field) =>
    errors[field] && (
      <p id={`support-${field}-error`} className="mt-1.5 text-[11px] text-red-600">
        {errors[field]}
      </p>
    );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (send.isPending) return;
    const result = validate(supportSchema, form);
    if (!result.ok) return setErrors(result.errors);
    send.mutate(result.data, {
      onError: (err) => {
        const fields = apiFieldErrors(err);
        if (Object.keys(fields).length) setErrors(fields);
        else toast.error(err instanceof Error ? err.message : "Your message couldn't be sent");
      },
    });
  };

  if (send.isSuccess) {
    return (
      <div role="status" className="flex flex-col items-center rounded-xl border border-slate-200 bg-surface px-5 py-10 text-center">
        <CheckCircle2 className="size-9 text-emerald-600" aria-hidden="true" />
        <p className="mt-3 text-base font-semibold text-slate-900">We&apos;ve received your message</p>
        <p className="mt-1 break-words text-sm text-slate-500">The support team will reply to {send.variables?.email}.</p>
        <button
          type="button"
          onClick={() => {
            setEdits({});
            send.reset();
          }}
          className="mt-5 h-10 rounded-full border border-brand-accent px-5 text-sm font-semibold text-brand-accent hover:bg-rose-50 cursor-pointer"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-surface p-4 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          {label("name", "Your Name")}
          <Input {...bind("name")} autoComplete="name" className={`h-[41px] ${fieldClass(!!errors.name)}`} />
          {error("name")}
        </div>
        <div>
          {label("email", "Email Address")}
          <Input {...bind("email")} type="email" inputMode="email" autoComplete="email" className={`h-[41px] ${fieldClass(!!errors.email)}`} />
          {error("email")}
        </div>
      </div>
      <div>
        {label("subject", "Subject")}
        <Input {...bind("subject")} className={`h-[41px] ${fieldClass(!!errors.subject)}`} />
        {error("subject")}
      </div>
      <div>
        {label("message", "How can we help?")}
        <Textarea {...bind("message")} rows={5} placeholder="Include your order code if this is about a booking" className={fieldClass(!!errors.message)} />
        {error("message")}
      </div>
      <button
        type="submit"
        disabled={send.isPending}
        className="flex h-11 items-center justify-center gap-2 rounded-full bg-[linear-gradient(97deg,#421824_0%,var(--color-brand-accent)_100%)] text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-80 cursor-pointer"
      >
        {send.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        Send Message
      </button>
    </form>
  );
}

export function HelpView() {
  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-6 sm:pt-12 pb-12 xl:pb-[60px]">
      <header>
        <h1 className="text-[26px] sm:text-[34px] font-bold leading-8 sm:leading-10 tracking-[-0.02em] text-brand-deep">Help Center</h1>
        <p className="mt-2 text-sm text-slate-600">Find an answer below, or send a message to our support team.</p>
      </header>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_440px] xl:gap-14">
        <Faqs />
        <section aria-labelledby="support-title" className="min-w-0">
          <h2 id="support-title" className="mb-4 text-lg sm:text-xl font-bold leading-7 text-slate-900">
            Contact Support
          </h2>
          <SupportForm />
        </section>
      </div>
    </div>
  );
}

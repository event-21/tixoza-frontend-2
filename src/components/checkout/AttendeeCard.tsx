"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";

export interface Attendee {
  name: string;
  email: string;
  phone: string;
}

export type AttendeeErrors = Partial<Record<keyof Attendee, string>>;

const NAME_RE = /^[\p{L}][\p{L} .'-]{1,}$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Indian mobile: optional +91 / 0 prefix, then 10 digits starting 6-9 */
const PHONE_RE = /^(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}$/;

export function validateAttendee(a: Attendee): AttendeeErrors {
  const errors: AttendeeErrors = {};
  if (!a.name.trim()) errors.name = "Enter the name for the gate pass";
  else if (!NAME_RE.test(a.name.trim())) errors.name = "Use letters only";

  if (!a.email.trim()) errors.email = "Email is required to receive your tickets";
  else if (!EMAIL_RE.test(a.email.trim())) errors.email = "Enter a valid email address";

  // Optional: the booking API has no phone field; it only prefills the payment window.
  if (a.phone.trim() && !PHONE_RE.test(a.phone.trim())) errors.phone = "Enter a valid 10-digit mobile number";

  return errors;
}

interface AttendeeCardProps {
  total: number;
  tierName: string;
  value: Attendee;
  errors: AttendeeErrors;
  /** Show errors for these fields (blurred or form submitted) */
  showErrors: Partial<Record<keyof Attendee, boolean>>;
  onChange: (next: Attendee) => void;
  onBlur: (field: keyof Attendee) => void;
}

const inputClass = (invalid: boolean) =>
  `h-[41px] rounded-lg px-4 text-[13px] sm:text-xs text-slate-900 shadow-none placeholder:text-slate-400 focus-visible:ring-2 ${
    invalid
      ? "border-red-400 focus-visible:border-red-500 focus-visible:ring-red-200"
      : "border-slate-200 focus-visible:border-brand-accent focus-visible:ring-brand-accent/15"
  }`;

export function AttendeeCard({ total, tierName, value, errors, showErrors, onChange, onBlur }: AttendeeCardProps) {
  const id = (f: string) => `attendee-${f}`;
  const err = (f: keyof Attendee) => (showErrors[f] ? errors[f] : undefined);
  const nameValid = value.name.trim() !== "" && !errors.name;

  const field = (f: keyof Attendee) => ({
    id: id(f),
    value: value[f],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [f]: e.target.value }),
    onBlur: () => onBlur(f),
    "aria-invalid": Boolean(err(f)) || undefined,
    "aria-describedby": err(f) ? id(`${f}-error`) : undefined,
  });

  const label = (f: keyof Attendee, children: React.ReactNode, optional?: string) => (
    <label htmlFor={id(f)} className="block text-xs font-semibold text-slate-900">
      {children}
      {optional ? (
        <span className="font-normal text-slate-500"> {optional}</span>
      ) : (
        <span className="text-brand-accent"> *</span>
      )}
    </label>
  );

  const error = (f: keyof Attendee) =>
    err(f) ? (
      <p id={id(`${f}-error`)} className="mt-1.5 text-[11px] text-red-600">
        {err(f)}
      </p>
    ) : null;

  return (
    <fieldset className="rounded-xl border border-rose-200/80 bg-surface p-4 sm:p-6">
      <legend className="sr-only">Ticket holder</legend>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-brand-accent dark:bg-[#c73f50] text-[10px] font-bold text-white">1</span>
          <div className="min-w-0 sm:flex sm:items-center">
            <h3 className="text-base font-semibold leading-5 text-slate-900 whitespace-nowrap">
              Ticket Holder
            </h3>
            <span className="block sm:inline sm:text-sm text-[11px] text-slate-500 sm:ml-3 whitespace-nowrap">
              ({total} {total === 1 ? "ticket" : "tickets"} on this booking)
            </span>
          </div>
        </div>
        <span className="inline-flex h-[22px] shrink-0 items-center rounded-full bg-rose-100 px-3 sm:px-4 text-[10px] font-semibold text-brand-accent">
          {tierName}
        </span>
      </div>

      <div className="mt-5">
        {label("name", "Full Name")}
        <div className="relative mt-[7px]">
          <Input
            {...field("name")}
            autoComplete="name"
            placeholder="Name to print on the gate pass"
            className={`${inputClass(Boolean(err("name")))} pr-11`}
          />
          {nameValid && (
            <CheckCircle2 className="absolute right-4 top-1/2 size-[18px] -translate-y-1/2 text-brand-accent" aria-hidden="true" />
          )}
        </div>
        {err("name") ? (
          error("name")
        ) : (
          <p className="mt-1 text-xs text-slate-600">Printed on your gate pass.</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 mt-[19px]">
        <div>
          {label("email", "Email Address")}
          <Input
            {...field("email")}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="Your tickets are emailed here"
            className={`mt-[7px] ${inputClass(Boolean(err("email")))}`}
          />
          {error("email")}
        </div>
        <div>
          {label("phone", "Phone Number", "(Optional, for payment)")}
          <Input
            {...field("phone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+91 98765 43210"
            className={`mt-[7px] ${inputClass(Boolean(err("phone")))}`}
          />
          {error("phone")}
        </div>
      </div>
    </fieldset>
  );
}

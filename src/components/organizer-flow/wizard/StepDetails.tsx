"use client";

import React, { useState } from "react";
import { Check, Download, Globe, Lock, Users, X } from "lucide-react";
import { downloadCsv } from "@/lib/csv";
import { formatBytes, MAX_DESCRIPTION_WORDS, readGuestFile, wordCount, type GuestList } from "@/lib/organizer-flow/wizard";
import { Button, cx } from "../ui/kit";
import { Field, Input, RadioCard, Select, TagInput, Textarea, UploadDropzone } from "../ui/form";
import { Modal } from "../ui/modal";
import type { StepProps } from "./parts";

const OTHER = "__other";
/** The list's own spelling of `value` ("music" → "Music"), or undefined when it isn't one of them. */
const listed = (list: string[], value: string) => list.find((c) => c.toLowerCase() === value.trim().toLowerCase());

export function StepDetails({
  form,
  update,
  errors,
  categories,
  guests,
  onGuests,
  invitedCount,
  editing,
}: StepProps & {
  categories: string[];
  guests: GuestList | null;
  onGuests: (list: GuestList | null) => void;
  invitedCount: number | null;
  editing: boolean;
}) {
  const words = wordCount(form.description);
  // A category outside the list (an older event's, or a new type typed earlier) opens under "Others", like City.
  const [otherCategory, setOtherCategory] = useState(() => !!form.category && !listed(categories, form.category));
  return (
    <div className="grid grid-cols-1 gap-x-[21px] gap-y-3.5 sm:gap-y-[18px] md:grid-cols-2">
      <Field label="Event Title" required htmlFor="wz-title" error={errors.title}>
        <Input id="wz-title" value={form.title} maxLength={200} invalid={!!errors.title} onChange={(e) => update({ title: e.target.value })} placeholder="e.g. Garba Night 2026" />
      </Field>
      <Field label="Category" required htmlFor="wz-category" error={errors.category}>
        <Select
          id="wz-category"
          value={otherCategory ? OTHER : (listed(categories, form.category) ?? form.category)}
          invalid={!!errors.category && !otherCategory}
          onChange={(e) => {
            const other = e.target.value === OTHER;
            setOtherCategory(other);
            update({ category: other ? "" : e.target.value });
          }}
          placeholder="Select category"
          options={[...categories.map((c) => ({ value: c, label: c })), { value: OTHER, label: "Others" }]}
        />
        {otherCategory && (
          <Input
            aria-label="Category name"
            className="mt-2"
            value={form.category}
            maxLength={50}
            invalid={!!errors.category}
            onChange={(e) => update({ category: e.target.value })}
            placeholder="Type the category, e.g. Theatre"
            autoFocus
          />
        )}
      </Field>
      <Field label="Tags" required info="Words people search for, like the artist or the occasion" htmlFor="wz-tags" error={errors.tags}>
        <TagInput id="wz-tags" value={form.tags} onChange={(tags) => update({ tags })} invalid={!!errors.tags} placeholder="e.g. garba, navratri (add one at a time)" />
      </Field>
      <Field label="Highlights" info="Key attractions shown on the event page" htmlFor="wz-highlights" error={errors.highlights}>
        <TagInput id="wz-highlights" value={form.highlights} onChange={(highlights) => update({ highlights })} maxLength={200} placeholder="e.g. Live dhol and DJ (add one at a time)" />
      </Field>
      <Field label="Facilities" info="What's available at the venue, like parking or food stalls" htmlFor="wz-facilities" error={errors.facilities}>
        <TagInput id="wz-facilities" value={form.facilities} onChange={(facilities) => update({ facilities })} maxLength={200} placeholder="e.g. Free parking (add one at a time)" />
      </Field>
      <div className="hidden md:block" aria-hidden="true" />

      <div className="md:col-span-2">
        <Field label="Description" required htmlFor="wz-description" error={errors.description}>
          <Textarea
            id="wz-description"
            value={form.description}
            invalid={!!errors.description}
            onChange={(e) => update({ description: e.target.value })}
            placeholder="e.g. A night of live garba with dhol, food stalls and prizes for the best-dressed."
            className="h-[140px]"
            aria-describedby="wz-description-count"
          />
        </Field>
        <p id="wz-description-count" className={cx("mt-2 text-right text-xs", words > MAX_DESCRIPTION_WORDS ? "font-medium text-destructive" : "text-body")}>
          {words}/{MAX_DESCRIPTION_WORDS} words
        </p>
      </div>

      <div className="md:col-span-2">
        <div className="mb-2 flex items-center gap-1 text-[13px] font-semibold text-ink" id="wz-visibility">
          Event Visibility <span className="text-brand-accent">*</span>
        </div>
        <div role="radiogroup" aria-labelledby="wz-visibility" className="grid grid-cols-2 gap-2.5 sm:grid-cols-1 sm:gap-[17px] md:grid-cols-2">
          <RadioCard
            name="wz-visibility"
            checked={form.visibility === "public"}
            onSelect={() => update({ visibility: "public" })}
            icon={Globe}
            compact
            title="Public"
            text="Anyone can discover, view and buy tickets for this event."
          />
          <RadioCard
            name="wz-visibility"
            checked={form.visibility === "private"}
            onSelect={() => update({ visibility: "private" })}
            icon={Lock}
            compact
            title="Private"
            badge="Invite only"
            text="Only invited guests (by email) can view and buy tickets."
          />
        </div>
        {form.visibility === "private" && <GuestListField guests={guests} onGuests={onGuests} error={errors.guests} invitedCount={invitedCount} editing={editing} />}
      </div>
    </div>
  );
}

function GuestListField({
  guests,
  onGuests,
  error,
  invitedCount,
  editing,
}: {
  guests: GuestList | null;
  onGuests: (list: GuestList | null) => void;
  error?: string;
  invitedCount: number | null;
  editing: boolean;
}) {
  const [problem, setProblem] = useState("");
  const [reading, setReading] = useState(false);
  const [viewing, setViewing] = useState(false);

  const pick = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setReading(true);
    setProblem("");
    try {
      onGuests(await readGuestFile(file));
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "This file couldn't be read.");
    } finally {
      setReading(false);
    }
  };

  const message = problem || error;
  return (
    <div className="mt-3 rounded-xl border border-line bg-surface p-4" id="wz-guests">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1 text-[13px] font-semibold text-ink">
            Guest List <span className="text-brand-accent">*</span>
          </div>
          <p className="mt-0.5 text-xs text-body">Upload a CSV file with an “email” column. Only these guests can access the event.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => downloadCsv("guest-list-sample.csv", [["email"], ["guest.one@example.com"], ["guest.two@example.com"]])}>
          <Download className="size-3.5" aria-hidden="true" />
          Download sample
        </Button>
      </div>

      {editing && invitedCount !== null && invitedCount > 0 && (
        <p className="mt-3 flex items-center gap-2 rounded-lg bg-hex-f4f4f5 px-3 py-2 text-xs text-hex-52525b">
          <Users className="size-3.5 shrink-0" aria-hidden="true" />
          {invitedCount.toLocaleString("en-IN")} {invitedCount === 1 ? "guest is" : "guests are"} already invited. A new file adds to the list.
        </p>
      )}

      <UploadDropzone
        className="mt-4 min-h-[130px] py-6"
        accept=".csv,text/csv"
        onFiles={pick}
        disabled={reading}
        invalid={!!message}
        title={
          <>
            Drag &amp; drop your file here or <span className="text-brand-accent underline underline-offset-2">Browse</span>
          </>
        }
        subtitle={
          <>
            Supports .csv <Dot /> Max 5 MB <Dot /> Up to 5,000 emails
            <span className="mt-0.5 block text-hint">Excel file? Save it as CSV first (File › Save As › CSV).</span>
          </>
        }
      />
      {message && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
          {message}
        </p>
      )}

      {guests && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2.5 rounded-xl border border-line-neutral bg-surface px-3 py-3 sm:flex-nowrap sm:px-3.5">
          <div className="flex min-w-0 basis-full items-center gap-3 sm:basis-auto sm:flex-1">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-hex-ecfdf5 text-[10px] font-bold text-hex-059669">CSV</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-ink">{guests.fileName}</div>
              <div className="text-xs text-body">
                {formatBytes(guests.size)} <Dot /> {guests.rows.toLocaleString("en-IN")} {guests.rows === 1 ? "row" : "rows"}
                {guests.invalid > 0 && (
                  <>
                    {" "}
                    <Dot /> {guests.invalid.toLocaleString("en-IN")} invalid {guests.invalid === 1 ? "email" : "emails"} skipped
                  </>
                )}
                {guests.duplicates > 0 && (
                  <>
                    {" "}
                    <Dot /> {guests.duplicates.toLocaleString("en-IN")} {guests.duplicates === 1 ? "duplicate" : "duplicates"} removed
                  </>
                )}
              </div>
          </div>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-3">
            <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-hex-ecfdf5 px-2.5 text-xs font-semibold text-hex-059669">
              <Check className="size-3.5" aria-hidden="true" />
              {guests.emails.length.toLocaleString("en-IN")} {guests.emails.length === 1 ? "guest" : "guests"} added
            </span>
            <button type="button" onClick={() => setViewing(true)} className="shrink-0 px-2 text-[13px] font-medium text-brand-accent hover:underline cursor-pointer">
              View list
            </button>
            <button
              type="button"
              onClick={() => onGuests(null)}
              aria-label="Remove guest list"
              className="grid size-7 shrink-0 place-items-center rounded-md bg-hex-f4f4f5 text-body transition-colors hover:text-ink cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      {viewing && guests && (
        <Modal
          title="Guest List"
          subtitle={`${guests.emails.length.toLocaleString("en-IN")} ${guests.emails.length === 1 ? "guest" : "guests"} from ${guests.fileName}`}
          icon={Users}
          width={520}
          onClose={() => setViewing(false)}
          footer={
            <Button variant="neutral" onClick={() => setViewing(false)}>
              Close
            </Button>
          }
        >
          <ol className="max-h-[360px] divide-y divide-hex-f4f4f5 overflow-y-auto rounded-lg border border-line-neutral">
            {guests.emails.map((email, i) => (
              <li key={email} className="flex items-center gap-3 px-3.5 py-2 text-[13px]">
                <span className="w-10 shrink-0 text-right text-xs text-hint">{i + 1}</span>
                <span className="min-w-0 truncate text-ink">{email}</span>
              </li>
            ))}
          </ol>
        </Modal>
      )}
    </div>
  );
}

const Dot = () => (
  <span className="mx-1" aria-hidden="true">
    •
  </span>
);

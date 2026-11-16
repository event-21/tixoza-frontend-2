"use client";

import React, { useState } from "react";
import { COUNTRIES } from "@/lib/organizer-flow/wizard";
import { Field, Input, Select, Textarea } from "../ui/form";
import type { StepProps } from "./parts";

const OTHER = "__other";

export function StepVenue({ form, update, errors, cities, editing }: StepProps & { cities: string[]; editing: boolean }) {
  // A city outside the list (typed earlier, or restored from a draft) switches to free text.
  const [otherCity, setOtherCity] = useState(() => !!form.city && !cities.includes(form.city));
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  return (
    <div className="grid grid-cols-1 gap-x-[21px] gap-y-[18px] sm:grid-cols-2 md:grid-cols-4">
      <Field label="Capacity" required htmlFor="wz-capacity" error={errors.capacity} className="sm:col-span-2">
        <Input
          id="wz-capacity"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={form.capacity}
          invalid={!!errors.capacity}
          onChange={(e) => update({ capacity: e.target.value })}
          placeholder="e.g. 100"
        />
      </Field>
      <Field label="Country" htmlFor="wz-country" className="sm:col-span-2">
        <Select id="wz-country" value={form.country} onChange={(e) => update({ country: e.target.value })} options={COUNTRIES.map((c) => ({ value: c, label: c }))} />
      </Field>

      <Field label="Start Date" required htmlFor="wz-start-date" error={errors.startDate}>
        <Input
          id="wz-start-date"
          type="date"
          min={editing ? undefined : today}
          value={form.startDate}
          invalid={!!errors.startDate}
          onChange={(e) => update({ startDate: e.target.value, ...(!form.endDate && { endDate: e.target.value }) })}
        />
      </Field>
      <Field label="Start Time" required htmlFor="wz-start-time" error={errors.startTime}>
        <Input id="wz-start-time" type="time" value={form.startTime} invalid={!!errors.startTime} onChange={(e) => update({ startTime: e.target.value })} />
      </Field>
      <Field label="End Date" required htmlFor="wz-end-date" error={errors.endDate}>
        <Input id="wz-end-date" type="date" min={form.startDate || undefined} value={form.endDate} invalid={!!errors.endDate} onChange={(e) => update({ endDate: e.target.value })} />
      </Field>
      <Field label="End Time" required htmlFor="wz-end-time" error={errors.endTime}>
        <Input id="wz-end-time" type="time" value={form.endTime} invalid={!!errors.endTime} onChange={(e) => update({ endTime: e.target.value })} />
      </Field>

      <Field label="Venue Name" required htmlFor="wz-venue" error={errors.venue} className="sm:col-span-2">
        <Input id="wz-venue" value={form.venue} maxLength={200} invalid={!!errors.venue} onChange={(e) => update({ venue: e.target.value })} placeholder="e.g. Test Ground V" />
      </Field>
      <Field label="City" required htmlFor="wz-city" error={errors.city} className="sm:col-span-2">
        <Select
          id="wz-city"
          value={otherCity ? OTHER : form.city}
          invalid={!!errors.city && !otherCity}
          onChange={(e) => {
            const other = e.target.value === OTHER;
            setOtherCity(other);
            update({ city: other ? "" : e.target.value });
          }}
          placeholder="Select city"
          options={[...cities.map((c) => ({ value: c, label: c })), { value: OTHER, label: "Other city…" }]}
        />
        {otherCity && (
          <Input aria-label="City name" className="mt-2" value={form.city} maxLength={100} invalid={!!errors.city} onChange={(e) => update({ city: e.target.value })} placeholder="Enter the city" autoFocus />
        )}
      </Field>

      <Field label="Venue Address" required htmlFor="wz-address" error={errors.address} className="sm:col-span-2 md:col-span-4">
        <Textarea
          id="wz-address"
          rows={3}
          maxLength={300}
          value={form.address}
          invalid={!!errors.address}
          onChange={(e) => update({ address: e.target.value })}
          placeholder="Street, area, city and PIN code"
          className="h-24 resize-none"
        />
      </Field>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { COUNTRIES } from "@/lib/organizer-flow/wizard";
import { Field, Input, Select, Textarea } from "../ui/form";
import { DateTimePicker } from "./DateTimePicker";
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

      <Field label="Start Date & Time" required htmlFor="wz-start" error={errors.startDate ?? errors.startTime} className="sm:col-span-2">
        <DateTimePicker
          id="wz-start"
          mode="datetime"
          date={form.startDate}
          time={form.startTime}
          minDate={editing ? undefined : today}
          invalid={!!(errors.startDate || errors.startTime)}
          placeholder="Select date & time"
          onApply={({ date, time }) =>
            update({ startDate: date, startTime: time, ...((!form.endDate || form.endDate < date) && { endDate: date }) })
          }
        />
      </Field>
      <Field label="End Date" required htmlFor="wz-end-date" error={errors.endDate}>
        <DateTimePicker
          id="wz-end-date"
          mode="date"
          date={form.endDate}
          minDate={form.startDate || (editing ? undefined : today)}
          invalid={!!errors.endDate}
          placeholder="Select date"
          onApply={({ date }) => update({ endDate: date })}
        />
      </Field>
      <Field label="End Time" required htmlFor="wz-end-time" error={errors.endTime}>
        <DateTimePicker id="wz-end-time" mode="time" time={form.endTime} invalid={!!errors.endTime} placeholder="Select time" onApply={({ time }) => update({ endTime: time })} />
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

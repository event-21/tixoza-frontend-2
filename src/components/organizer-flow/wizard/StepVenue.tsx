"use client";

import React, { useState } from "react";
import { COUNTRIES, istNow } from "@/lib/organizer-flow/wizard";
import { Field, Input, Select, Textarea } from "../ui/form";
import { DateTimePicker } from "./DateTimePicker";
import type { StepProps } from "./parts";

const OTHER = "__other";

export function StepVenue({ form, update, errors, cities }: StepProps & { cities: string[]; editing: boolean }) {
  // A city outside the list (typed earlier, or restored from a draft) switches to free text.
  const [otherCity, setOtherCity] = useState(() => !!form.city && !cities.includes(form.city));
  // Past days are disabled, and on today a time earlier than now is pulled up to now.
  const now = istNow();

  return (
    <div className="grid grid-cols-1 gap-x-[21px] gap-y-[18px] sm:grid-cols-2 md:grid-cols-4">
      <Field label="Capacity" required info="The most people the venue can take. All your ticket quantities together can't go above it." htmlFor="wz-capacity" error={errors.capacity} className="sm:col-span-2">
        <Input
          id="wz-capacity"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={form.capacity}
          invalid={!!errors.capacity}
          onChange={(e) => update({ capacity: e.target.value })}
          placeholder="e.g. 500"
        />
      </Field>
      <Field label="Country" info="Where the event takes place. Events are listed in India for now." htmlFor="wz-country" className="sm:col-span-2">
        <Select id="wz-country" value={form.country} onChange={(e) => update({ country: e.target.value })} options={COUNTRIES.map((c) => ({ value: c, label: c }))} />
      </Field>

      <Field label="Start Date & Time" required htmlFor="wz-start" error={errors.startDate ?? errors.startTime} className="sm:col-span-2">
        <DateTimePicker
          id="wz-start"
          mode="datetime"
          date={form.startDate}
          time={form.startTime}
          minDate={now.date}
          minTime={now.time}
          invalid={!!(errors.startDate || errors.startTime)}
          placeholder="Select date & time"
          onChange={({ date, time }) =>
            update({ startDate: date, startTime: time, ...((!form.endDate || form.endDate < date) && { endDate: date }) })
          }
        />
      </Field>
      <Field label="End Date & Time" required htmlFor="wz-end" error={errors.endDate ?? errors.endTime} className="sm:col-span-2">
        <DateTimePicker
          id="wz-end"
          mode="datetime"
          align="end"
          date={form.endDate}
          time={form.endTime}
          minDate={form.startDate || now.date}
          minTime={form.startDate ? form.startTime : now.time}
          defaultTime={form.startDate === form.endDate || !form.endDate ? form.startTime : undefined}
          invalid={!!(errors.endDate || errors.endTime)}
          placeholder="Select date & time"
          onChange={({ date, time }) => update({ endDate: date, endTime: time })}
        />
      </Field>

      <Field label="Venue Name" required htmlFor="wz-venue" error={errors.venue} className="sm:col-span-2">
        <Input id="wz-venue" value={form.venue} maxLength={200} invalid={!!errors.venue} onChange={(e) => update({ venue: e.target.value })} placeholder="e.g. Sardar Patel Stadium" />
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
          <Input aria-label="City name" className="mt-2" value={form.city} maxLength={100} invalid={!!errors.city} onChange={(e) => update({ city: e.target.value })} placeholder="e.g. Vadodara" autoFocus />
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
          placeholder="e.g. Stadium Road, Navrangpura, Ahmedabad 380009"
          className="h-24 resize-none"
        />
      </Field>
    </div>
  );
}

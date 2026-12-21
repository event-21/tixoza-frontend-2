"use client";

// Modal 23 "Create New Ticket", also used to edit a ticket type.
import React, { useState } from "react";
import { toast } from "sonner";
import { Ticket } from "lucide-react";
import { Button, Toggle } from "@/components/organizer-flow/ui/kit";
import { Modal } from "@/components/organizer-flow/ui/modal";
import { Field, Input, PrefixInput } from "@/components/organizer-flow/ui/form";
import { apiFieldErrors } from "@/lib/api/client";
import { fromIstInput, toIstInput } from "@/lib/portal/eventsAdapters";
import { istNow } from "@/lib/organizer-flow/wizard";
import { DateTimePicker } from "@/components/organizer-flow/wizard/DateTimePicker";
import { useSaveTicket, type TicketRow } from "@/lib/organizer-flow/event";
import { ticketCreateSchema, ticketUpdateSchema, validate, type TicketInput } from "@/lib/validation";

type Form = { name: string; price: string; quantity: string; salesStart: string; salesEnd: string; maxPerOrder: string; isActive: boolean };

const str = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n));

function initial(ticket?: TicketRow): Form {
  return {
    name: ticket?.name ?? "",
    price: str(ticket?.price),
    quantity: str(ticket?.quantity),
    salesStart: ticket ? toIstInput(ticket.salesStart ?? "") : `${istNow().date}T${istNow().time}`,
    salesEnd: toIstInput(ticket?.salesEnd ?? ""),
    maxPerOrder: ticket ? str(ticket.maxPerOrder) : "5",
    isActive: ticket?.isActive ?? true,
  };
}

/** Form field → API field, for matching server errors. */
const API_FIELD: Record<keyof Form, string> = {
  name: "name",
  price: "price",
  quantity: "quantity",
  salesStart: "sales_start",
  salesEnd: "sales_end",
  maxPerOrder: "max_per_order",
  isActive: "is_active",
};

export function TicketTypeModal({
  eventId,
  eventTitle,
  eventStart,
  eventEnd,
  ticket,
  onClose,
}: {
  eventId: string;
  eventTitle: string;
  /** ISO start of the event. */
  eventStart: string;
  /** ISO end of the event: sales can run until then, not later. */
  eventEnd: string;
  /** Pass to edit; leave out to create. */
  ticket?: TicketRow;
  onClose: () => void;
}) {
  const [form, setForm] = useState<Form>(() => initial(ticket));
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const save = useSaveTicket(eventId, ticket?.id);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setServerErrors((current) => Object.fromEntries(Object.entries(current).filter(([k]) => k !== API_FIELD[key])));
  };

  // The picker works in IST date + time; the form keeps "yyyy-mm-ddTHH:mm".
  const now = istNow();
  const [startDate = "", startTime = ""] = form.salesStart.split("T");
  const [endDate = "", endTime = ""] = form.salesEnd.split("T");
  const [eventEndDate, eventEndTime] = toIstInput(eventEnd).split("T");
  const joinIst = (v: { date: string; time: string }) => (v.date ? `${v.date}T${v.time}` : "");

  const salesStart = fromIstInput(form.salesStart);
  const salesEnd = fromIstInput(form.salesEnd);
  const input: TicketInput = {
    name: form.name,
    price: form.price,
    quantity: form.quantity,
    is_active: form.isActive,
    sales_start: salesStart || undefined,
    // The API wants sales to end before the event starts, and an empty value already means the event start.
    sales_end: salesEnd && !(!ticket && Date.parse(salesEnd) === Date.parse(eventStart)) ? salesEnd : undefined,
    max_per_order: form.maxPerOrder || undefined,
  };

  const check = () => {
    const errors: Record<string, string> = { ...validate(ticket ? ticketUpdateSchema : ticketCreateSchema, input).errors };
    // z.coerce reads an empty box as 0, which would make a blank price free.
    if (form.price === "") errors.price = "Enter a price";
    if (form.quantity === "") errors.quantity = "Enter a quantity";
    else if (!ticket && Number(form.quantity) < 1) errors.quantity = "Quantity must be at least 1";
    // Sales window: from now until the event ends (same rule as the event wizard).
    if (salesStart && eventEnd && Date.parse(salesStart) >= Date.parse(eventEnd)) errors.sales_start = "Sales must open before the event ends";
    if (salesEnd && eventEnd && Date.parse(salesEnd) > Date.parse(eventEnd)) errors.sales_end = "Sales must close by the time the event ends";
    if (salesStart && salesEnd && Date.parse(salesEnd) <= Date.parse(salesStart)) errors.sales_end = "Sales end must be after sales start";
    return errors;
  };
  const errors = { ...(submitted ? check() : {}), ...serverErrors };

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (save.isPending) return;
    setSubmitted(true);
    setServerErrors({});
    setFormError("");
    if (Object.keys(check()).length) return;

    let payload: Partial<TicketInput> = input;
    if (ticket) {
      // PATCH only what changed, so an untouched field the server now refuses (a past sales start) doesn't block the save.
      const before = initial(ticket);
      payload = Object.fromEntries(
        (Object.keys(API_FIELD) as (keyof Form)[]).filter((k) => form[k] !== before[k]).map((k) => [API_FIELD[k], input[API_FIELD[k] as keyof TicketInput]]),
      );
      if (!Object.keys(payload).length) return onClose();
    }
    save.mutate(payload, {
      onSuccess: () => {
        toast.success(ticket ? `${form.name.trim()} updated` : `${form.name.trim()} created`);
        onClose();
      },
      onError: (err) => {
        const fields = apiFieldErrors(err);
        const { non_field_errors: general, ...rest } = fields;
        setServerErrors(rest);
        if (general || !Object.keys(rest).length) setFormError(general ?? (err instanceof Error ? err.message : "The ticket couldn't be saved."));
      },
    });
  };

  return (
    <Modal
      title={ticket ? "Edit Ticket" : "Create New Ticket"}
      subtitle={ticket ? `Update ${ticket.name} on ${eventTitle}` : `Add a ticket type to ${eventTitle}`}
      icon={Ticket}
      width={560}
      onClose={onClose}
      busy={save.isPending}
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="ticket-type-form" variant="solid" loading={save.isPending}>
            {ticket ? "Save Changes" : "Create Ticket"}
          </Button>
        </>
      }
    >
      <form id="ticket-type-form" onSubmit={submit} noValidate className="space-y-5">
        <Field label="Ticket Name" required htmlFor="tt-name" error={errors.name}>
          <Input id="tt-name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. General Admission" invalid={!!errors.name} maxLength={120} />
        </Field>
        <div className="grid grid-cols-1 gap-x-3 gap-y-5 sm:grid-cols-2">
          <Field label="Price (₹)" required htmlFor="tt-price" error={errors.price}>
            <PrefixInput id="tt-price" prefix="₹" type="number" inputMode="decimal" min={0} step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="e.g. 499" invalid={!!errors.price} />
          </Field>
          <Field label="Quantity" required info="How many tickets of this type you will sell. Together, all ticket types can't go above the event capacity." htmlFor="tt-qty" error={errors.quantity}>
            <Input id="tt-qty" type="number" inputMode="numeric" min={ticket ? 0 : 1} step={1} value={form.quantity} onChange={(e) => set("quantity", e.target.value)} placeholder="e.g. 200" invalid={!!errors.quantity} />
          </Field>
          {/* From now until the event ends; Sales End can't be before Sales Start. */}
          <Field label="Sales Start" htmlFor="tt-start" error={errors.sales_start}>
            <DateTimePicker
              id="tt-start"
              mode="datetime"
              floating
              date={startDate}
              time={startTime}
              minDate={now.date}
              minTime={now.time}
              maxDate={eventEndDate || undefined}
              maxTime={eventEndTime || undefined}
              defaultTime={now.time}
              invalid={!!errors.sales_start}
              placeholder="Select date & time"
              onChange={(v) => set("salesStart", joinIst(v))}
              onClear={() => set("salesStart", "")}
            />
          </Field>
          <Field label="Sales End" htmlFor="tt-end" error={errors.sales_end}>
            <DateTimePicker
              id="tt-end"
              mode="datetime"
              floating
              align="end"
              date={endDate}
              time={endTime}
              minDate={startDate || now.date}
              minTime={startDate ? startTime : now.time}
              maxDate={eventEndDate || undefined}
              maxTime={eventEndTime || undefined}
              defaultTime={eventEndTime || undefined}
              invalid={!!errors.sales_end}
              placeholder="Select date & time"
              onChange={(v) => set("salesEnd", joinIst(v))}
              onClear={() => set("salesEnd", "")}
            />
          </Field>
          <Field label="Max per Order" htmlFor="tt-max" error={errors.max_per_order}>
            <Input id="tt-max" type="number" inputMode="numeric" min={1} max={100} step={1} value={form.maxPerOrder} onChange={(e) => set("maxPerOrder", e.target.value)} invalid={!!errors.max_per_order} />
          </Field>
          <div className="flex items-center gap-2.5 sm:pt-[27px]">
            <Toggle checked={form.isActive} onChange={(v) => set("isActive", v)} label="Active" />
            <span className="text-sm font-semibold text-ink">Active</span>
          </div>
        </div>
        {formError && (
          <p role="alert" className="rounded-lg bg-hex-fef2f2 px-3.5 py-2.5 text-[13px] font-medium text-destructive">
            {formError}
          </p>
        )}
      </form>
    </Modal>
  );
}

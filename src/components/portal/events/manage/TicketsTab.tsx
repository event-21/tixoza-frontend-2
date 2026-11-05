"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Plus, Ticket } from "lucide-react";
import { ConfirmModal } from "@/components/portal/modals/EventModals";
import { DataState } from "@/components/portal/ui/DataState";
import { OUTLINE, Panel } from "@/components/portal/ui/DetailKit";
import { Field, Modal, ModalButton, TextArea, TextInput } from "@/components/portal/ui/Modal";
import { RowMenu } from "@/components/portal/ui/RowMenu";
import { apiFieldErrors } from "@/lib/api/client";
import { createTicketType, deleteTicketType, updateTicketType } from "@/lib/api/organizers";
import { count, formatDateTime, fromIstInput, rupees, toIstInput, type TicketRow } from "@/lib/portal/eventsAdapters";
import { toastError, useEventWrite, useTicketTypes } from "@/lib/portal/eventsQueries";
import { ticketCreateSchema, ticketUpdateSchema, validate, type TicketInput } from "@/lib/validation";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <span role="alert" className="mt-1 block text-[11px] font-medium text-[#BA1A1A]">
      {message}
    </span>
  );
}

function blank(ticket?: TicketRow) {
  return {
    name: ticket?.name ?? "",
    description: ticket?.description ?? "",
    price: ticket?.price === null || ticket?.price === undefined ? "" : String(ticket.price),
    quantity: ticket?.quantity === null || ticket?.quantity === undefined ? "" : String(ticket.quantity),
    isActive: ticket?.isActive ?? true,
    salesStart: toIstInput(ticket?.salesStart ?? ""),
    salesEnd: toIstInput(ticket?.salesEnd ?? ""),
    maxPerOrder: ticket?.maxPerOrder === null || ticket?.maxPerOrder === undefined ? "" : String(ticket.maxPerOrder),
  };
}

const API_FIELD: Record<string, string> = { salesStart: "sales_start", salesEnd: "sales_end", maxPerOrder: "max_per_order" };

function TicketModal({ eventId, eventStart, ticket, onClose }: { eventId: string; eventStart: string; ticket?: TicketRow; onClose: () => void }) {
  const [form, setForm] = useState(() => blank(ticket));
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    const field = API_FIELD[key] ?? key;
    setServerErrors((current) => Object.fromEntries(Object.entries(current).filter(([k]) => k !== field)));
  };
  const save = useEventWrite((input: TicketInput | Partial<TicketInput>) => (ticket ? updateTicketType(eventId, ticket.id, input) : createTicketType(eventId, input as TicketInput)));

  const salesEnd = fromIstInput(form.salesEnd);
  const input: TicketInput = {
    name: form.name,
    description: form.description,
    price: form.price,
    quantity: form.quantity,
    is_active: form.isActive,
    sales_start: fromIstInput(form.salesStart) || undefined,
    // The API wants this before the event start, and an empty value already means the event start.
    sales_end: salesEnd && !(!ticket && Date.parse(salesEnd) === Date.parse(eventStart)) ? salesEnd : undefined,
    max_per_order: form.maxPerOrder || undefined,
  };

  const validationErrors = () => {
    const next: Record<string, string> = { ...validate(ticket ? ticketUpdateSchema : ticketCreateSchema, input).errors };
    // z.coerce reads an empty box as 0, which would make a blank price free.
    if (form.price === "") next.price = "Enter a price";
    if (form.quantity === "") next.quantity = "Enter a quantity";
    if (salesEnd && eventStart && Date.parse(salesEnd) > Date.parse(eventStart)) next.sales_end = "Sales end can't be after the event starts";
    return next;
  };
  const errors = { ...(submitted ? validationErrors() : {}), ...serverErrors };

  const submit = () => {
    setSubmitted(true);
    setServerErrors({});
    if (Object.keys(validationErrors()).length) return;

    let payload: Partial<TicketInput> = input;
    if (ticket) {
      const before = blank(ticket);
      payload = {};
      if (form.name !== before.name) payload.name = input.name;
      if (form.description !== before.description) payload.description = input.description;
      if (form.price !== before.price) payload.price = input.price;
      if (form.quantity !== before.quantity) payload.quantity = input.quantity;
      if (form.isActive !== before.isActive) payload.is_active = input.is_active;
      if (form.salesStart !== before.salesStart) payload.sales_start = input.sales_start;
      if (form.salesEnd !== before.salesEnd) payload.sales_end = input.sales_end;
      if (form.maxPerOrder !== before.maxPerOrder) payload.max_per_order = input.max_per_order;
      if (!Object.keys(payload).length) return onClose();
    }
    save.mutate(payload, {
      onSuccess: () => {
        toast.success(ticket ? `${form.name.trim()} updated` : `${form.name.trim()} added`);
        onClose();
      },
      onError: (err) => {
        const fields = apiFieldErrors(err);
        setServerErrors(fields);
        if (!Object.keys(fields).length || fields.non_field_errors) toastError(err);
      },
    });
  };

  return (
    <Modal
      title={ticket ? "Edit Ticket Tier" : "Add Ticket Tier"}
      subtitle={ticket ? `Update “${ticket.name}”.` : "Add a tier buyers can choose."}
      icon={Ticket}
      width={560}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="primary" onClick={submit} disabled={save.isPending}>
            {save.isPending ? "Saving..." : ticket ? "Save Changes" : "Add Tier"}
          </ModalButton>
        </>
      }
    >
      <Field label="Tier Name" required>
        <TextInput value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. General Admission" />
        <FieldError message={errors.name} />
      </Field>
      <Field label="Description">
        <TextArea rows={2} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Shown on the tier card" />
        <FieldError message={errors.description} />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Price (₹)" required>
          <TextInput type="number" min={0} step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} />
          <FieldError message={errors.price} />
        </Field>
        <Field label="Quantity" required>
          <TextInput type="number" min={ticket ? 0 : 1} value={form.quantity} onChange={(e) => set("quantity", e.target.value)} />
          <FieldError message={errors.quantity} />
        </Field>
        <Field label="Max per order">
          <TextInput type="number" min={1} max={100} value={form.maxPerOrder} onChange={(e) => set("maxPerOrder", e.target.value)} />
          <FieldError message={errors.max_per_order} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Sales start" hint="Defaults to now.">
          <TextInput type="datetime-local" value={form.salesStart} onChange={(e) => set("salesStart", e.target.value)} />
          <FieldError message={errors.sales_start} />
        </Field>
        <Field label="Sales end" hint="Defaults to the event start.">
          <TextInput type="datetime-local" value={form.salesEnd} onChange={(e) => set("salesEnd", e.target.value)} />
          <FieldError message={errors.sales_end} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-[13px] text-zinc-800 cursor-pointer">
        <input type="checkbox" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} className="size-4 accent-brand-accent" />
        On sale
      </label>
    </Modal>
  );
}

export function TicketsTab({ eventId, eventStart }: { eventId: string; eventStart: string }) {
  const tickets = useTicketTypes(eventId);
  const [modal, setModal] = useState<{ type: "form"; ticket?: TicketRow } | { type: "delete"; ticket: TicketRow } | null>(null);
  const remove = useEventWrite((id: string) => deleteTicketType(eventId, id));
  const rows = tickets.data ?? [];

  return (
    <Panel
      title="Ticket Tiers"
      action={
        <button type="button" onClick={() => setModal({ type: "form" })} className={`${OUTLINE} h-9`}>
          <Plus className="size-4" /> Add Tier
        </button>
      }
    >
      <DataState query={tickets} empty={!rows.length} emptyLabel="No ticket tiers yet. Add one so buyers can book.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead className="bg-zinc-50 text-[10px] uppercase tracking-[0.04em] text-[#6C6C6C]">
              <tr>
                <th className="px-5 py-2.5 text-left font-semibold">Tier</th>
                <th className="py-2.5 text-left font-semibold">Price</th>
                <th className="py-2.5 text-left font-semibold">Quantity</th>
                <th className="py-2.5 text-left font-semibold">Max / Order</th>
                <th className="py-2.5 text-left font-semibold">Sales End</th>
                <th className="py-2.5 text-left font-semibold">Status</th>
                <th aria-label="Actions" className="w-[52px] py-2.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id} className="border-t border-zinc-100">
                  <td className="px-5 py-3">
                    <div className="font-medium text-zinc-900">{t.name}</div>
                    {t.description && <div className="text-xs text-[#6C6C6C]">{t.description}</div>}
                  </td>
                  <td>{rupees(t.price)}</td>
                  <td>{count(t.quantity)}</td>
                  <td>{count(t.maxPerOrder)}</td>
                  <td>{formatDateTime(t.salesEnd)}</td>
                  <td>
                    <span className={`rounded-full px-2 text-[11px] font-medium leading-5 ${t.isActive ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-600"}`}>{t.isActive ? "On sale" : "Paused"}</span>
                  </td>
                  <td className="pr-4 text-right">
                    <RowMenu
                      label={`More actions for ${t.name}`}
                      className="size-6"
                      items={[
                        { label: "Edit", onSelect: () => setModal({ type: "form", ticket: t }) },
                        { label: "Delete", danger: true, onSelect: () => setModal({ type: "delete", ticket: t }) },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DataState>

      {modal?.type === "form" && <TicketModal eventId={eventId} eventStart={eventStart} ticket={modal.ticket} onClose={() => setModal(null)} />}
      {modal?.type === "delete" && (
        <ConfirmModal
          title={`Delete “${modal.ticket.name}”?`}
          subtitle="This can't be undone."
          confirmLabel="Delete Tier"
          pending={remove.isPending}
          onClose={() => setModal(null)}
          onConfirm={() =>
            remove.mutate(modal.ticket.id, {
              onSuccess: () => {
                toast.success(`${modal.ticket.name} deleted`);
                setModal(null);
              },
              onError: (err) => toastError(err),
            })
          }
        />
      )}
    </Panel>
  );
}

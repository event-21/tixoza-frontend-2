"use client";

// Event Detail → Ticket types (design 07): list, add (modal 23), edit (same modal) and delete.
import React, { useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Ticket, Trash2 } from "lucide-react";
import { Button, Card, CardHeader, EmptyState, IconButton, StatusBadge } from "@/components/organizer-flow/ui/kit";
import { ConfirmDialog } from "@/components/organizer-flow/ui/modal";
import { DataTable, type Column } from "@/components/organizer-flow/ui/table";
import { formatCount, formatINR, formatShortDateTime } from "@/components/organizer-flow/ui/format";
import { TicketTypeModal } from "@/components/organizer-flow/modals/TicketTypeModal";
import { useDeleteTicket, useEventTickets, type EventDetailData, type TicketRow } from "@/lib/organizer-flow/event";

/** "5%" from "5", "5.00" or "5.5". */
const percent = (value: string) => {
  const n = Number(value);
  return value && Number.isFinite(n) ? `${Number(n.toFixed(2))}%` : "—";
};

export function TicketTypesTab({ event }: { event: EventDetailData }) {
  const tickets = useEventTickets(event.id);
  const [editing, setEditing] = useState<{ ticket?: TicketRow } | null>(null);
  const [deleting, setDeleting] = useState<TicketRow | null>(null);

  const columns: Column<TicketRow>[] = [
    { key: "name", header: "Ticket Name", cell: (t) => <span className="font-semibold">{t.name}</span>, className: "min-w-[170px]" },
    { key: "price", header: "Price", cell: (t) => <span className="font-semibold">{formatINR(t.price, { whole: t.price === null || Number.isInteger(t.price) })}</span> },
    { key: "qty", header: "Quantity", cell: (t) => formatCount(t.quantity) },
    { key: "start", header: "Sales Start", cell: (t) => <span className="text-body">{formatShortDateTime(t.salesStart)}</span> },
    { key: "end", header: "Sales End", cell: (t) => <span className="text-body">{formatShortDateTime(t.salesEnd)}</span> },
    { key: "status", header: "Status", cell: (t) => <StatusBadge status={t.isActive ? "active" : "inactive"} /> },
    { key: "max", header: "Max / Order", cell: (t) => formatCount(t.maxPerOrder) },
    { key: "fee", header: "Platform Fee", cell: (t) => percent(t.platformFee) },
    {
      key: "actions",
      header: "Actions",
      cell: (t) => (
        <div className="flex items-center gap-2">
          <IconButton label={`Edit ${t.name}`} tone="blue" onClick={() => setEditing({ ticket: t })}>
            <Pencil className="size-4" />
          </IconButton>
          <IconButton label={`Delete ${t.name}`} tone="red" onClick={() => setDeleting(t)}>
            <Trash2 className="size-4" />
          </IconButton>
        </div>
      ),
    },
  ];

  return (
    <Card className="p-4 sm:p-6">
      <CardHeader
        title="Ticket Types"
        subtitle="Manage pricing, inventory and sales windows"
        action={
          <Button onClick={() => setEditing({})} disabled={event.status === "cancelled"} title={event.status === "cancelled" ? "This event is cancelled." : undefined}>
            <Plus className="size-4" aria-hidden="true" />
            Add Ticket
          </Button>
        }
      />
      <div className="mt-5">
        <DataTable
          caption="Ticket types"
          columns={columns}
          rows={tickets.data}
          rowKey={(t) => t.id}
          loading={tickets.isPending}
          error={tickets.error}
          onRetry={() => tickets.refetch()}
          minWidth={1080}
          empty={<EmptyState icon={Ticket} title="No ticket types yet" text="Add a ticket type so attendees can book this event." />}
        />
      </div>

      {editing && <TicketTypeModal eventId={event.id} eventTitle={event.name} eventStart={event.startAt} eventEnd={event.endAt} ticket={editing.ticket} onClose={() => setEditing(null)} />}
      {deleting && <DeleteTicket eventId={event.id} ticket={deleting} onClose={() => setDeleting(null)} />}
    </Card>
  );
}

function DeleteTicket({ eventId, ticket, onClose }: { eventId: string; ticket: TicketRow; onClose: () => void }) {
  const remove = useDeleteTicket(eventId);
  return (
    <ConfirmDialog
      title={`Delete ${ticket.name}?`}
      icon={Trash2}
      confirmLabel="Delete Ticket"
      busy={remove.isPending}
      error={remove.isError ? (remove.error instanceof Error ? remove.error.message : "The ticket type couldn't be deleted.") : null}
      onClose={onClose}
      onConfirm={() =>
        !remove.isPending &&
        remove.mutate(ticket.id, {
          onSuccess: () => {
            toast.success(`${ticket.name} deleted`);
            onClose();
          },
        })
      }
    >
      <p>Attendees will no longer be able to book this ticket type. This can&apos;t be undone.</p>
    </ConfirmDialog>
  );
}

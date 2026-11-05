"use client";

import React, { useState } from "react";
import { DataState } from "@/components/portal/ui/DataState";
import { OUTLINE, Panel, Stat } from "@/components/portal/ui/DetailKit";
import { Field, TextInput } from "@/components/portal/ui/Modal";
import { checkInEventTicket, verifyEventTicket } from "@/lib/api/organizers";
import { count, toCheckinStats, toTicketCheck, type TicketCheck } from "@/lib/portal/eventsAdapters";
import { useCheckinStats, useEventWrite } from "@/lib/portal/eventsQueries";
import { uuidSchema, validate } from "@/lib/validation";

type Outcome = (TicketCheck & { ok: true }) | { ok: false; message: string };

export function CheckInTab({ eventId }: { eventId: string }) {
  const stats = useCheckinStats(eventId);
  const [uuid, setUuid] = useState("");
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const verify = useEventWrite((id: string) => verifyEventTicket(eventId, id));
  const checkIn = useEventWrite((id: string) => checkInEventTicket(eventId, id));
  const busy = verify.isPending || checkIn.isPending;
  const numbers = toCheckinStats(stats.data);

  const run = (write: typeof verify, done: string) => {
    const result = validate(uuidSchema, uuid.trim());
    if (!result.ok) return setError("Enter the ticket's full ID");
    setError("");
    setOutcome(null);
    write.mutate(result.data, {
      onSuccess: (data) => setOutcome({ ok: true, ...toTicketCheck(data, done) }),
      onError: (err) => setOutcome({ ok: false, message: err instanceof Error ? err.message : "That ticket couldn't be processed" }),
    });
  };

  return (
    <div className="space-y-4">
      <DataState query={stats}>
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Check-in progress">
          <Stat label="Total Tickets" value={count(numbers.total)} note="Issued for this event" />
          <Stat label="Checked In" value={count(numbers.checkedIn)} note="At the gate so far" />
          <Stat label="Pending" value={count(numbers.pending)} note="Yet to arrive" tone="warning" />
        </section>
      </DataState>

      <Panel title="Check in a ticket">
        <div className="space-y-3 p-5">
          <Field label="Ticket ID">
            <TextInput value={uuid} onChange={(e) => setUuid(e.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" className="font-['Roboto_Mono',monospace]" />
            {error && (
              <span role="alert" className="mt-1 block text-[11px] font-medium text-[#BA1A1A]">
                {error}
              </span>
            )}
          </Field>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" disabled={busy} onClick={() => run(verify, "Ticket verified")} className={`${OUTLINE} disabled:cursor-not-allowed disabled:opacity-50`}>
              {verify.isPending ? "Verifying..." : "Verify"}
            </button>
            <button type="button" disabled={busy} onClick={() => run(checkIn, "Ticket checked in")} className="h-10 rounded-md bg-brand-accent px-4 text-sm font-medium text-white hover:bg-[#b23546] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer">
              {checkIn.isPending ? "Checking in..." : "Check In"}
            </button>
          </div>
          {outcome && (
            <div role="status" className={`rounded-lg px-4 py-3 text-[13px] ${outcome.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-[#BE123C]"}`}>
              <p className="font-semibold">{outcome.message}</p>
              {outcome.ok &&
                outcome.details.map((d) => (
                  <p key={d.label}>
                    {d.label}: {d.value}
                  </p>
                ))}
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}

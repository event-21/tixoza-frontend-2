import React from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { GatePassScreen, TicketPassScreen } from "@/components/attendee/AttendeeScreens";
import { GatePassView } from "@/components/tickets/GatePassView";
import { getPass } from "@/data/passes";

/**
 * `ticketId` is either a ticket uuid (the QR value, e.g. 8b1dd4f2-5c3a-…) for a single-ticket deep link,
 * or an order code (e.g. TXL-20260315-2FA59) where `?ticket=2` opens the second pass.
 */
interface GatePassPageProps {
  params: Promise<{ ticketId: string }>;
  searchParams: Promise<{ ticket?: string }>;
}

export async function generateMetadata({ params }: GatePassPageProps): Promise<Metadata> {
  const { ticketId } = await params;
  return { title: `Gate Pass ${ticketId.toUpperCase()} | TixOza`, robots: { index: false } };
}

// Pass state depends on the current date, so render per request.
export const dynamic = "force-dynamic";

const isDev = process.env.NODE_ENV !== "production";
const TICKET_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function GatePassPage({ params, searchParams }: GatePassPageProps) {
  const { ticketId } = await params;
  const { ticket } = await searchParams;
  // Design passes (TIX-9482-A1 …) stay reachable in development for visual QA of every state.
  const mock = isDev ? getPass(ticketId.toUpperCase()) : null;
  const id = decodeURIComponent(ticketId);

  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <RequireAuth>
        {mock ? (
          <GatePassView pass={mock} showPreview />
        ) : TICKET_UUID.test(id) ? (
          <TicketPassScreen uuid={id.toLowerCase()} />
        ) : (
          <GatePassScreen orderCode={id} ticket={Number(ticket) || 1} />
        )}
      </RequireAuth>
    </div>
  );
}

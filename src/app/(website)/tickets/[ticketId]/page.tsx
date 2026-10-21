import React from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { notFound } from "next/navigation";
import { GatePassView } from "@/components/tickets/GatePassView";
import { getPass } from "@/data/passes";

interface GatePassPageProps {
  params: Promise<{ ticketId: string }>;
}

export async function generateMetadata({ params }: GatePassPageProps): Promise<Metadata> {
  const { ticketId } = await params;
  return { title: `Gate Pass ${ticketId.toUpperCase()} | TixOza`, robots: { index: false } };
}

// Pass state depends on the current date, so render per request.
export const dynamic = "force-dynamic";

export default async function GatePassPage({ params }: GatePassPageProps) {
  const { ticketId } = await params;
  const pass = getPass(ticketId.toUpperCase());
  if (!pass) notFound();

  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <RequireAuth>
        <GatePassView pass={pass} showPreview={process.env.NODE_ENV !== "production"} />
      </RequireAuth>
    </div>
  );
}

import React from "react";
import type { Metadata } from "next";
import { LegalDocument, type LegalSection } from "@/components/content/LegalDocument";

export const metadata: Metadata = {
  title: "Terms & Conditions | TixOza",
  description: "The terms that apply when you use TixOza to book or host events.",
};

const SECTIONS: LegalSection[] = [
  {
    id: "about",
    title: "About these terms",
    body: [
      "These Terms & Conditions apply when you use the TixOza website and services to browse, book or host events. By creating an account or booking a ticket, you agree to them.",
      "TixOza provides the platform that connects attendees with event organizers. Each event is run by its organizer, who is responsible for the event itself.",
    ],
  },
  {
    id: "account",
    title: "Your account",
    body: [
      "You need an account to book tickets or host events. Please keep your details accurate and your password private. You are responsible for activity on your account.",
      ["You must be at least 18, or have a parent or guardian's permission, to book.", "One person may not hold several accounts to get around ticket limits.", "We may suspend accounts that break these terms or are used for fraud."],
    ],
  },
  {
    id: "booking",
    title: "Booking tickets",
    body: [
      "Prices, fees and taxes are shown at checkout before you pay. Tickets are held for a short time while you complete payment; if the payment isn't completed in time, the hold is released.",
      "A booking is confirmed once payment succeeds and your tickets appear in My Tickets. Each ticket has a QR gate pass that can be used for entry once.",
      ["Ticket types may have a limit per order and a sale window set by the organizer.", "Tickets may not be resold for profit or used for commercial purposes without the organizer's consent."],
    ],
  },
  {
    id: "cancellations",
    title: "Cancellations and refunds",
    body: [
      "Whether a booking can be cancelled depends on the event's refund policy, which is shown on the event page. For refundable events, the refund amount is shown before you confirm a cancellation.",
      "If an organizer cancels an event, paid bookings are refunded to the original payment method. Refunds can take a few working days to reach you, depending on your bank or payment provider.",
    ],
  },
  {
    id: "entry",
    title: "Event entry",
    body: [
      "Show your QR gate pass at the venue. A pass that has already been scanned, cancelled or refunded cannot be used again. Organizers and venues may set their own entry rules, such as age limits or ID checks, and may refuse entry if these are not met.",
    ],
  },
  {
    id: "organizers",
    title: "Hosting events",
    body: [
      "Organizers must provide accurate event details, complete identity (KYC) verification and add valid payout details before receiving payouts.",
      ["Organizers are responsible for delivering the event as described and for honouring their stated refund policy.", "Platform fees are published on the pricing page and deducted from ticket sales.", "Events may be reviewed, and those that break these terms or the law may be removed."],
    ],
  },
  {
    id: "conduct",
    title: "Acceptable use",
    body: [["Don't misuse the platform, attempt to access other accounts or interfere with its security.", "Don't copy, scrape or resell tickets or content from TixOza.", "Don't post false, offensive or unlawful content in events or reviews."]],
  },
  {
    id: "liability",
    title: "Liability",
    body: [
      "TixOza is not responsible for the content, quality or safety of events run by organizers. To the extent allowed by law, our liability for any booking is limited to the amount you paid for it.",
    ],
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: ["We may update these terms from time to time. When we do, we'll change the date at the top of this page. Continuing to use TixOza after a change means you accept the updated terms."],
  },
  {
    id: "law",
    title: "Governing law",
    body: ["These terms are governed by the laws of India, and disputes are subject to the jurisdiction of the courts of India."],
  },
];

export default function TermsPage() {
  return (
    <LegalDocument
      eyebrow="Legal"
      title="Terms & Conditions"
      intro="The rules that apply when you book or host events on TixOza. Please read them carefully."
      updated="2026-11-24"
      sections={SECTIONS}
    />
  );
}

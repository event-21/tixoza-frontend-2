import type { Booking } from "@/data/bookings";
import { ticketQrValue } from "@/data/bookings";

const fmt = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));

/**
 * Builds a one-page PDF e-ticket with a scannable QR code and downloads it.
 * Libraries are loaded on demand so they stay out of the page bundle.
 */
export async function downloadTicketPdf(booking: Booking, attendeeName: string, opts: { voidLabel?: string } = {}) {
  const [{ jsPDF }, qrModule] = await Promise.all([import("jspdf"), import("qrcode-generator")]);
  const qrcode = (qrModule as unknown as { default: typeof import("qrcode-generator") }).default ?? qrModule;

  const doc = new jsPDF({ unit: "mm", format: "a5" });
  const W = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(66, 24, 36);
  doc.rect(0, 0, W, 26, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("TixOza E-Ticket", 12, 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Booking ID: ${booking.bookingId}`, 12, 20);

  // Event details
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(doc.splitTextToSize(booking.title, W - 24), 12, 38);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  const lines = [
    `Date: ${fmt(booking.startsAt)} IST`,
    `Venue: ${booking.venueLine}`,
    `Passes: ${booking.ticketsLabel}`,
    `Primary attendee: ${attendeeName}`,
  ];
  lines.forEach((l, i) => doc.text(doc.splitTextToSize(l, W - 24), 12, 52 + i * 7));

  // QR code drawn as vector squares, so it stays sharp when printed
  const qr = qrcode(0, "M");
  qr.addData(ticketQrValue(booking));
  qr.make();
  const count = qr.getModuleCount();
  const size = 60;
  const cell = size / count;
  const x0 = (W - size) / 2;
  const y0 = 86;
  doc.setFillColor(0, 0, 0);
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) doc.rect(x0 + c * cell, y0 + r * cell, cell + 0.02, cell + 0.02, "F");
    }
  }

  const voidLabel = opts.voidLabel ?? (booking.tab === "cancelled" ? "CANCELLED - NOT VALID" : undefined);
  if (voidLabel) {
    // Stamp cancelled passes so a printed copy can't be mistaken for a valid ticket.
    doc.setDrawColor(220, 38, 38);
    doc.setLineWidth(0.8);
    doc.setTextColor(220, 38, 38);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text(voidLabel, W / 2, y0 + size / 2, { align: "center", angle: 20 });
    doc.setFont("helvetica", "normal");
  }

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Show this QR at the turnstile. Carry a government photo ID matching the attendee name.", W / 2, y0 + size + 8, {
    align: "center",
    maxWidth: W - 24,
  });
  doc.setTextColor(199, 63, 80);
  doc.text("100% TixOZA Buyer Guarantee & Entry Shield", W / 2, y0 + size + 18, { align: "center" });

  doc.save(`TixOza-${booking.bookingId}.pdf`);
}

export interface CreditNote {
  noteNo: string;
  /** Left out for order-level documents (Orders / Payments page) */
  ticketId?: string;
  bookingId: string;
  eventTitle: string;
  attendeeName: string;
  tierName: string;
  amount: number;
  refundTo: string;
  reference: string;
  /** "receipt" prints a payment receipt for an archived (expired) pass instead of a refund note;
   *  "invoice" a GST tax invoice for a paid order */
  kind?: "creditNote" | "receipt" | "invoice";
  /** Replaces the kind's default footnote */
  footnote?: string;
}

const DOC_TEXT = {
  creditNote: {
    title: "Credit Note",
    via: "Refunded to",
    amount: "Amount refunded",
    footnote: "The ticket's admission token has been invalidated. Refunds usually reflect within 5-7 working days.",
  },
  receipt: {
    title: "Payment Receipt",
    via: "Paid via",
    amount: "Amount paid",
    footnote: "The event has concluded and this pass is archived. Amount includes ticket price, platform fee and taxes.",
  },
  invoice: {
    title: "GST Tax Invoice",
    via: "Paid via",
    amount: "Total paid (incl. GST)",
    footnote: "Digitally stamped under Gujarat State GST (SGST 9% + CGST 9%). Valid as a tax receipt for attendees and registered enterprises.",
  },
};

/** One-page refund credit note for a refunded pass, a payment receipt for an archived one, or an order's GST invoice. */
export async function downloadCreditNotePdf(note: CreditNote) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a5" });
  const W = doc.internal.pageSize.getWidth();
  const inr = (n: number) => `INR ${n.toLocaleString("en-IN")}`;

  doc.setFillColor(66, 24, 36);
  doc.rect(0, 0, W, 26, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  const text = DOC_TEXT[note.kind ?? "creditNote"];
  doc.text(text.title, 12, 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`No. ${note.noteNo}  •  TixOza`, 12, 20);

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(doc.splitTextToSize(note.eventTitle, W - 24), 12, 38);

  const rows: [string, string][] = [
    ...(note.ticketId ? [["Ticket ID", note.ticketId] as [string, string]] : []),
    ["Order ID", note.bookingId],
    ["Attendee", note.attendeeName],
    ["Ticket tier", note.tierName],
    [text.via, note.refundTo],
    ["Reference", note.reference],
  ];
  doc.setFontSize(10);
  rows.forEach(([k, v], i) => {
    const y = 52 + i * 8;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(k, 12, y);
    doc.setTextColor(15, 23, 42);
    doc.text(v, W - 12, y, { align: "right" });
  });

  doc.setDrawColor(226, 232, 240);
  doc.line(12, 104, W - 12, 104);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(text.amount, 12, 114);
  doc.setTextColor(199, 63, 80);
  doc.text(inr(note.amount), W - 12, 114, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(note.footnote ?? text.footnote, 12, 128, {
    maxWidth: W - 24,
  });

  const file = { creditNote: "CreditNote", receipt: "Receipt", invoice: "Invoice" }[note.kind ?? "creditNote"];
  doc.save(`TixOza-${file}-${note.ticketId ?? note.noteNo}.pdf`);
}

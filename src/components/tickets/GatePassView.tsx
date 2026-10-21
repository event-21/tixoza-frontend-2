"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "react-qr-code";
import {
  ArchiveRestore,
  Banknote,
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCheck,
  CheckCircle2,
  Ban,
  CircleCheck,
  CircleHelp,
  CircleMinus,
  CircleAlert,
  CircleX,
  Clock,
  ClockFading,
  Download,
  ExternalLink,
  Headset,
  History,
  Images,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  Printer,
  ReceiptText,
  ScanLine,
  Send,
  ShieldCheck,
  SunMedium,
  Ticket,
  Wallet,
  Zap,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/data/events";
import { formatTime } from "@/data/eventDetails";
import { expiresAt, paidFor, refundFor, type GatePass, type PassState } from "@/data/passes";
import { directionsUrl } from "@/lib/eventLinks";
import { downloadCreditNotePdf, downloadTicketPdf } from "@/lib/ticketPdf";
import { RefundIcon } from "@/components/ui/RefundIcon";

const longDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric" })
    .format(new Date(iso))
    .replace(/^(\w+) /, "$1, ");
const dayMonthYear = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

const PREVIEW: { state: PassState; label: string }[] = [
  { state: "valid", label: "Valid" },
  { state: "scanned", label: "Already Scanned" },
  { state: "cancelled", label: "Cancelled" },
  { state: "refunded", label: "Refunded" },
  { state: "expired", label: "Expired" },
];

const EYEBROW: Record<string, string> = {
  music: "Live Showcase",
  sports: "Match Day",
  navratri: "Garba Night",
  comedy: "Comedy Night",
  food: "Food Festival",
  workshop: "Workshop",
};

interface StateConfig {
  badge: { label: string; icon: React.ElementType; cls: string };
  hero: string;
  /** Keeps the live-pass hints and utilities styling (design shows these for scanned/cancelled) */
  live?: boolean;
  /** Status card laid over a blurred QR */
  overlay?: {
    icon: React.ElementType;
    title: string;
    titleCls: string;
    accent: (p: GatePass) => string;
    detail: (p: GatePass) => string;
    detailCls: string;
    qrCls: string;
  };
  /** Shown instead of the brightness tip */
  warning?: { text: string; tone: "brand" | "muted"; icon?: React.ElementType };
  /** Replaces the "Verifiable Pass Token" / "v2.4 SECURE" footers */
  voidLabel?: string;
  voidIcon?: React.ElementType;
  /** Stamp printed on the offline PDF */
  pdfVoid?: string;
  /** Post-event utility buttons: refund (credit note, save offline) or archive (receipt, memories) */
  utilities?: "refund" | "archive";
  /** Message shown when wallet/transfer are tapped on a pass that can't use them */
  locked?: { wallet: string; transfer: string };
  pill: { label: string; cls: string };
  text: (p: GatePass) => string;
  clearance: { icon: React.ElementType; iconCls: string; title: string; sub: (p: GatePass) => string };
}

const ACTIVE_HERO = "bg-[linear-gradient(118deg,#5a1a2b_0%,#9b2c3f_55%,#c73f50_100%)]";
const gates = (p: GatePass) => (p.event.venue.gates ? ` ${p.event.venue.gates}` : "");

/**
 * Turnstile scan record for the "already scanned" state. Placeholder until the turnstile
 * API reports real scans: 42 minutes before show time at the first listed gate.
 */
const scanInfo = (p: GatePass) => {
  const gate = p.event.venue.gates?.match(/Gate \d+/)?.[0] ?? "Main Gate";
  const at = new Date(new Date(p.booking.startsAt).getTime() - 42 * 60_000).toISOString();
  return { gate, turnstile: `${gate} Turnstile 02`, day: longDay(p.booking.startsAt), time: formatTime(at) };
};

const STATES: Record<PassState, StateConfig> = {
  valid: {
    badge: { label: "VALID", icon: CheckCircle2, cls: "bg-white text-emerald-700 [&_svg]:text-emerald-600" },
    hero: ACTIVE_HERO,
    pill: { label: "Active Pass", cls: "bg-emerald-100 text-emerald-700" },
    text: (p) =>
      `This digital pass is confirmed and ready for optical turnstile scan at ${p.event.venue.name}${gates(p)}. Ensure your screen brightness is set to high upon approaching the admission marshal.`,
    clearance: {
      icon: ShieldCheck,
      iconCls: "bg-emerald-50 text-emerald-600",
      title: "Security Clearance Verified",
      sub: () => "Validated via TixOZA Turnstile Hub",
    },
  },
  scanned: {
    badge: { label: "ALREADY SCANNED", icon: CheckCheck, cls: "bg-white tracking-[0.06em] text-emerald-700 [&_svg]:text-emerald-600" },
    hero: ACTIVE_HERO,
    live: true,
    overlay: {
      icon: CircleCheck,
      title: "Pass Already Scanned",
      titleCls: "max-w-[130px]",
      accent: (p) => `${scanInfo(p).turnstile} • Check-in Recorded`,
      detail: (p) => `${scanInfo(p).day} • ${scanInfo(p).time} IST`,
      detailCls: "whitespace-nowrap",
      qrCls: "opacity-40 blur-[3px]",
    },
    locked: {
      wallet: "This pass has already been used for entry, so it can't be added to a wallet.",
      transfer: "A pass that has already been scanned can't be transferred.",
    },
    pill: { label: "Entry Recorded", cls: "bg-emerald-100 text-emerald-700" },
    text: (p) => {
      const s = scanInfo(p);
      return `This ticket was successfully scanned at ${s.turnstile} on ${s.day} at ${s.time} IST. Duplicate entry with this pass is strictly restricted.`;
    },
    clearance: {
      icon: BadgeCheck,
      iconCls: "bg-slate-100 text-emerald-700",
      title: "Turnstile Scan Verified",
      sub: (p) => `Scanned at ${p.event.venue.name} ${scanInfo(p).gate}`,
    },
  },
  cancelled: {
    badge: { label: "Cancelled", icon: CircleX, cls: "bg-white text-brand-accent [&_svg]:text-brand-accent" },
    hero: ACTIVE_HERO,
    live: true,
    overlay: {
      icon: Ban,
      title: "Ticket Cancelled",
      titleCls: "",
      accent: () => "Pass Voided • Not Valid for Admission",
      detail: (p) => `Booking ${p.booking.bookingId} Cancelled`,
      detailCls: "max-w-[150px]",
      qrCls: "opacity-20 blur-[3px]",
    },
    warning: { text: "Turnstile admission rejected for cancelled passes", tone: "brand" },
    pdfVoid: "CANCELLED - NOT VALID",
    locked: {
      wallet: "This pass was cancelled, so it can't be added to a wallet.",
      transfer: "Cancelled passes can't be transferred.",
    },
    pill: { label: "Booking Cancel", cls: "bg-rose-100 text-brand-accent" },
    text: (p) =>
      `This digital ticket was cancelled on request and the admission token has been invalidated. Entry at ${p.event.venue.name} turnstiles with this pass will not be permitted.`,
    clearance: {
      icon: CircleMinus,
      iconCls: "bg-rose-100 text-brand-accent",
      title: "Cancellation Processed & Logged",
      sub: (p) => `Ticket ID ${p.ticketId} voided • Refund tracking in My Tickets`,
    },
  },
  refunded: {
    badge: { label: "Refunded", icon: RefundIcon, cls: "bg-white text-brand-accent [&_svg]:text-brand-accent" },
    hero: ACTIVE_HERO,
    live: true,
    overlay: {
      icon: RefundIcon,
      title: "Ticket Cancelled",
      titleCls: "tracking-[0.04em] whitespace-nowrap",
      accent: () => "Amount Recredited to Source • Pass Voided",
      detail: (p) => `Txn ID: ${refundFor(p).txnId} • Order ${p.booking.bookingId}`,
      detailCls: "max-w-[170px]",
      qrCls: "opacity-20 blur-[3px]",
    },
    warning: { text: "Turnstile admission rejected for refunded passes", tone: "muted" },
    voidLabel: "Voided / Refund Settled",
    pdfVoid: "REFUNDED - NOT VALID",
    utilities: "refund",
    pill: { label: "Refund Processed", cls: "bg-rose-100 text-brand-accent" },
    text: () =>
      "The purchase price for this digital pass has been refunded to the original payment method. Turnstile access token has been invalidated and cannot be used for admission.",
    clearance: {
      icon: Banknote,
      iconCls: "bg-rose-100 text-brand-accent",
      title: "Refund Settlement Completed",
      sub: (p) => {
        const r = refundFor(p);
        return `Amount ${formatPrice(r.amount)} recredited to ${r.source} • Ref #${r.reference}`;
      },
    },
  },
  expired: {
    badge: { label: "EXPIRED", icon: Clock, cls: "bg-white text-brand-accent [&_svg]:text-brand-accent" },
    hero: ACTIVE_HERO,
    live: true,
    overlay: {
      icon: ClockFading,
      title: "Ticket Expired",
      titleCls: "tracking-[0.06em] whitespace-nowrap",
      accent: () => "Event Concluded • Admission Window Closed",
      detail: (p) => `Pass Expired on ${longDay(expiresAt(p))} • ${formatTime(expiresAt(p))} IST`,
      detailCls: "max-w-[160px]",
      qrCls: "opacity-10 blur-[3px]",
    },
    warning: { text: "Turnstile admission rejected for expired passes", tone: "muted", icon: Clock },
    voidLabel: "Event Concluded / Archived Pass",
    voidIcon: ArchiveRestore,
    pdfVoid: "EXPIRED - NOT VALID",
    utilities: "archive",
    pill: { label: "Pass Expired", cls: "bg-[#FFDAD6] text-brand-deep" },
    text: (p) =>
      `This digital ticket expired following the conclusion of ${p.event.title}. Optical turnstile access tokens are automatically archived after the gate admission window closes.`,
    clearance: {
      icon: ClockFading,
      iconCls: "bg-[#FFDAD6] text-brand-accent",
      title: "Admission Closed",
      sub: (p) =>
        `Validity period ended on ${dayMonthYear(expiresAt(p))} at ${formatTime(expiresAt(p))} IST • Event archived in My Tickets history.`,
    },
  },
};

const TOKEN_MS = 15_000;

interface GatePassViewProps {
  pass: GatePass;
  showPreview: boolean;
}

export function GatePassView({ pass, showPreview }: GatePassViewProps) {
  const [state, setState] = useState<PassState>(pass.state);
  const [token, setToken] = useState(0);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [transfer, setTransfer] = useState({ name: "", phone: "" });
  const [transferError, setTransferError] = useState<string | null>(null);
  const [transferredTo, setTransferredTo] = useState<string | null>(null);

  const cfg = STATES[state];
  const active = state === "valid";
  // Scanned and cancelled passes keep the live look (hints, footer, utilities) per the design.
  const liveLook = active || Boolean(cfg.live);
  const overlay = cfg.overlay;
  const { event, booking } = pass;
  const venueTitle = event.venue.subArea ? `${event.venue.name}, ${event.venue.subArea}` : event.venue.name;
  const gateEntry = event.venue.gates ? `${event.venue.gates} Entry` : "Main Entry";
  const firstGate = event.venue.gates?.match(/Gate \d+/)?.[0] ?? "the main gate";

  // Rotating admission token: the QR payload changes every 15s so screenshots go stale.
  useEffect(() => {
    if (!active) return;
    const tick = () => setToken(Math.floor(Date.now() / TOKEN_MS));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [active]);

  const flash = (msg: string) => {
    setNote(msg);
    window.setTimeout(() => setNote(null), 2600);
  };

  const saveOffline = async () => {
    setSaving(true);
    try {
      await downloadTicketPdf(booking, pass.attendeeName, { voidLabel: cfg.pdfVoid });
    } finally {
      setSaving(false);
    }
  };

  const downloadReceipt = () => {
    const digits = booking.bookingId.replace(/\D/g, "");
    void downloadCreditNotePdf({
      kind: "receipt",
      noteNo: `RC-${digits}-${pass.ticketId.split("-A")[1] ?? "1"}`,
      ticketId: pass.ticketId,
      bookingId: booking.bookingId,
      eventTitle: event.title,
      attendeeName: pass.attendeeName,
      tierName: pass.tierName,
      amount: paidFor(pass),
      refundTo: refundFor(pass).source,
      reference: `PAY-${digits}-TXN`,
    });
  };

  const downloadCreditNote = () => {
    const r = refundFor(pass);
    void downloadCreditNotePdf({
      noteNo: r.reference,
      ticketId: pass.ticketId,
      bookingId: booking.bookingId,
      eventTitle: event.title,
      attendeeName: pass.attendeeName,
      tierName: pass.tierName,
      amount: r.amount,
      refundTo: r.source,
      reference: r.txnId,
    });
  };

  const submitTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (transfer.name.trim().length < 2) return setTransferError("Enter the recipient's full name");
    if (!/^(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}$/.test(transfer.phone.trim()))
      return setTransferError("Enter a valid 10-digit mobile number");
    setTransferError(null);
    setTransferredTo(transfer.name.trim());
  };

  const utility =
    "flex h-11 sm:h-9 items-center justify-center gap-2 rounded-lg text-xs font-medium transition active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-6 sm:pt-12 pb-12 xl:pb-[50px] print:p-0">
      {/* Title row */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <nav aria-label="Breadcrumb" className="text-[10px] text-slate-900 print:hidden">
            <Link href="/tickets" className="hover:text-brand-accent">
              My Tickets
            </Link>
            <span className="mx-1 text-slate-400">/</span>
            <span className="text-brand-accent" aria-current="page">
              {pass.ticketId}
            </span>
          </nav>
          <h1 className="mt-0.5 text-[28px] sm:text-4xl font-bold leading-10 tracking-[-0.02em] text-slate-900">
            Individual Gate Pass
          </h1>
        </div>
        {showPreview && (
          <div
            role="tablist"
            aria-label="Preview pass state"
            className="-mx-4 flex items-center gap-1 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:w-fit sm:rounded-full sm:bg-[#FDE8EE] sm:p-1.5 print:hidden"
          >
            <span className="shrink-0 px-2 text-[10px] text-slate-600">Preview State:</span>
            {PREVIEW.map((p) => (
              <button
                key={p.state}
                type="button"
                role="tab"
                aria-selected={state === p.state}
                onClick={() => setState(p.state)}
                className={`h-6 shrink-0 rounded-full px-3 text-[10px] transition-colors cursor-pointer ${
                  state === p.state ? "bg-brand-accent font-medium text-white" : "text-slate-600 hover:text-brand-accent"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 sm:mt-[29px] grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[608px_579px] xl:gap-[53px]">
        {/* Pass */}
        <section aria-label="Gate pass" className="rounded-2xl border border-slate-200 bg-white">
          <div className={`rounded-2xl ${cfg.hero} p-5 sm:p-6 sm:pb-[26px] text-white`}>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2.5 text-base font-semibold">
                <span className="grid size-8 place-items-center rounded-lg bg-white/15">
                  <Ticket className="size-4" aria-hidden="true" />
                </span>
                TixOZA PASS
              </span>
              <span className={`inline-flex h-6 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${cfg.badge.cls}`}>
                <cfg.badge.icon className="size-3.5" aria-hidden="true" />
                {cfg.badge.label}
              </span>
            </div>
            <span className="mt-[27px] flex w-fit h-4 items-center rounded-full bg-black/25 px-2.5 text-[10px] uppercase tracking-[0.08em] text-white/90">
              {EYEBROW[event.category] ?? "Live Event"}
            </span>
            <h2 className="mt-1.5 max-w-[400px] text-[28px] sm:text-[34px] font-bold leading-9 sm:leading-[45px] tracking-[-0.01em]">
              {event.title}
            </h2>
            <p className="mt-[5px] flex flex-wrap items-center gap-x-2 leading-5 text-white/80">
              <span className="text-base leading-5 font-semibold text-white">{pass.tierName}</span>
              <span className="size-1 rounded-full bg-white/60" aria-hidden="true" />
              <span className="text-xs">{pass.passNote}</span>
            </p>
          </div>

          <div className="mx-6 mt-2.5 border-t-2 border-dashed border-rose-100" aria-hidden="true" />

          <div className="px-4 sm:px-6 pb-4 sm:pb-5">
            {/* QR */}
            <div className="relative mx-auto mt-[26px] size-[255px]">
              <div
                className={`absolute rounded-lg bg-white ${
                  overlay
                    ? "inset-4 border border-slate-100 shadow-[0_4px_16px_rgba(15,23,42,0.06)]"
                    : "-inset-2 shadow-[0_8px_30px_rgba(15,23,42,0.08)]"
                }`}
                aria-hidden="true"
              />
              {(["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "left-0 bottom-0 border-l-2 border-b-2", "right-0 bottom-0 border-r-2 border-b-2"] as const).map(
                (pos) => (
                  <span key={pos} className={`absolute size-5 border-brand-accent ${pos}`} aria-hidden="true" />
                )
              )}
              <div
                className={`absolute inset-[34px] grid place-items-center ${
                  active ? "" : overlay ? overlay.qrCls : "opacity-20"
                }`}
              >
                <QRCode
                  // A voided/used pass shows a decorative low-density code (as in the design) instead of
                  // the live admission token, so the blurred image can't be scanned or reused.
                  value={overlay ? "TIXOZA VOID" : (pass.qrValue ?? `TIXOZA|${pass.ticketId}|${booking.bookingId}|${token}`)}
                  size={187}
                  level={overlay ? "L" : "H"}
                  fgColor="#0f172a"
                  title={`Entry QR for ${pass.ticketId}`}
                />
                {/* Brand mark in the centre; level H error correction keeps the code scannable */}
                {!overlay && (
                  <span className="absolute grid size-10 place-items-center rounded-lg border-4 border-white bg-brand-accent text-white">
                    <Plus className="size-5 stroke-[3]" aria-hidden="true" />
                  </span>
                )}
              </div>
              {overlay && (
                <div className="absolute inset-x-6 top-[61px] flex flex-col items-center text-center" role="status">
                  <span className="grid size-9 place-items-center rounded-full bg-rose-100 text-brand-accent">
                    <overlay.icon className="size-5" aria-hidden="true" />
                  </span>
                  <p className={`mt-[11px] text-base font-bold uppercase leading-5 text-slate-900 ${overlay.titleCls}`}>
                    {overlay.title}
                  </p>
                  <p className="mt-1 max-w-[140px] text-[10px] leading-[14px] text-brand-accent">{overlay.accent(pass)}</p>
                  <p className={`mt-0.5 text-xs leading-[18px] text-slate-600 ${overlay.detailCls}`}>{overlay.detail(pass)}</p>
                </div>
              )}
            </div>

            <p className="mx-auto mt-[18px] flex h-[26px] w-fit items-center gap-2 rounded-full bg-rose-100 px-4 text-xs text-brand-accent">
              <ScanLine className="size-3.5" aria-hidden="true" />
              {liveLook ? "Show this QR code at the venue entrance." : "This QR code can no longer be used for entry."}
            </p>
            {cfg.warning ? (
              <p
                role="alert"
                className={`mt-2.5 flex items-center justify-center gap-1.5 text-[10px] ${
                  cfg.warning.tone === "brand" ? "text-brand-accent" : "text-slate-600"
                }`}
              >
                {React.createElement(cfg.warning.icon ?? CircleAlert, { className: "size-3.5", "aria-hidden": true })}
                {cfg.warning.text}
              </p>
            ) : (
              <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
                <SunMedium className="size-3.5" aria-hidden="true" />
                Turn up screen brightness for speedier gate scan
              </p>
            )}

            {/* Details */}
            <div className="mt-[22px] rounded-xl bg-[#FDE8EE] px-4 sm:px-6 py-5 sm:pt-5 sm:pb-6">
              <div className="flex items-start justify-between gap-4 border-b border-rose-200 pb-2.5">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.08em] text-slate-600">Attendee Name</p>
                  <p className="text-base font-semibold text-slate-900">{pass.attendeeName}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-[0.08em] text-slate-600">Ticket ID</p>
                  <p className="text-base font-semibold tracking-wide text-brand-accent">{pass.ticketId}</p>
                </div>
              </div>

              <dl className="mt-[22px] space-y-[13px]">
                <div className="flex gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-brand-accent">
                    <CalendarDays className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.08em] text-slate-600">Date &amp; Timing</dt>
                    <dd className="mt-0.5 text-base font-semibold text-slate-900">
                      {longDay(booking.startsAt)} • {formatTime(booking.startsAt)} IST
                    </dd>
                    <dd className="mt-0.5 text-xs text-slate-600">{event.gatesNote ?? event.scheduleNote}</dd>
                  </div>
                </div>
                <div className="flex gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-brand-accent">
                    <MapPin className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.08em] text-slate-600">Venue &amp; Entry Point</dt>
                    <dd className="mt-0.5 text-base font-semibold text-slate-900">{venueTitle}</dd>
                    <dd className="mt-0.5 text-xs text-brand-accent">Ahmedabad • {gateEntry}</dd>
                  </div>
                </div>
              </dl>

              <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-rose-200 pt-3 text-[10px]">
                <span className="text-slate-600">
                  Order ID: <span className="text-slate-900">{booking.bookingId}</span>
                </span>
                <span className="flex items-center gap-1 text-slate-600">
                  {cfg.voidLabel ? (
                    <>
                      {cfg.voidIcon ? (
                        <cfg.voidIcon className="size-3.5 text-brand-accent" aria-hidden="true" />
                      ) : (
                        <RefundIcon className="size-3.5 text-brand-accent" />
                      )}
                      {cfg.voidLabel}
                    </>
                  ) : (
                    <>
                      <BadgeCheck className="size-3.5 text-emerald-600" aria-hidden="true" />
                      Verifiable Pass Token
                    </>
                  )}
                </span>
              </div>
            </div>

            <div className="mt-[11px] flex items-center justify-between text-[10px] text-slate-500">
              <span className="flex items-center gap-1">
                <Zap className="size-3.5" aria-hidden="true" />
                {liveLook ? "Live admission token updates every 15s" : "Admission token paused"}
              </span>
              <span>{cfg.voidLabel ?? "v2.4 SECURE"}</span>
            </div>
          </div>
        </section>

        {/* Side column */}
        <div className="flex flex-col gap-6 sm:gap-[31px] print:hidden">
          <section aria-labelledby="admission-title" className="rounded-2xl border border-slate-200 bg-white p-5 sm:px-6 sm:py-[22px]">
            <div className="flex items-center justify-between gap-3">
              <h2 id="admission-title" className="text-base font-semibold text-slate-900">
                Admission Status
              </h2>
              <span className={`inline-flex h-[22px] items-center rounded-full px-3 text-[10px] font-semibold ${cfg.pill.cls}`}>
                {cfg.pill.label}
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-[15px] text-slate-700">{cfg.text(pass)}</p>
            <div className="mt-5 flex items-center gap-3 rounded-xl bg-[#FDE8EE] px-3 py-3 sm:py-0 sm:h-[58px]">
              <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${cfg.clearance.iconCls}`}>
                <cfg.clearance.icon className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-900">{cfg.clearance.title}</p>
                <p className="mt-0.5 text-xs text-slate-700">{cfg.clearance.sub(pass)}</p>
              </div>
            </div>
          </section>

          <section aria-labelledby="utilities-title" className="rounded-2xl border border-slate-200 bg-white p-5 sm:px-6 sm:py-[22px]">
            <h2 id="utilities-title" className="text-base font-semibold text-slate-900">
              Pass Utilities
            </h2>
            {cfg.utilities === "archive" ? (
              <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-3 sm:gap-x-5 sm:gap-y-4">
                <button type="button" onClick={downloadReceipt} className={`${utility} bg-brand-accent text-white hover:opacity-95`}>
                  <Download className="size-4" aria-hidden="true" />
                  Download Receipt
                </button>
                <button
                  type="button"
                  onClick={() => flash(`${event.title} saved to your Memories in My Tickets.`)}
                  className={`${utility} bg-[#FDE8EE] text-slate-900 hover:bg-rose-100`}
                >
                  <Images className="size-4" aria-hidden="true" />
                  Add to Memory
                </button>
                <Link href="/tickets" className={`${utility} bg-[#FDE8EE] text-slate-900 hover:bg-rose-100`}>
                  <History className="size-4" aria-hidden="true" />
                  Booking History
                </Link>
                <a href="tel:+917940008800" className={`${utility} bg-[#FDE8EE] text-slate-900 hover:bg-rose-100`}>
                  <CircleHelp className="size-4" aria-hidden="true" />
                  Helpdesk
                </a>
              </div>
            ) : cfg.utilities === "refund" ? (
              <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-3 sm:gap-x-5 sm:gap-y-4">
                <button
                  type="button"
                  onClick={downloadCreditNote}
                  className={`${utility} bg-brand-accent text-white hover:opacity-95`}
                >
                  <ReceiptText className="size-4" aria-hidden="true" />
                  Receipt / Credit Note
                </button>
                <button type="button" onClick={saveOffline} disabled={saving} className={`${utility} bg-[#FDE8EE] text-slate-900 hover:bg-rose-100`}>
                  {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
                  Save Offline
                </button>
                <Link href="/tickets" className={`${utility} bg-[#FDE8EE] text-slate-900 hover:bg-rose-100`}>
                  <History className="size-4" aria-hidden="true" />
                  Booking History
                </Link>
                <a href="tel:+917940008800" className={`${utility} bg-[#FDE8EE] text-slate-900 hover:bg-rose-100`}>
                  <CircleHelp className="size-4" aria-hidden="true" />
                  Helpdesk
                </a>
              </div>
            ) : (
            <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-3 sm:gap-x-5 sm:gap-y-4">
              <button
                type="button"
                onClick={saveOffline}
                disabled={saving}
                className={`${utility} text-white hover:opacity-95 ${
                  cfg.locked ? "bg-brand-accent" : "bg-[linear-gradient(97deg,#5a1a2b_0%,#C73F50_100%)]"
                }`}
              >
                {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
                Save Offline
              </button>
              <button
                type="button"
                disabled={!liveLook}
                onClick={() =>
                  flash(cfg.locked?.wallet ?? "Wallet passes unlock 4 hours before gates open — we'll notify you on WhatsApp.")
                }
                className={`${utility} bg-[#FDE8EE] text-slate-900 hover:bg-rose-100`}
              >
                <Wallet className="size-4" aria-hidden="true" />
                Add to Wallet
              </button>
              <button
                type="button"
                disabled={!liveLook || Boolean(transferredTo)}
                onClick={() =>
                  cfg.locked ? flash(cfg.locked.transfer) : setTransferOpen(true)
                }
                className={`${utility} bg-[#FDE8EE] text-slate-900 hover:bg-rose-100`}
              >
                <Send className="size-4" aria-hidden="true" />
                {transferredTo ? "Transfer Pending" : "Transfer Pass"}
              </button>
              <button type="button" onClick={() => window.print()} className={`${utility} bg-[#FDE8EE] text-slate-900 hover:bg-rose-100`}>
                <Printer className="size-4" aria-hidden="true" />
                Print Pass
              </button>
            </div>
            )}
            {note && (
              <p role="status" className="mt-3 text-center text-[11px] text-slate-500">
                {note}
              </p>
            )}
          </section>

          <section aria-labelledby="venue-title" className="rounded-2xl border border-slate-200 bg-white p-5 sm:px-6 sm:py-[22px]">
            <div className="flex items-center justify-between gap-3">
              <h2 id="venue-title" className="text-base font-semibold text-slate-900">
                Venue &amp; Entry Protocol
              </h2>
              <span className="text-[10px] font-medium text-brand-accent">Ahmedabad</span>
            </div>
            <div className="mt-2.5 flex h-[143px] flex-col items-center justify-center rounded-xl bg-[#FDE8EE] px-4 text-center">
              <span className="grid size-10 place-items-center rounded-full bg-brand-accent text-white">
                <Navigation className="size-4" aria-hidden="true" />
              </span>
              <p className="mt-2.5 text-xs font-semibold text-slate-900">{event.venue.name}</p>
              <p className="mt-0.5 text-xs text-slate-600">
                {event.venue.subArea ? `${event.venue.subArea} • ` : ""}
                {gateEntry} Deck
              </p>
            </div>
            <ul className="mt-[21px] space-y-2.5 text-xs leading-4 text-slate-700">
              <li className="flex gap-2">
                <Check className="mt-px size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
                {pass.isVip
                  ? `VIP ticket allows priority express fast-track lane at ${firstGate}.`
                  : `Use the general admission lanes at ${event.venue.gates ?? "the main gate"}.`}
              </li>
              <li className="flex gap-2">
                <Check className="mt-px size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
                <span>
                  Valid government photo ID required matching attendee name:{" "}
                  <span className="font-semibold text-slate-900">{pass.attendeeName}</span>
                </span>
              </li>
              <li className="flex gap-2">
                <Check className="mt-px size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
                Wristband will be issued immediately upon initial turnstile scan.
              </li>
            </ul>
            <div className="mt-[11px] flex flex-wrap items-center justify-between gap-2 leading-4">
              <a
                href={directionsUrl(event)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs font-semibold text-brand-accent hover:text-brand-deep"
              >
                Open in Google Maps
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
              {event.venue.coords && (
                <span className="text-[10px] text-slate-600">
                  Coordinates: {event.venue.coords[0].toFixed(4)}° N, {event.venue.coords[1].toFixed(4)}° E
                </span>
              )}
            </div>
          </section>

          <section className="flex items-center gap-3 rounded-2xl bg-[#FDE8EE] p-5 sm:p-6">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-brand-accent">
              <Headset className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900">Need Entry Assistance?</p>
              <p className="mt-0.5 max-w-[270px] text-xs leading-[18px] text-slate-600">
                Visit On-Site Helpdesk at {firstGate} or call +91 (079) 4000-8800
              </p>
            </div>
            <a
              href="tel:+917940008800"
              className="inline-flex h-6 shrink-0 items-center rounded-full bg-white px-4 text-[10px] font-semibold text-slate-900 shadow-2xs hover:text-brand-accent"
            >
              Helpdesk
            </a>
          </section>
        </div>
      </div>

      {/* Transfer */}
      <Dialog
        open={transferOpen}
        onOpenChange={(open) => {
          setTransferOpen(open);
          if (!open) setTransferError(null);
        }}
      >
        {transferredTo ? (
          <div className="py-2 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-slate-900">Transfer invite sent</h2>
            <p className="mt-1.5 text-sm text-slate-500">
              {transferredTo} will receive a WhatsApp link to accept {pass.ticketId}. Your pass stays active until they accept.
            </p>
            <button
              type="button"
              onClick={() => setTransferOpen(false)}
              className="mt-5 h-10 w-full rounded-full bg-brand-accent text-sm font-semibold text-white cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submitTransfer} noValidate>
            <h2 className="text-base font-semibold text-slate-900">Transfer {pass.ticketId}</h2>
            <p className="mt-1 text-xs text-slate-500">
              The recipient must carry a photo ID matching the name below. Transfers close 2 hours before gates open.
            </p>
            <label htmlFor="transfer-name" className="mt-4 block text-xs font-semibold text-slate-900">
              Recipient full name
            </label>
            <Input
              id="transfer-name"
              value={transfer.name}
              onChange={(e) => setTransfer({ ...transfer, name: e.target.value })}
              className="mt-1.5 h-11 rounded-lg border-slate-200 shadow-none"
              autoComplete="off"
            />
            <label htmlFor="transfer-phone" className="mt-3 block text-xs font-semibold text-slate-900">
              WhatsApp number
            </label>
            <Input
              id="transfer-phone"
              type="tel"
              inputMode="tel"
              value={transfer.phone}
              onChange={(e) => setTransfer({ ...transfer, phone: e.target.value })}
              placeholder="+91 XXXXX XXXXX"
              className="mt-1.5 h-11 rounded-lg border-slate-200 shadow-none"
              autoComplete="off"
            />
            {transferError && (
              <p role="alert" className="mt-2 text-[11px] text-red-600">
                {transferError}
              </p>
            )}
            <button
              type="submit"
              className="mt-5 h-11 w-full rounded-full bg-[linear-gradient(97deg,#5a1a2b_0%,#C73F50_100%)] text-sm font-semibold text-white cursor-pointer"
            >
              Send transfer invite
            </button>
          </form>
        )}
      </Dialog>
    </div>
  );
}

"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CircleCheck,
  CircleX,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Hash,
  Info,
  Landmark,
  Loader2,
  CheckLine,
  CreditCard,
  IndianRupee,
  MapPin,
  QrCode,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  WalletMinimal,
  Ticket,
} from "lucide-react";
import { formatPrice } from "@/data/events";
import { formatTime } from "@/data/eventDetails";
import { orderStats, type OrderStatus, type PaymentOrder } from "@/data/orders";
import { downloadCreditNotePdf } from "@/lib/ticketPdf";
import { RefundIcon } from "@/components/ui/RefundIcon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TabFade, TabIndicator, useSlidingIndicator } from "@/components/ui/SlidingTabs";

type TabId = "all" | OrderStatus;
type SortId = "recent" | "oldest" | "amount";

const TABS: { id: TabId; label: string }[] = [
  { id: "all", label: "All Orders" },
  { id: "paid", label: "Successful" },
  { id: "refunded", label: "Refunded" },
  { id: "failed", label: "Cancelled" },
];

const SORTS: { id: SortId; label: string }[] = [
  { id: "recent", label: "Most Recent" },
  { id: "oldest", label: "Oldest First" },
  { id: "amount", label: "Amount: High to Low" },
];

const SORTERS: Record<SortId, (a: PaymentOrder, b: PaymentOrder) => number> = {
  recent: (a, b) => b.createdAt.localeCompare(a.createdAt),
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
  amount: (a, b) => b.amount - a.amount,
};

/** IST day parts with en-US month names ("Sep"; en-GB now prints "Sept") */
const dayParts = (iso: string) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { weekday: get("weekday"), date: `${get("day")} ${get("month")} ${get("year")}` };
};

/** "12 Oct 2026, 4:15 PM" in IST */
const bookedOn = (iso: string) => `${dayParts(iso).date}, ${formatTime(iso)}`;

/** "Sat, 24 Oct 2026 • 6:30 PM" in IST */
const eventDay = (iso: string) => {
  const { weekday, date } = dayParts(iso);
  return `${weekday}, ${date} • ${formatTime(iso)}`;
};

const STATUS: Record<OrderStatus, { label: string; icon: React.ReactNode; text: string }> = {
  paid: { label: "Confirmed & Paid", icon: <CircleCheck className="size-3.5" aria-hidden="true" />, text: "text-brand-accent" },
  refunded: { label: "Refunded to Source", icon: <RefundIcon className="size-3.5 text-brand-accent" />, text: "text-foreground" },
  failed: { label: "Payment Failed / Cancelled", icon: <CircleX className="size-3.5" aria-hidden="true" />, text: "text-brand-accent" },
};

const label = "text-[10px] font-medium uppercase leading-3 tracking-[0.04em] text-body";
const docLink =
  "mt-[14px] inline-flex cursor-pointer items-center gap-1 text-[10px] font-medium leading-3 text-brand-accent transition hover:text-brand-deep disabled:opacity-60";
const solidBtn =
  "inline-flex h-[34px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-brand-accent dark:bg-[#c73f50] px-6 text-[13px] font-semibold text-white transition hover:bg-hex-b23546 active:scale-[0.98]";

function paymentIcon(order: PaymentOrder) {
  const cls = "size-3.5 shrink-0 text-brand-accent";
  if (order.status === "refunded") return <IndianRupee className={cls} aria-hidden="true" />;
  if (order.status === "failed") return <CircleX className="size-3.5 shrink-0 text-slate-900" aria-hidden="true" />;
  if (/bank/i.test(order.paymentMethod)) return <Landmark className={cls} aria-hidden="true" />;
  return <CreditCard className={cls} aria-hidden="true" />;
}

/** Explanation shown under Refund Details / View Details. */
function detailNote(order: PaymentOrder) {
  if (order.status === "refunded")
    return `${formatPrice(order.amount)} refund to your original payment method${order.refundRef ? ` (Ref ID #${order.refundRef})` : ""}. ${order.paymentNote}. It usually reflects within 5–7 working days.`;
  return `${order.failureReason}: this order wasn't completed, so no tickets were issued. If any amount was debited, your bank returns it within 5–7 working days.`;
}

function OrderCard({ order, userName }: { order: PaymentOrder; userName: string }) {
  const [downloading, setDownloading] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const status = STATUS[order.status];
  const failed = order.status === "failed";
  const refunded = order.status === "refunded";
  // Without an invoice number from the API a paid order gets a payment receipt, not a GST invoice.
  const docKind = refunded ? "creditNote" : order.documentNo ? "invoice" : "receipt";
  const docName = { creditNote: "Credit Note", invoice: "GST Tax Invoice", receipt: "Payment Receipt" }[docKind];

  const download = async () => {
    setDownloading(true);
    try {
      await downloadCreditNotePdf({
        kind: docKind,
        noteNo: order.documentNo ?? order.orderId,
        bookingId: order.orderId,
        eventTitle: order.title,
        attendeeName: userName,
        tierName: `${order.itemsValue} (${order.itemsNote})`,
        amount: order.amount,
        refundTo: refunded ? order.paymentMethod.replace(/^Reversed to /, "") : order.paymentMethod,
        footnote:
          docKind === "receipt" ? "Amount includes ticket price, platform fee and taxes. Show the gate pass QR at the venue entry." : undefined,
        reference: refunded && order.refundRef ? `#${order.refundRef}` : `Booked ${bookedOn(order.createdAt)}`,
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <article className="rounded-xl border border-rose-50 bg-surface px-4 pt-4 pb-5 shadow-[0_2px_4px_rgba(15,23,42,0.03)] sm:px-6 sm:pt-[23px] lg:pb-0">
      {/* Order meta + status */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-[18px] gap-y-1 text-xs leading-4 text-body">
          <p className={`flex items-center gap-1.5 font-semibold ${failed ? "" : "text-brand-accent"}`}>
            <Hash className="size-3.5 shrink-0" aria-hidden="true" />
            Order #{order.orderId}
          </p>
          <span className="max-sm:hidden" aria-hidden="true">•</span>
          <p className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
            {failed ? "Attempted" : "Booked"} on {bookedOn(order.createdAt)}
          </p>
          {(failed || order.documentNo) && (
            <>
              <span className="max-sm:hidden" aria-hidden="true">•</span>
              <p className="flex items-center gap-1.5">
                {failed ? (
                  <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                ) : refunded ? (
                  <FilePlus2 className="size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
                ) : (
                  <FileText className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                {failed ? order.failureReason : `${refunded ? "Credit Note" : "GST Invoice"} #${order.documentNo}`}
              </p>
            </>
          )}
        </div>
        <span className={`flex h-6 items-center gap-1.5 rounded-full bg-rose-50 px-3 text-xs font-medium ${status.text}`}>
          {status.icon}
          {status.label}
        </span>
      </div>

      {/* Event • items • payment • amount */}
      <div className="mt-4 grid grid-cols-2 items-center gap-x-4 gap-y-4 lg:mt-0 lg:min-h-[174px] lg:pt-[5px] lg:grid-cols-[minmax(0,520fr)_minmax(0,286fr)_minmax(0,224fr)_160px] lg:gap-0">
        <div className="col-span-2 flex items-center gap-4 lg:col-span-1">
          <img src={order.image} alt={order.title} loading="lazy" className="size-24 shrink-0 rounded-lg bg-slate-200 object-cover" />
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase leading-3 tracking-[0.04em] text-brand-accent">{order.kicker}</p>
            <h2 className="mt-0.5 text-base font-medium leading-6 text-foreground sm:max-w-[180px]">{order.title}</h2>
            <p className="mt-[5px] flex items-center gap-1 text-xs leading-4 text-body">
              <CalendarDays className="size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
              <span className={refunded ? "line-through" : ""}>{eventDay(order.startsAt)}</span>
            </p>
            <p className="mt-1 flex items-center gap-1 text-xs leading-4 text-body sm:max-w-[192px]">
              <MapPin className="size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
              <span className="truncate">{order.venue}</span>
            </p>
          </div>
        </div>

        <div className="min-w-0">
          <p className={label}>{order.itemsLabel}</p>
          <p className="mt-[5px] text-base font-medium leading-5 text-foreground">{order.itemsValue}</p>
          <p className="mt-1.5 text-xs leading-4 text-body">{order.itemsNote}</p>
          <p className={`mt-1.5 text-[10px] leading-3 ${order.itemsExtraHighlight ? "text-brand-accent" : "text-body"}`}>
            {order.itemsExtra}
          </p>
        </div>

        <div className="min-w-0">
          <p className={label}>{order.paymentLabel}</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium leading-4 text-foreground">
            {paymentIcon(order)}
            {order.paymentMethod}
          </p>
          <p className="mt-1 text-[10px] leading-3 text-body">{order.paymentNote}</p>
        </div>

        {/* Amount + actions: one row on phones, a right-aligned column from lg */}
        <div className="col-span-2 flex items-center justify-between gap-3 border-t border-rose-50 pt-4 lg:col-span-1 lg:flex-col lg:items-end lg:justify-center lg:gap-0 lg:border-0 lg:pt-0 lg:text-right">
          <div className="lg:text-right">
            <p className={label}>{failed ? "Cart Total" : refunded ? "Refund Amount" : "Total Paid"}</p>
            <p
              className={`mt-0.5 text-2xl font-bold leading-7 ${failed ? "text-body line-through decoration-2" : "text-brand-accent"}`}
            >
              {formatPrice(order.amount)}
            </p>
          </div>

          <div className="relative flex flex-col items-end lg:mt-[13px]">
            {order.status === "paid" && (
              <Link href={order.ticketHref} className={solidBtn}>
                <QrCode className="size-3.5" aria-hidden="true" />
                View Ticket
              </Link>
            )}
            {refunded && (
              <button
                type="button"
                aria-expanded={showDetails}
                onClick={() => setShowDetails((v) => !v)}
                className="inline-flex h-[31px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-rose-50 px-4 text-[13px] font-medium text-foreground transition hover:bg-rose-100"
              >
                <Info className="size-4" aria-hidden="true" />
                Refund Details
              </button>
            )}
            {failed && (
              <Link href={order.eventHref} className={`${solidBtn} px-4`}>
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Retry Booking
              </Link>
            )}

            {failed ? (
              <button
                type="button"
                aria-expanded={showDetails}
                onClick={() => setShowDetails((v) => !v)}
                className="mt-[14px] inline-flex cursor-pointer items-center gap-1 text-[10px] leading-3 text-body transition hover:text-brand-accent"
              >
                <Eye className="size-3.5" aria-hidden="true" />
                View Details
              </button>
            ) : (
              <button type="button" onClick={download} disabled={downloading} className={docLink}>
                {downloading ? (
                  <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="size-3" aria-hidden="true" />
                )}
                {docName} (PDF)
              </button>
            )}

            {showDetails && (
              <p
                role="status"
                className="absolute top-full right-0 z-10 mt-2 w-64 rounded-lg border border-rose-200 bg-surface p-3 text-left text-[11px] leading-4 text-slate-600 shadow-lg"
              >
                {detailNote(order)}
              </p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function StatCard({ icon, label: title, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex h-11 items-center gap-2.5 rounded-xl bg-surface px-3 shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
      {icon}
      <div className="min-w-0">
        <p className="whitespace-nowrap text-[10px] leading-3 text-body">{title}</p>
        <p className="mt-0.5 whitespace-nowrap text-sm font-bold leading-4 text-foreground">{value}</p>
      </div>
    </div>
  );
}

export function OrdersView({ orders, userName }: { orders: PaymentOrder[]; userName: string }) {
  const [tab, setTab] = useState<TabId>("all");
  const tabList = useRef<HTMLDivElement>(null);
  const slider = useSlidingIndicator(tabList, tab);
  const [sort, setSort] = useState<SortId>("recent");
  const [query, setQuery] = useState("");

  const stats = orderStats(orders);
  const counts = Object.fromEntries(
    TABS.map((t) => [t.id, t.id === "all" ? orders.length : orders.filter((o) => o.status === t.id).length]),
  ) as Record<TabId, number>;
  const q = query.trim().toLowerCase().replace(/^#/, "");
  const list = orders
    .filter((o) => tab === "all" || o.status === tab)
    .filter((o) => !q || [o.orderId, o.documentNo ?? "", o.title].some((s) => s.toLowerCase().includes(q)))
    .sort(SORTERS[sort]);

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-5 sm:pt-[23px] pb-12 xl:pb-[51px]">
      <nav aria-label="Breadcrumb" className="[&_a]:relative [&_a]:before:absolute [&_a]:before:-inset-x-1 [&_a]:before:-inset-y-3.5 [&_a]:before:content-[''] flex items-center gap-2 text-xs leading-4 text-body">
        <Link href="/" className="hover:text-brand-accent">
          Home
        </Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <Link href="/account" className="hover:text-brand-accent">
          Account
        </Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <span className="font-medium text-brand-accent" aria-current="page">
          Orders &amp; Payments
        </span>
      </nav>

      {/* Heading + totals */}
      <div className="mt-[9px] flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-[11px] gap-y-2">
            <h1 className="text-[30px] sm:text-4xl font-bold leading-10 tracking-[-0.02em] text-foreground">Orders / Payments</h1>
          </div>
          <p className="max-w-[620px] text-sm leading-[15px] text-body">
            Review your ticket bookings, transactions, receipts, and payment statuses.
          </p>
        </div>
        <div className="-mx-4 flex gap-[7px] overflow-x-auto px-4 py-1 scrollbar-none sm:mx-0 sm:px-0 lg:mt-[11px]">
          <StatCard
            icon={<ReceiptText className="size-4 shrink-0 text-brand-accent" aria-hidden="true" />}
            label="Total Bookings"
            value={`${stats.bookings} ${stats.bookings === 1 ? "Order" : "Orders"}`}
          />
          <StatCard
            icon={<WalletMinimal className="size-4 shrink-0 text-brand-accent" aria-hidden="true" />}
            label="Total Spent"
            value={`₹${stats.spent.toLocaleString("en-IN")}`}
          />
          <StatCard
            icon={<CheckLine className="size-4 shrink-0 text-body" aria-hidden="true" />}
            label="Payment Records"
            value={`${stats.invoices} ${stats.invoices === 1 ? "Document" : "Documents"}`}
          />
        </div>
      </div>

      {/* Tabs + search + sort */}
      <div className="mt-4 flex flex-col gap-3 lg:mt-[13px] lg:flex-row lg:items-center lg:justify-between">
        <div ref={tabList} role="tablist" aria-label="Order status" className="relative -mx-4 flex gap-1.5 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
          <TabIndicator state={slider} className="rounded-full bg-brand-accent dark:bg-[#c73f50]" />
          {TABS.map((t) => {
            const active = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="orders-panel"
                onClick={() => setTab(t.id)}
                className={`relative z-10 h-7 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 text-xs font-semibold transition-colors duration-200 ${
                  active ? `text-white ${slider.ready ? "" : "bg-brand-accent dark:bg-[#c73f50]"}` : "text-body hover:bg-rose-50 hover:text-brand-accent"
                }`}
              >
                {t.label} ({counts[t.id]})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          <label className="flex h-[30px] min-w-0 flex-1 items-center gap-2 rounded-lg bg-surface px-3 shadow-[0_2px_10px_rgba(15,23,42,0.06)] focus-within:ring-1 focus-within:ring-brand-accent sm:w-[168px] sm:flex-none">
            <Hash className="size-4 shrink-0 text-body" aria-hidden="true" />
            <span className="sr-only">Search by order or invoice number</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Order / INV #"
              className="min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-body"
            />
          </label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex h-[30px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg bg-surface px-3 text-[13px] font-semibold text-foreground shadow-[0_2px_10px_rgba(15,23,42,0.06)] transition hover:text-brand-accent"
              >
                Sort by: {SORTS.find((s) => s.id === sort)?.label}
                <ChevronDown className="size-3.5" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-xl border-slate-200 p-1 shadow-lg">
              {SORTS.map((s) => (
                <DropdownMenuItem
                  key={s.id}
                  className={`h-9 rounded-lg text-xs ${s.id === sort ? "font-semibold text-brand-accent" : ""}`}
                  onClick={() => setSort(s.id)}
                >
                  {s.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Orders */}
      <TabFade tabKey={tab}>
      <div id="orders-panel" role="tabpanel" className="mt-5 flex flex-col gap-4 sm:mt-[30px] sm:gap-[17px]">
        {list.length ? (
          list.map((o) => <OrderCard key={o.orderId} order={o} userName={userName} />)
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-rose-200 px-6 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-rose-50 text-brand-accent">
              <Ticket className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-base font-semibold text-slate-900">{q ? "No matching orders" : "No orders here yet"}</p>
            <p className="mt-1 text-sm text-slate-500">
              {q ? "Check the order or invoice number and try again." : "Bookings and payments you make will show up here."}
            </p>
          </div>
        )}
      </div>
      </TabFade>

      {/* GST note */}
      <section className="mt-6 flex flex-col gap-3 rounded-xl bg-rose-50 px-4 py-4 sm:mt-8 sm:flex-row sm:items-center sm:justify-between sm:pt-[17px] sm:pb-[17px]">
        <div className="flex gap-3">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-accent" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-bold leading-4 text-foreground">Official GST Compliant Invoices</h2>
            <p className="mt-0.5 max-w-[910px] text-xs leading-[18px] text-body">
              All orders are digitally stamped with Gujarat State GST regulations (SGST 9% + CGST 9%). Invoices serve as legitimate tax
              receipts for individual attendees and registered enterprises.
            </p>
          </div>
        </div>
        <Link
          href="/faq"
          className="ml-7 flex w-fit shrink-0 items-center gap-1 text-[13px] font-medium text-brand-accent transition hover:text-brand-deep sm:ml-0"
        >
          Billing &amp; Tax FAQ
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}

"use client";

// Event Detail (/organizer/events/:id, designs 06–11): header actions, hero card, four stat tiles and six URL-driven
// tabs. The page reads the event once; each tab loads its own list.
import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, CalendarDays, CalendarX2, Clock, Eye, IndianRupee, MapPin, MoreVertical, Pencil, Share2, Ticket, Trash2, Wallet, XCircle } from "lucide-react";
import { Button, Card, Chip, cx, EmptyState, ErrorState, InfoStat, LinkButton, PageContainer, PillTabs, ProgressBar, Skeleton, statusLabel, Toggle, useActiveTab } from "@/components/organizer-flow/ui/kit";
import { ConfirmDialog } from "@/components/organizer-flow/ui/modal";
import { formatCount, formatDate, formatDateTime, formatINR } from "@/components/organizer-flow/ui/format";
import { CancelEventModal } from "@/components/organizer-flow/modals/CancelEventModal";
import { DeleteEventModal } from "@/components/organizer-flow/modals/DeleteEventModal";
import { InfoTip } from "@/components/organizer-flow/ui/form";
import { ShareEventModal } from "@/components/organizer-flow/modals/ShareEventModal";
import { organizerDashboardTab, organizerEventEdit, type OrganizerEventTab } from "@/lib/organizer";
import {
  eventMeta,
  isNotFound,
  isPaid,
  reviewBlockers,
  useEventOrders,
  useEventTickets,
  useNetRevenue,
  useOrgEvent,
  useSubmitForReview,
  type EventDetailData,
  type OrgEventDetail,
} from "@/lib/organizer-flow/event";
import { OverviewTab } from "./OverviewTab";
import { TicketTypesTab } from "./TicketTypesTab";
import { ScannerTab } from "./ScannerTab";
import { UploadsTab } from "./UploadsTab";
import { OrdersTab } from "./OrdersTab";
import { ReviewsTab } from "./ReviewsTab";
import { TabFade } from "@/components/ui/SlidingTabs";

const TABS: { id: OrganizerEventTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "tickets", label: "Ticket types" },
  { id: "scanner", label: "Scanner" },
  { id: "uploads", label: "Uploads" },
  { id: "orders", label: "Orders" },
  { id: "reviews", label: "Reviews" },
];

const STATUS_TEXT: Record<string, string> = {
  published: "text-hex-059669",
  pending_approval: "text-hex-2563eb",
  cancelled: "text-destructive",
};

/** Why the switch can't be used: organizers may only submit a draft for review; publishing is an admin action. */
const TOGGLE_LOCKED: Record<string, string> = {
  published: "Published by the TixOza team. Contact support to unpublish this event.",
  pending_approval: "Waiting for review. The TixOza team publishes events after approval.",
  cancelled: "Cancelled events can't be published again.",
};

export function EventDetailView({ eventId = "" }: { eventId?: string }) {
  const event = useOrgEvent(eventId);

  if (event.isPending) return <DetailSkeleton />;
  if (event.isError) {
    return (
      <PageContainer>
        <BackLink />
        <Card className="mt-6">
          {isNotFound(event.error) ? (
            <EmptyState
              icon={CalendarX2}
              title="Event not found"
              text="It may have been deleted, or it belongs to another organizer account."
              action={<LinkButton href={organizerDashboardTab("events")}>Back to Events</LinkButton>}
            />
          ) : (
            <ErrorState error={event.error} onRetry={() => event.refetch()} />
          )}
        </Card>
      </PageContainer>
    );
  }
  return <EventDetail event={event.data} />;
}

/** `compact`: a square arrow on phones (label from sm up), so it shares the header row with the actions. */
function BackLink({ compact }: { compact?: boolean }) {
  return (
    <LinkButton
      href={organizerDashboardTab("events")}
      variant="outline"
      aria-label={compact ? "Back to Events" : undefined}
      // max-sm: so it beats the button's own px-4 (a plain px-0 loses to it and squashes the arrow).
      className={compact ? "h-10 w-10 max-sm:px-0 sm:w-auto sm:px-[19px]" : "h-10 px-[19px]"}
    >
      <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
      <span className={compact ? "hidden sm:inline" : undefined}>Back to Events</span>
    </LinkButton>
  );
}

type Dialog = "share" | "delete" | "cancel" | "submit" | null;

function EventDetail({ event }: { event: OrgEventDetail }) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const tab = useActiveTab(TABS.map((t) => t.id));
  const orders = useEventOrders(event.id);
  const paid = orders.rows.filter(isPaid);
  // The event's own totals when the API sends them; otherwise each paid order's payment breakdown.
  const net = useNetRevenue(event.netRevenue === null ? paid : []);
  const tickets = useEventTickets(event.id);

  const date = formatDate(event.startAt);
  const meta = eventMeta(event, date);
  const ordersKnown = orders.isSuccess;
  const gross = event.grossRevenue ?? event.revenue ?? (net.rows ? net.rows.reduce((s, r) => s + (r.gross ?? 0), 0) : null);
  const netTotal = event.netRevenue ?? (net.rows ? net.rows.reduce((s, r) => s + r.net, 0) : null);

  return (
    <PageContainer>
      {/* Header actions */}
      {/* Phones: one row — back arrow, Edit and Share sharing the width, then ⋮. */}
      <div className="grid grid-cols-[auto_1fr_1fr_auto] items-center gap-2 sm:flex sm:justify-between sm:gap-3">
        <BackLink compact />
        <div className="contents sm:flex sm:items-center sm:gap-3">
          <LinkButton href={organizerEventEdit(event.id)} className="h-10 px-3 sm:px-[18px]">
            <Pencil className="size-4" aria-hidden="true" />
            Edit Event
          </LinkButton>
          <Button variant="outline" className="h-10 px-3 sm:px-[19px]" onClick={() => setDialog("share")}>
            <Share2 className="size-4" aria-hidden="true" />
            Share
          </Button>
          <MoreMenu
            cancelDisabled={event.status === "cancelled"}
            onCancel={() => setDialog("cancel")}
            onDelete={() => setDialog("delete")}
          />
        </div>
      </div>

      <Hero event={event} onSubmit={() => setDialog("submit")} />

      {/* Stat tiles */}
      <div className="mt-7 grid grid-cols-2 gap-[13px] lg:grid-cols-4">
        <InfoStat label="Gross Revenue" value={formatINR(gross, { whole: true })} icon={IndianRupee} tone="green" />
        <span title={netTotal === null && !net.loading ? "Net revenue needs every paid order's payment breakdown, which isn't available." : undefined}>
          <InfoStat label="Net Revenue" value={formatINR(netTotal, { whole: true })} icon={Wallet} tone="red" loading={net.loading || orders.isPending} />
        </span>
        <InfoStat label="Tickets Sold" value={formatCount(event.sold)} icon={Ticket} tone="blue" />
        <InfoStat label="Page Views" value={formatCount(event.views)} icon={Eye} tone="purple" />
      </div>

      <div className="mt-7">
        <PillTabs tabs={TABS} label="Event sections" />
      </div>

      <TabFade tabKey={tab} className="mt-7">
        {tab === "overview" && <OverviewTab event={event} gross={gross} netRows={net.rows} />}
        {tab === "tickets" && <TicketTypesTab event={event} />}
        {tab === "scanner" && <ScannerTab eventId={event.id} />}
        {tab === "uploads" && <UploadsTab event={event} />}
        {tab === "orders" && <OrdersTab event={event} meta={meta} orders={orders} />}
        {tab === "reviews" && <ReviewsTab eventId={event.id} />}
      </TabFade>

      {dialog === "share" && <ShareEventModal title={event.name} slug={event.slug} published={event.status === "published"} onClose={() => setDialog(null)} />}
      {dialog === "delete" && (
        <DeleteEventModal
          eventId={event.id}
          title={event.name}
          meta={meta}
          image={event.image}
          // Until the orders load, assume there may be paid ones; the API refuses the delete anyway.
          hasPaidOrders={!ordersKnown || paid.length > 0}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "cancel" && <CancelEventModal eventId={event.id} title={event.name} meta={meta} image={event.image} onClose={() => setDialog(null)} />}
      {dialog === "submit" && <SubmitDialog event={event} hasTier={(tickets.data?.length ?? 0) > 0} ticketsLoading={tickets.isPending} onClose={() => setDialog(null)} />}
    </PageContainer>
  );
}

/* ------------------------------------------------------------------ */
/* Hero                                                                 */
/* ------------------------------------------------------------------ */

function Hero({ event, onSubmit }: { event: EventDetailData; onSubmit: () => void }) {
  const status = event.status;
  const label = statusLabel(status || "draft");
  const locked = TOGGLE_LOCKED[status];
  const sold = event.sold ?? 0;
  const pct = event.capacity ? (sold / event.capacity) * 100 : 0;
  const venue = [event.venue, event.city].filter(Boolean).join(", ") || "—";

  return (
    <Card className="mt-7 flex flex-col gap-6 p-4 sm:p-6 lg:flex-row lg:gap-7">
      <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-[linear-gradient(135deg,#421824_0%,var(--color-brand-accent)_100%)] lg:h-[236px] lg:w-[420px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- API images come from any host */}
        {event.image && <img src={event.image} alt="" className="absolute inset-0 size-full object-cover" />}
        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(180deg,rgba(0,0,0,0)_0%,rgba(0,0,0,0.6)_100%)]" aria-hidden="true" />
        <span className={cx("absolute left-3.5 top-3.5 inline-flex h-[22px] items-center gap-1.5 rounded-full bg-surface px-2.5 text-[11.5px] font-semibold", STATUS_TEXT[status] ?? "text-hex-52525b")}>
          <span className="size-[5px] rounded-full bg-current" aria-hidden="true" />
          {label}
        </span>
        <p className="absolute inset-x-3.5 bottom-3 line-clamp-2 text-[22px] font-bold uppercase leading-tight text-white sm:text-[28px]" aria-hidden="true">
          {event.name}
        </p>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <h1 className="min-w-0 text-[22px] font-bold leading-[30px] text-ink [overflow-wrap:anywhere]">{event.name}</h1>
          <div className="flex items-center gap-2 pt-1">
            <span className={cx("text-[13px] font-semibold", STATUS_TEXT[status] ?? "text-body")}>{label}</span>
            {/* A switch only where it does something: a draft can be submitted for review. Otherwise the status is
                read-only, and the ⓘ says who changes it. */}
            {locked ? (
              <InfoTip text={locked} endOnWide />
            ) : (
              <span className="ml-1">
                <Toggle checked={status === "published"} onChange={onSubmit} label="Submit for review" />
              </span>
            )}
          </div>
        </div>
        {event.category && <Chip className="mt-3.5">{event.category}</Chip>}
        {event.description && <p className="mt-3 line-clamp-2 text-sm leading-[22px] text-body">{event.description}</p>}

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <InfoTile icon={CalendarDays} label="Start Date & Time" value={formatDateTime(event.startAt)} />
          <InfoTile icon={Clock} label="End Date & Time" value={formatDateTime(event.endAt)} />
          <InfoTile icon={MapPin} label="Venue" value={venue} />
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 text-[13px] leading-4">
          <span className="font-semibold text-ink">
            Tickets Sold <span className="ml-1">{event.capacity ? `${formatCount(sold)} / ${formatCount(event.capacity)}` : formatCount(event.sold)}</span>
          </span>
          {event.capacity ? <span className="font-medium text-brand-accent">{pct.toFixed(1)}% sold</span> : null}
        </div>
        <ProgressBar value={pct} label="Tickets sold" className="mt-1.5" />
      </div>
    </Card>
  );
}

function InfoTile({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex min-h-[60px] items-center gap-3 rounded-xl border border-line bg-page px-4 py-2.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blush text-brand-accent">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <div className="text-xs text-body">{label}</div>
        <div className="truncate text-[13px] font-semibold text-ink" title={value}>
          {value}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ⋮ menu                                                               */
/* ------------------------------------------------------------------ */

function MoreMenu({ cancelDisabled, onCancel, onDelete }: { cancelDisabled: boolean; onCancel: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const item = "flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer";
  const pick = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label="More actions"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="grid size-10 cursor-pointer place-items-center rounded-lg border border-line-neutral bg-surface text-ink transition-colors hover:bg-hex-fafafa"
      >
        <MoreVertical className="size-4" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-30 w-48 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-[0_12px_32px_rgba(0,0,0,0.12)]">
          <button type="button" role="menuitem" onClick={pick(onCancel)} disabled={cancelDisabled} title={cancelDisabled ? "This event is already cancelled." : undefined} className={cx(item, "text-ink hover:bg-page")}>
            <XCircle className="size-4 text-destructive" aria-hidden="true" />
            Cancel Event
          </button>
          <button type="button" role="menuitem" onClick={pick(onDelete)} className={cx(item, "text-destructive hover:bg-hex-fef2f2")}>
            <Trash2 className="size-4" aria-hidden="true" />
            Delete Event
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Submit for review                                                    */
/* ------------------------------------------------------------------ */

function SubmitDialog({ event, hasTier, ticketsLoading, onClose }: { event: EventDetailData; hasTier: boolean; ticketsLoading: boolean; onClose: () => void }) {
  const submit = useSubmitForReview(event.id);
  const blockers = ticketsLoading ? [] : reviewBlockers(event, hasTier);
  const confirm = () => {
    if (submit.isPending || blockers.length || ticketsLoading) return;
    submit.mutate(undefined, {
      onSuccess: () => {
        toast.success("Submitted for review");
        onClose();
      },
    });
  };
  return (
    <ConfirmDialog
      title="Submit for review?"
      icon={Share2}
      tone="pink"
      confirmLabel="Submit for Review"
      confirmVariant="primary"
      onConfirm={confirm}
      onClose={onClose}
      busy={submit.isPending}
      disabled={ticketsLoading || blockers.length > 0}
      error={submit.isError ? (submit.error instanceof Error ? submit.error.message : "The event couldn't be submitted.") : null}
    >
      <p>
        Organizers can&apos;t publish directly. The TixOza team reviews {event.name} and publishes it once it&apos;s approved. You can keep editing while it&apos;s
        in review.
      </p>
      {blockers.length > 0 && (
        <p className="rounded-lg bg-hex-fffbeb px-3.5 py-2.5 text-[13px] font-medium text-hex-b45309">Before submitting, add {blockers.join(", ")}.</p>
      )}
    </ConfirmDialog>
  );
}

/* ------------------------------------------------------------------ */
/* Loading                                                              */
/* ------------------------------------------------------------------ */

function DetailSkeleton() {
  return (
    <PageContainer>
      <div className="flex justify-between">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-10 w-64" />
      </div>
      <Card className="mt-7 flex flex-col gap-7 p-6 lg:flex-row">
        <Skeleton className="aspect-video w-full rounded-xl lg:h-[236px] lg:w-[420px]" />
        <div className="flex-1 space-y-4">
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-4 w-full" />
          <div className="grid grid-cols-3 gap-4">
            <Skeleton className="h-[60px]" />
            <Skeleton className="h-[60px]" />
            <Skeleton className="h-[60px]" />
          </div>
          <Skeleton className="h-2 w-full" />
        </div>
      </Card>
      <div className="mt-7 grid grid-cols-2 gap-[13px] lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[76px] rounded-xl" />
        ))}
      </div>
    </PageContainer>
  );
}

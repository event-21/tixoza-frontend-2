"use client";

import { safeHttpUrl } from "@/lib/security";
import React, { useRef, useState } from "react";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Building, CalendarDays, ChevronRight, CircleCheckBig, Clock, Globe, Lock, Mail, MapPin, Send, ShieldCheck, SquarePlus, Users, X } from "lucide-react";
import { AdminOnly } from "@/components/portal/OrganizerGate";
import { AdminFeePanel } from "@/components/portal/events/AdminFeePanel";
import { ApprovePublishModal, RejectSubmissionModal } from "@/components/portal/modals/EventModals";
import { BACKEND_PENDING, BackendNotice, DataState } from "@/components/portal/ui/DataState";
import { DetailSkeleton } from "@/components/portal/ui/DetailKit";
import { ApiError } from "@/lib/api/client";
import { ADMIN_ORGANIZERS, ADMIN_EVENT_REVIEW, ADMIN_EVENTS } from "@/lib/organizer";
import { count, formatDate, formatDateTime, formatTime, PENDING_STATUS, rupees, statusMeta, titleCase, type EventDetailData } from "@/lib/portal/eventsAdapters";
import { toastError, useAdminEvent, useAdminEventPatch, useRejectEvent, useRequestEventChanges } from "@/lib/portal/eventsQueries";
import { startNavigationProgress } from "@/components/layouts/NavigationProgress";

const GREY = "text-body";
const NAVY = "text-ink";
const CARD = "rounded-xl bg-surface shadow-[0_1px_4px_rgba(19,27,46,0.05)]";
const HEAD = "text-base font-semibold leading-6 text-foreground";
const SUB = `text-[13px] leading-5 ${GREY}`;
const TABLE_HEAD = "flex h-10 items-center rounded-lg bg-blush px-4 text-[11px] font-semibold uppercase tracking-[0.06em] text-body";
const PINK_BTN = "flex items-center justify-center gap-1.5 rounded-md bg-blush text-[11px] font-semibold hover:bg-hex-ffe4e6 cursor-pointer";
const TIER_COLS = "grid-cols-[minmax(0,307fr)_minmax(0,100fr)_minmax(0,160fr)_minmax(0,130fr)_minmax(0,220fr)_minmax(0,198fr)]";

function SectionHead({ title, subtitle, children }: { title: string; subtitle: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className={HEAD}>{title}</h2>
        <p className={SUB}>{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

function Detail({ event }: { event: EventDetailData }) {
  const router = useRouter();
  const [modal, setModal] = useState<"approve" | "reject" | null>(null);
  const patch = useAdminEventPatch();
  const reject = useRejectEvent();
  const changes = useRequestEventChanges();
  const [directive, setDirective] = useState("");
  const directiveRef = useRef<HTMLTextAreaElement>(null);
  const status = statusMeta(event.status);
  const pending = event.status === PENDING_STATUS;
  const place = [event.address, event.location].filter(Boolean).join(", ");
  const potential = event.tickets.reduce((sum, t) => sum + (t.price ?? 0) * (t.quantity ?? 0), 0);

  const done = (message: string) => {
    toast.success(message);
    startNavigationProgress(ADMIN_EVENT_REVIEW);
    router.push(ADMIN_EVENT_REVIEW);
  };
  const rejectWith = (reason: string) =>
    reject.mutate(
      { id: event.id, reason },
      {
        onSuccess: () => done(`${event.name} rejected`),
        onError: (err) => {
          toastError(err);
          setModal(null);
        },
      },
    );
  const requestChanges = () => {
    const message = directive.trim();
    if (!message) {
      directiveRef.current?.focus();
      return void toast("Write what the organizer should change first");
    }
    changes.mutate({ id: event.id, message }, { onSuccess: () => done(`Changes requested for ${event.name}`), onError: (err) => toastError(err) });
  };

  const decide = (next: string, message: string) =>
    patch.mutate(
      { id: event.id, patch: { status: next } },
      {
        onSuccess: () => {
          toast.success(message);
          startNavigationProgress(ADMIN_EVENT_REVIEW);
          router.push(ADMIN_EVENT_REVIEW);
        },
        onError: (err) => {
          toastError(err);
          setModal(null);
        },
      },
    );

  const summary = [
    { label: "Organizer", value: event.organizer },
    { label: "Schedule", value: formatDate(event.startAt, event.timezone), note: formatTime(event.startAt, event.timezone) },
    { label: "Venue & Capacity", value: event.venue || "—", note: event.capacity === null ? undefined : `${count(event.capacity)} capacity` },
    { label: "Submitted Timestamp", value: formatDate(event.createdAt), note: event.createdAt ? formatTime(event.createdAt) : undefined },
  ];

  return (
    <div className="bg-hex-fafafe px-4 pb-[49px] pt-8 font-['Roboto',sans-serif] sm:px-6 lg:pt-[88px]">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium leading-4">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-hex-5b4b4f">
          Platform
          <ChevronRight className="size-3" />
          <Link href={ADMIN_EVENTS} className="hover:text-brand-accent">
            Events
          </Link>
          <ChevronRight className="size-3" />
          <Link href={ADMIN_EVENT_REVIEW} className="hover:text-brand-accent">
            Event Review &amp; Approval
          </Link>
          <ChevronRight className="size-3" />
          <span className="font-semibold text-hex-6b0f2a">Event Details</span>
        </nav>
        <Link href={ADMIN_EVENT_REVIEW} className="flex items-center gap-1 font-semibold text-hex-6b0f2a hover:underline">
          <ArrowLeft className="size-3.5" /> Back to Review Queue
        </Link>
      </div>

      {/* Summary */}
      <section className={`${CARD} mt-[25px] p-6`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className={`text-2xl font-bold leading-[30px] tracking-tight ${NAVY}`}>{event.name}</h1>
          <span className={`rounded bg-hex-e4e8ff px-2 text-[11px] font-medium leading-6 ${GREY}`}>{event.code}</span>
          <span className={`flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold ${status.pill}`}>
            <span className={`size-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </span>
        </div>
        <dl className="mt-[21px] grid grid-cols-1 gap-4 rounded-lg bg-hex-f6f7ff px-4 py-3.5 sm:grid-cols-2 lg:grid-cols-4 lg:items-center">
          {summary.map((s) => (
            <div key={s.label}>
              <dt className={`text-[11px] leading-4 ${GREY}`}>{s.label}</dt>
              <dd className={`text-base font-medium leading-5 ${NAVY}`}>{s.value}</dd>
              {s.note && <dd className={`text-[11px] leading-4 ${GREY}`}>{s.note}</dd>}
            </div>
          ))}
        </dl>
      </section>

      {/* Listing + specifications */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_394px]">
        <section className={`${CARD} p-6`}>
          {event.image && (
            <div className="relative">
              <img src={event.image} alt={`${event.name} poster`} className="h-[220px] w-full rounded-lg object-cover sm:h-[430px]" />
              <span className={`absolute left-3 top-3 rounded-full bg-surface px-3 text-[11px] font-semibold leading-[22px] ${NAVY}`}>Official Production Poster</span>
            </div>
          )}
          <div className="mt-[24px] flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-brand-accent">{event.category || "Uncategorized"}</span>
            <span className={`flex items-center gap-1 text-[11px] ${GREY}`}>
              <Globe className="size-3" /> {titleCase(event.privacy)} Listing
            </span>
          </div>
          <h2 className="mt-[17px] text-2xl font-bold leading-[30px] tracking-tight text-foreground">{event.name}</h2>
          <p className={`mt-3 max-w-[710px] whitespace-pre-wrap text-[13px] leading-[23px] ${GREY}`}>{event.description || "No description provided."}</p>
          {place && (
            <p className={`mt-[18px] flex items-center gap-1.5 text-[13px] font-medium ${NAVY}`}>
              <MapPin className="size-4 shrink-0 text-brand-accent" /> {place}
            </p>
          )}
        </section>

        <aside className={`${CARD} flex flex-col p-6`}>
          <h2 className={HEAD}>Event Specifications</h2>
          <ul className="mt-[30px] space-y-[19px]">
            {[
              { icon: CalendarDays, label: "Starts", value: formatDateTime(event.startAt, event.timezone) },
              { icon: Clock, label: "Ends", value: formatDateTime(event.endAt, event.timezone) },
              { icon: Users, label: "Capacity", value: count(event.capacity) },
            ].map((s) => (
              <li key={s.label} className="flex gap-2.5">
                <s.icon className="mt-0.5 size-4 shrink-0 text-brand-accent" />
                <div>
                  <div className={`text-[11px] leading-[14px] ${GREY}`}>{s.label}</div>
                  <div className={`text-xs font-medium leading-[18px] ${NAVY}`}>{s.value}</div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-[17px] rounded-lg bg-blush p-3.5">
            <div className={`text-[11px] font-semibold uppercase tracking-[0.06em] ${GREY}`}>Organizer Entity</div>
            <div className={`mt-2 text-xs font-semibold ${NAVY}`}>{event.organizer}</div>
          </div>
          {event.organizerId && (
            <Link href={`${ADMIN_ORGANIZERS}/${encodeURIComponent(event.organizerId)}`} className={`${PINK_BTN} mt-6 h-8 lg:mt-auto ${NAVY}`}>
              <Building className="size-3.5" /> Inspect Entity Portfolio
            </Link>
          )}
        </aside>
      </div>

      {/* Attachments */}
      <section className={`${CARD} mt-[35px] p-6`}>
        <SectionHead title="Creative Assets" subtitle="Images the organizer attached to this event." />
        {event.attachments.length ? (
          <ul className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {event.attachments.map((a) => {
              const file = safeHttpUrl(a.file);
              return file ? (
                <li key={a.id}>
                  <a href={file} target="_blank" rel="noopener noreferrer">
                    <img src={file} alt={a.caption || "Event attachment"} className="h-28 w-full rounded-lg object-cover" />
                  </a>
                </li>
              ) : null;
            })}
          </ul>
        ) : (
          <p className={`mt-3 ${SUB}`}>No attachments.</p>
        )}
        <div className="mt-3.5">
          <BackendNotice>Compliance documents and the review checklist aren&apos;t available yet, so there is nothing to verify here.</BackendNotice>
        </div>
      </section>

      {/* Ticket tiers */}
      <section className={`${CARD} mt-7 p-6`}>
        <SectionHead title="Ticket Types & Pricing Inventory" subtitle="Configured ticket categories, sales limits, and gross potential." />
        {event.tickets.length ? (
          <>
            <div className="mt-3.5 overflow-x-auto">
              <div className="min-w-[900px]">
                <div className={`${TABLE_HEAD} grid ${TIER_COLS} gap-0`}>
                  <span>Ticket Type</span>
                  <span>Price</span>
                  <span>Quantity</span>
                  <span>Max / Order</span>
                  <span>Sales End</span>
                  <span className="text-right whitespace-nowrap">Gross Potential</span>
                </div>
                <ul>
                  {event.tickets.map((t) => (
                    <li key={t.id} className={`grid h-[60px] ${TIER_COLS} items-center px-4`}>
                      <div>
                        <div className="text-xs font-semibold leading-4 text-foreground">{t.name}</div>
                        <div className={`text-[10px] leading-[14px] ${GREY}`}>{t.description}</div>
                      </div>
                      <span className="text-sm font-semibold text-brand-accent">{rupees(t.price)}</span>
                      <span className={`text-xs ${NAVY}`}>{count(t.quantity)}</span>
                      <span className={`text-xs ${NAVY}`}>{count(t.maxPerOrder)}</span>
                      <span className={`text-xs ${NAVY}`}>{formatDateTime(t.salesEnd, event.timezone)}</span>
                      <span className="whitespace-nowrap text-right text-sm font-semibold text-foreground">{t.price === null || t.quantity === null ? "—" : rupees(t.price * t.quantity)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-3 rounded-lg bg-blush px-4 py-3">
              <div className={`text-[10px] leading-4 ${GREY}`}>Total Inventory Potential</div>
              <div className="text-base font-semibold leading-5 text-brand-accent">{rupees(potential)}</div>
            </div>
          </>
        ) : (
          <p className={`mt-3 ${SUB}`}>No ticket details returned for this event.</p>
        )}
      </section>

      <AdminFeePanel key={event.id} event={event} className="mt-6" />

      {/* Policies */}
      {event.policies.length > 0 && (
        <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3" aria-label="Policies">
          {event.policies.map((p) => (
            <article key={p.title} className={`${CARD} p-5`}>
              <h3 className="text-sm font-semibold leading-5 text-foreground">{p.title}</h3>
              <p className={`mt-3 text-xs leading-[21px] ${GREY}`}>{p.body}</p>
            </article>
          ))}
        </section>
      )}

      {/* Notes + communication */}
      <div className="mt-[27px] grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <section className={`${CARD} p-6`} aria-label="Internal admin notes">
          <h2 className={`flex items-center gap-2 ${HEAD}`}>
            <Lock className="size-[18px] text-brand-accent" /> Internal Admin Notes
          </h2>
          <textarea disabled title={BACKEND_PENDING} aria-label="Internal notes" rows={3} placeholder={BACKEND_PENDING} className="mt-3.5 h-[76px] w-full resize-none rounded-lg border border-zinc-100 bg-zinc-50 p-3 text-xs placeholder:text-zinc-400" />
        </section>

        <section className={`${CARD} p-6`} aria-label="Organizer communication">
          <h2 className={`flex items-center gap-2 ${HEAD}`}>
            <Mail className="size-[18px] text-brand-accent" /> Organizer Communication
          </h2>
          <textarea ref={directiveRef} value={directive} onChange={(e) => setDirective(e.target.value)} maxLength={2000} aria-label="Revision directive" rows={3} placeholder="Tell the organizer what to change..." className="mt-3.5 h-[76px] w-full resize-none rounded-lg border border-zinc-100 bg-zinc-50 p-3 text-xs placeholder:text-zinc-400" />
          <div className="mt-3 flex justify-end">
            <button type="button" onClick={requestChanges} disabled={changes.isPending} className="flex h-[30px] items-center gap-1.5 rounded-md bg-brand-accent dark:bg-[#c73f50] px-4 text-[11px] font-semibold text-white disabled:opacity-50 cursor-pointer">
              <Send className="size-3.5" /> Send Revision Request
            </button>
          </div>
        </section>
      </div>

      {/* Decision */}
      <section className={`${CARD} mt-[26px] p-6`} aria-label="Decision">
        <div className="flex gap-2.5 rounded-lg bg-blush px-4 py-3">
          <ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-brand-accent" />
          <div>
            <h2 className="text-base font-semibold leading-5 text-foreground">Decision</h2>
            <p className={`text-xs leading-5 ${GREY}`}>{pending ? "Approving publishes the event and opens booking." : `This event isn't awaiting review. Its status is ${status.label}.`}</p>
          </div>
        </div>
        {pending && (
          <div className="mt-5 flex flex-wrap justify-end gap-x-6 gap-y-3">
            <button type="button" onClick={() => setModal("reject")} className="flex h-9 items-center gap-1.5 rounded-md bg-hex-ffdadc px-4 text-[11px] font-semibold text-brand-accent hover:bg-hex-ffc9ce cursor-pointer">
              <X className="size-3.5" /> Reject Submission
            </button>
            <button type="button" onClick={requestChanges} disabled={changes.isPending} className={`${PINK_BTN} h-9 px-4 disabled:opacity-50 ${NAVY}`}>
              <SquarePlus className="size-3.5" /> Request Changes from Organizer
            </button>
            <button type="button" onClick={() => setModal("approve")} className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-brand-accent dark:bg-[#c73f50] px-5 text-[11px] font-semibold text-white shadow-sm hover:bg-hex-b23546 cursor-pointer sm:w-[286px]">
              <CircleCheckBig className="size-3.5" /> Approve Event &amp; Publish to Marketplace
            </button>
          </div>
        )}
      </section>

      {modal === "approve" && <ApprovePublishModal subtitle={event.name} pending={patch.isPending} onClose={() => setModal(null)} onConfirm={() => decide("published", `${event.name} approved and published`)} />}
      {modal === "reject" && <RejectSubmissionModal subtitle={`Organizer: ${event.organizer}`} pending={reject.isPending} onClose={() => setModal(null)} onConfirm={rejectWith} />}
    </div>
  );
}

function ReviewDetail({ id }: { id: string }) {
  const event = useAdminEvent(id);
  if (event.error instanceof ApiError && event.error.status === 404) notFound();
  return <DataState query={event} skeleton={<DetailSkeleton stats={0} />}>{event.data && <Detail event={event.data} />}</DataState>;
}

export function EventReviewDetailView({ id }: { id: string }) {
  return (
    <AdminOnly>
      <ReviewDetail id={id} />
    </AdminOnly>
  );
}

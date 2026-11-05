"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Asterisk,
  Building,
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleCheckBig,
  Clock,
  DoorOpen,
  Download,
  FileText,
  FireExtinguisher,
  Globe,
  History,
  Lock,
  Mail,
  MapPin,
  RefreshCcw,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldHalf,
  SquarePlus,
  Timer,
  TriangleAlert,
  Users,
  Volume2,
  BriefcaseMedical,
  X,
} from "lucide-react";
import { ApprovePublishModal, RejectSubmissionModal, RequestChangesModal } from "@/components/portal/modals/EventModals";
import { REVIEW_DETAIL, REVIEW_DOCUMENTS, REVIEW_GATES, REVIEW_TIERS, type ReviewDocument } from "@/data/organizerEventReviewDetail";
import { ORGANIZER_DIRECTORY, ORGANIZER_EVENT_REVIEW, ORGANIZER_EVENTS } from "@/lib/organizer";
import { portalActions, usePortalStore } from "@/lib/portalStore";

const GREY = "text-[#6C6C6C]";
const NAVY = "text-[#131B2E]";
const CARD = "rounded-xl bg-white shadow-[0_1px_4px_rgba(19,27,46,0.05)]";
const HEAD = "text-base font-semibold leading-6 text-black";
const SUB = `text-[13px] leading-5 ${GREY}`;
const TABLE_HEAD = "flex h-10 items-center rounded-lg bg-[#FFF1F2] px-4 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6C6C6C]";
const PINK_BTN = "flex items-center justify-center gap-1.5 rounded-md bg-[#FFF1F2] text-[11px] font-semibold hover:bg-[#FFE4E6] cursor-pointer";

const SPEC_ICON = { calendar: CalendarDays, clock: Clock, users: Users, door: DoorOpen } as const;
const DOC_ICON: Record<ReviewDocument["icon"], React.ElementType> = { file: FileText, shield: ShieldHalf, fire: FireExtinguisher, sound: Volume2 };
const POLICY_ICON = [RefreshCcw, ShieldAlert, BriefcaseMedical];
const POLICY_TAG = [CircleCheck, Shield, Asterisk];

function DocumentRow({ doc, onRequestUpdate }: { doc: ReviewDocument; onRequestUpdate: () => void }) {
  const Icon = DOC_ICON[doc.icon];
  const flagged = doc.flagged;
  return (
    <li className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-lg px-4 py-4 lg:py-0 ${flagged ? "bg-[#FFE4E6] lg:h-[72px]" : "lg:h-[84px]"}`}>
      <div className="flex min-w-0 items-center gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-lg text-brand-accent ${flagged ? "bg-[#F6CFD6]" : "bg-[#FFF1F2]"}`}>
          <Icon className="size-[18px]" />
        </span>
        <div className="min-w-0">
          <div className="text-sm font-semibold leading-5 text-black">{doc.title}</div>
          <div className={`text-[11px] leading-4 ${flagged ? "font-medium text-brand-accent" : GREY}`}>{doc.meta}</div>
        </div>
      </div>
      {flagged ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="flex h-6 items-center gap-1 rounded-full bg-brand-accent px-2.5 text-[11px] font-semibold text-white">
            <CircleAlert className="size-3" /> Action Required / Expired
          </span>
          <button type="button" onClick={() => toast(`${doc.title} preview`, { description: "Sample records have no file attached." })} className={`ml-2 h-6 rounded-md bg-white px-3 text-[11px] font-semibold hover:bg-zinc-50 cursor-pointer ${NAVY}`}>
            Inspect File
          </button>
          <button type="button" onClick={onRequestUpdate} className="h-6 rounded-md bg-brand-accent px-3 text-[11px] font-semibold text-white hover:bg-[#b23546] cursor-pointer">
            Request Update
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-6 items-center gap-1 rounded-full bg-[#FFF1F2] px-2.5 text-[11px] font-semibold text-[#5B4B4F]">
            <CircleCheck className="size-3 text-brand-accent" /> Passed / Verified
          </span>
          <button type="button" onClick={() => toast(`${doc.title} preview`, { description: "Sample records have no file attached." })} className={`h-6 rounded-md bg-[#FFF1F2] px-3 text-[11px] font-semibold hover:bg-[#FFE4E6] cursor-pointer ${NAVY}`}>
            View Document
          </button>
          <button type="button" onClick={() => toast("Download unavailable", { description: "Sample records have no file attached." })} aria-label={`Download ${doc.title}`} className={`grid size-6 place-items-center rounded-md bg-[#FFF1F2] hover:bg-[#FFE4E6] cursor-pointer ${NAVY}`}>
            <Download className="size-3" />
          </button>
        </div>
      )}
    </li>
  );
}

function SectionHead({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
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

export function EventReviewDetailView({ id }: { id: string }) {
  const router = useRouter();
  const organizers = usePortalStore((s) => s.organizers);
  const submission = usePortalStore((s) => s.submissions.find((x) => x.id === id));
  const catalogEvent = usePortalStore((s) => s.events.find((x) => x.id === id));
  // Held on first render: approving removes the row, and the page shouldn't 404 before the redirect.
  const [target] = useState(() => submission ?? catalogEvent);
  const [modal, setModal] = useState<"approve" | "reject" | "changes" | null>(null);
  const compliance = useRef<HTMLElement>(null);
  const isSample = id === REVIEW_DETAIL.id;

  const D = useMemo(() => {
    if (isSample || !target) return REVIEW_DETAIL;
    const when = "time" in target ? target.time : target.dateNote;
    return {
      ...REVIEW_DETAIL,
      id,
      name: target.name,
      statusLabel: submission ? "Pending Review" : "Catalog Event",
      summary: [
        { label: "Organizer", value: target.organizer, note: "Sample organizer", accent: true },
        { label: "Schedule", value: target.date, note: when },
        { label: "Venue & Capacity", value: target.venue, note: "Sample capacity" },
        { label: "Submitted Timestamp", value: "submitted" in target ? target.submitted : "—", note: "Standard Direct Pipeline" },
      ],
      entity: { ...REVIEW_DETAIL.entity, name: target.organizer },
      address: target.venue,
    };
  }, [id, isSample, submission, target]);

  if (!isSample && !target) notFound();

  const portfolio = organizers.find((o) => o.name === D.entity.name) ?? organizers[0]!;
  const finish = (message: string) => {
    portalActions.closeSubmission(id);
    toast.success(message, { description: "Sample only. Nothing is published or sent." });
    router.push(ORGANIZER_EVENT_REVIEW);
  };
  const [notes, setNotes] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [directive, setDirective] = useState(D.revisionDirective);

  const saveNote = () => {
    const note = draft.trim();
    if (!note) return toast("Write a note first");
    setNotes((n) => [note, ...n]);
    setDraft("");
    toast("Note added for this visit", { description: "Notes aren't stored until the admin APIs are connected." });
  };

  return (
    <div className="bg-[#FAFAFE] px-4 pb-[49px] pt-8 font-['Roboto',sans-serif] sm:px-6 lg:pt-[88px]">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium leading-4">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[#5B4B4F]">
          Platform
          <ChevronRight className="size-3" />
          <Link href={ORGANIZER_EVENTS} className="hover:text-brand-accent">
            Events
          </Link>
          <ChevronRight className="size-3" />
          <Link href={ORGANIZER_EVENT_REVIEW} className="hover:text-brand-accent">
            Event Review &amp; Approval
          </Link>
          <ChevronRight className="size-3" />
          <span className="font-semibold text-[#6B0F2A]">Event Details</span>
        </nav>
        <Link href={ORGANIZER_EVENT_REVIEW} className="flex items-center gap-1 font-semibold text-[#6B0F2A] hover:underline">
          <ArrowLeft className="size-3.5" /> Back to Review Queue
        </Link>
      </div>

      {/* Summary */}
      <section className={`${CARD} mt-[25px] p-6`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className={`text-2xl font-bold leading-[30px] tracking-tight ${NAVY}`}>{D.name}</h1>
          <span className={`rounded bg-[#E4E8FF] px-2 text-[11px] font-medium leading-6 ${GREY}`}>{D.id}</span>
          <span className="flex h-6 items-center gap-1.5 rounded-full bg-[#FFDADC] px-2.5 text-[11px] font-semibold text-[#8A1C32]">
            <span className="size-1.5 rounded-full bg-[#8A1C32]" />
            {D.statusLabel}
          </span>
          <span className={`flex h-6 items-center gap-1.5 rounded bg-[#E4E8FF] px-2.5 text-[11px] font-semibold lg:ml-auto ${NAVY}`}>
            <History className="size-3.5" /> {D.workflow}
          </span>
        </div>
        <dl className="mt-[21px] grid grid-cols-1 gap-4 rounded-lg bg-[#F6F7FF] px-4 py-3.5 sm:grid-cols-2 lg:h-[84px] lg:grid-cols-5 lg:gap-0 lg:py-0 lg:items-center">
          {D.summary.map((s) => (
            <div key={s.label}>
              <dt className={`text-[11px] leading-4 ${GREY}`}>{s.label}</dt>
              <dd className={`text-base font-medium leading-5 ${NAVY}`}>{s.value}</dd>
              <dd className={`text-[11px] leading-4 ${s.accent ? "font-medium text-brand-accent" : GREY}`}>{s.note}</dd>
            </div>
          ))}
          <div>
            <dt className={`text-[11px] leading-4 ${GREY}`}>Decision SLA</dt>
            <dd className="flex items-center gap-1 text-base font-semibold leading-5 text-brand-accent">
              <Timer className="size-4" /> {D.sla.remaining}
            </dd>
            <dd className="text-[11px] font-medium leading-4 text-brand-accent">{D.sla.note}</dd>
          </div>
        </dl>
      </section>

      {/* Alert */}
      <section className="mt-6 flex flex-wrap items-center gap-3 rounded-xl bg-[#FFE4E6] px-4 py-3 lg:h-[76px] lg:py-0" role="status">
        <TriangleAlert className="size-5 shrink-0 text-brand-accent" />
        <div className="min-w-0 flex-1">
          <div className="text-base font-semibold leading-6 text-brand-accent">{D.alert.title}</div>
          <p className={`text-[13px] leading-5 ${GREY}`}>{D.alert.body}</p>
        </div>
        <button type="button" onClick={() => compliance.current?.scrollIntoView({ behavior: "smooth", block: "center" })} className="h-[26px] rounded-md bg-brand-accent px-3 text-[11px] font-semibold text-white hover:bg-[#b23546] cursor-pointer">
          Resolve Item
        </button>
      </section>

      {/* Listing + specifications */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_394px]">
        <section className={`${CARD} p-6`}>
          <div className="relative">
            <img src={D.poster} alt={`${D.name} poster`} className="h-[220px] w-full rounded-lg object-cover sm:h-[430px]" />
            <span className={`absolute left-3 top-3 rounded-full bg-white px-3 text-[11px] font-semibold leading-[22px] ${NAVY}`}>Official Production Poster</span>
          </div>
          <div className="mt-[24px] flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-brand-accent">{D.category}</span>
            <span className={`flex items-center gap-1 text-[11px] ${GREY}`}>
              <Globe className="size-3" /> Public Listing
            </span>
          </div>
          <h2 className="mt-[17px] text-2xl font-bold leading-[30px] tracking-tight text-black">{D.name}</h2>
          <p className={`mt-3 max-w-[710px] text-[13px] leading-[23px] ${GREY}`}>{D.description}</p>
          <p className={`mt-[18px] flex items-center gap-1.5 text-[13px] font-medium ${NAVY}`}>
            <MapPin className="size-4 shrink-0 text-brand-accent" /> {D.address}
          </p>
        </section>

        <aside className={`${CARD} flex flex-col p-6`}>
          <h2 className={HEAD}>Event Specifications</h2>
          <ul className="mt-[30px] space-y-[19px]">
            {D.specs.map((s) => {
              const Icon = SPEC_ICON[s.icon as keyof typeof SPEC_ICON];
              return (
                <li key={s.label} className="flex gap-2.5">
                  <Icon className="mt-0.5 size-4 shrink-0 text-brand-accent" />
                  <div>
                    <div className={`text-[11px] leading-[14px] ${GREY}`}>{s.label}</div>
                    <div className={`text-xs font-medium leading-[18px] ${NAVY}`}>{s.value}</div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-[17px] rounded-lg bg-[#FFF1F2] p-3.5">
            <div className={`text-[11px] font-semibold uppercase tracking-[0.06em] ${GREY}`}>Organizer Entity</div>
            <div className={`mt-2 text-xs font-semibold ${NAVY}`}>{D.entity.name}</div>
            <div className={`mt-2 text-[11px] ${GREY}`}>{D.entity.registration}</div>
            <div className={`mt-3 text-[11px] leading-4 ${GREY}`}>Point of Contact</div>
            <div className={`text-xs font-medium leading-4 ${NAVY}`}>{D.entity.contact}</div>
            <div className="text-[11px] leading-4 text-brand-accent">{D.entity.phone}</div>
            <div className={`text-[11px] leading-4 ${GREY}`}>{D.entity.email}</div>
          </div>
          <Link href={`${ORGANIZER_DIRECTORY}/${portfolio.id}`} className={`${PINK_BTN} mt-6 h-8 lg:mt-auto ${NAVY}`}>
            <Building className="size-3.5" /> Inspect Entity Portfolio
          </Link>
        </aside>
      </div>

      {/* Documents */}
      <section className={`${CARD} mt-[35px] p-6`}>
        <SectionHead title="Creative Assets & Submitted Documents" subtitle="Verification status across municipal clearances, safety certificates, and operating licenses.">
          <span className={`rounded bg-[#FFF1F2] px-2.5 text-[11px] font-semibold leading-6 ${NAVY}`}>{D.documentsSummary}</span>
        </SectionHead>
        <ul className="mt-2">
          {REVIEW_DOCUMENTS.map((d) => (
            <DocumentRow key={d.title} doc={d} onRequestUpdate={() => setModal("changes")} />
          ))}
        </ul>
      </section>

      {/* Ticket tiers */}
      <section className={`${CARD} mt-7 p-6`}>
        <SectionHead title="Ticket Types & Pricing Inventory" subtitle="Configured ticket categories, sales limits, and aggregate gross revenue projections.">
          <span className="rounded-full bg-[#FFF1F2] px-2.5 text-[11px] font-semibold leading-[22px] text-brand-accent">{D.tiersSummary}</span>
        </SectionHead>
        <div className="mt-3.5 overflow-x-auto">
          <div className="min-w-[900px]">
            <div className={`${TABLE_HEAD} grid grid-cols-[minmax(0,307fr)_minmax(0,100fr)_minmax(0,209fr)_minmax(0,168fr)_minmax(0,170fr)_minmax(0,198fr)] gap-0`}>
              <span>Ticket Type</span>
              <span>Price</span>
              <span>Available Quantity</span>
              <span>Purchase Limit</span>
              <span>Sales Period</span>
              <span className="text-right whitespace-nowrap">Projected Gross Yield</span>
            </div>
            <ul>
              {REVIEW_TIERS.map((t) => (
                <li key={t.name} className="grid h-[60px] grid-cols-[minmax(0,307fr)_minmax(0,100fr)_minmax(0,209fr)_minmax(0,168fr)_minmax(0,170fr)_minmax(0,198fr)] items-center px-4">
                  <div>
                    <div className="text-xs font-semibold leading-4 text-black">{t.name}</div>
                    <div className={`text-[10px] leading-[14px] ${GREY}`}>{t.description}</div>
                  </div>
                  <span className="text-sm font-semibold text-brand-accent">{t.price}</span>
                  <span className={`text-xs ${NAVY}`}>{t.quantity}</span>
                  <span className={`text-xs ${NAVY}`}>{t.limit}</span>
                  <span className={`text-xs ${NAVY}`}>{t.period}</span>
                  <span className="whitespace-nowrap text-right text-sm font-semibold text-black">{t.yield}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#FFF1F2] px-4 py-3 lg:h-[76px] lg:py-0">
          <dl className="flex flex-wrap gap-x-6 gap-y-2">
            <div>
              <dt className={`text-[10px] leading-4 ${GREY}`}>Total Daily Capacity</dt>
              <dd className="text-base font-semibold leading-5 text-black">{D.inventory.capacity}</dd>
            </div>
            <div>
              <dt className={`text-[10px] leading-4 ${GREY}`}>Total Inventory Potential</dt>
              <dd className="text-base font-semibold leading-5 text-brand-accent">{D.inventory.potential}</dd>
            </div>
            <div>
              <dt className={`text-[10px] leading-4 ${GREY}`}>Platform Fee Cut</dt>
              <dd className="text-base font-semibold leading-5 text-black">{D.inventory.fee}</dd>
            </div>
          </dl>
          <div className="lg:text-right">
            <div className={`text-[10px] leading-4 ${GREY}`}>Escrow Release Policy</div>
            <div className="text-[10px] font-semibold leading-4 text-black">{D.inventory.escrow}</div>
          </div>
        </div>
      </section>

      {/* Policies */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3" aria-label="Policies">
        {D.policies.map((p, i) => {
          const Icon = POLICY_ICON[i]!;
          const Tag = POLICY_TAG[i]!;
          return (
            <article key={p.title} className={`${CARD} flex flex-col p-5 lg:h-[242px]`}>
              <span className="grid size-10 place-items-center rounded-lg bg-[#FFF1F2] text-brand-accent">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-3.5 text-sm font-semibold leading-5 text-black">{p.title}</h3>
              <p className={`mt-3 text-xs leading-[21px] ${GREY}`}>{p.body}</p>
              <p className="mt-2.5 flex items-center gap-1 text-[10px] font-semibold text-brand-accent lg:mt-auto">
                <Tag className="size-3" /> {p.tag}
              </p>
            </article>
          );
        })}
      </section>

      {/* Compliance */}
      <section ref={compliance} className={`${CARD} mt-[23px] p-6`}>
        <SectionHead title="Statutory & Operational Compliance Checklist" subtitle="Gate-level verification matrix required before ticketing pipeline activation.">
          <span className="pt-1 text-[11px] font-semibold text-brand-accent">{D.blockedGate}</span>
        </SectionHead>
        <div className="mt-3.5 overflow-x-auto">
          <div className="min-w-[900px]">
            <div className={`${TABLE_HEAD} grid grid-cols-[406fr_152fr_328fr_296fr] gap-0`}>
              <span>Compliance Gate</span>
              <span>Status</span>
              <span>Verified Evidence</span>
              <span>Next Action</span>
            </div>
            <ul>
              {REVIEW_GATES.map((g) => {
                const blocked = !!g.nextAction;
                return (
                  <li key={g.title} className={`grid min-h-[64px] grid-cols-[406fr_152fr_328fr_296fr] items-center rounded-md px-4 py-2 ${blocked ? "bg-[#FFF1F2]" : ""}`}>
                    <div className="pr-6">
                      <div className={`text-xs font-semibold leading-4 ${blocked ? "text-brand-accent" : "text-black"}`}>{g.title}</div>
                      <div className={`text-[10px] leading-[14px] ${blocked ? "text-brand-accent" : GREY}`}>{g.detail}</div>
                    </div>
                    {blocked ? (
                      <span className="flex h-6 w-fit items-center gap-1 whitespace-nowrap rounded-full bg-brand-accent px-2.5 text-[10px] font-semibold text-white">
                        <CircleAlert className="size-3" /> Action Required
                      </span>
                    ) : (
                      <span className="flex h-5 w-fit items-center gap-1 rounded-full bg-[#FFF1F2] px-2 text-[10px] font-semibold text-[#5B4B4F]">
                        <Check className="size-3 text-brand-accent" /> Passed
                      </span>
                    )}
                    <span className={`pr-6 text-xs leading-4 ${blocked ? "font-semibold text-brand-accent" : GREY}`}>{g.evidence}</span>
                    <span className={`text-[10px] font-semibold leading-[14px] ${blocked ? "text-brand-accent" : GREY}`}>{g.nextAction ?? "None"}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* Notes + communication */}
      <div className="mt-[27px] grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <section className={`${CARD} p-6`} aria-label="Internal admin notes">
          <div className="flex items-center justify-between gap-2">
            <h2 className={`flex items-center gap-2 ${HEAD}`}>
              <Lock className="size-[18px] text-brand-accent" /> Internal Admin Notes
            </h2>
            <span className={`text-[10px] uppercase ${GREY}`}>Super Admin Only</span>
          </div>
          <div className="mt-3.5 rounded-lg bg-[#FFF1F2] p-3">
            <div className={`flex justify-between gap-2 text-[10px] ${GREY}`}>
              {D.systemNote.meta}
              <span className="font-semibold text-brand-accent">{D.systemNote.author}</span>
            </div>
            <p className={`mt-1 text-xs leading-[18px] ${NAVY}`}>{D.systemNote.body}</p>
          </div>
          {notes.map((n, i) => (
            <p key={i} className={`mt-2 whitespace-pre-wrap rounded-lg bg-zinc-50 p-3 text-xs leading-[18px] ${NAVY}`}>
              {n}
            </p>
          ))}
          <label className={`mt-4 block text-[10px] font-medium ${GREY}`}>
            Add internal observation or risk assessment notes
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              placeholder="Add internal observation or risk assessment notes..."
              className={`mt-1.5 h-[76px] w-full resize-none rounded-lg border border-zinc-100 bg-white p-3 text-xs outline-none placeholder:text-zinc-400 focus:border-brand-accent ${NAVY}`}
            />
          </label>
          <div className="mt-2.5 flex justify-end">
            <button type="button" onClick={saveNote} className={`${PINK_BTN} h-[30px] px-4 ${NAVY}`}>
              Save Internal Note
            </button>
          </div>
        </section>

        <section className={`${CARD} p-6`} aria-label="Organizer communication">
          <div className="flex items-center justify-between gap-2">
            <h2 className={`flex items-center gap-2 ${HEAD}`}>
              <Mail className="size-[18px] text-brand-accent" /> Organizer Communication
            </h2>
            <span className="text-[10px] font-semibold text-brand-accent">Outbound Requisition</span>
          </div>
          <p className={`mt-3.5 rounded-lg bg-[#FFF1F2] px-3 py-2.5 text-[10px] leading-[14px] ${GREY}`}>
            This message will be dispatched directly to the organizer&apos;s primary registered mailbox (<b className="font-semibold text-black">{D.entity.email}</b>) with an official requisition
            notice.
          </p>
          <label className={`mt-4 block text-[10px] font-medium ${GREY}`}>
            Official Revision Directive
            <textarea
              value={directive}
              onChange={(e) => setDirective(e.target.value)}
              rows={4}
              className={`mt-1.5 h-[88px] w-full resize-none rounded-lg border border-zinc-100 bg-white p-3 text-xs leading-[18px] outline-none focus:border-brand-accent ${NAVY}`}
            />
          </label>
          <div className="mt-[22px] flex justify-end">
            <button type="button" onClick={() => setModal("changes")} className="flex h-[30px] items-center gap-1.5 rounded-md bg-brand-accent px-4 text-[11px] font-semibold text-white hover:bg-[#b23546] cursor-pointer">
              <Send className="size-3.5" /> Send Revision Request
            </button>
          </div>
        </section>
      </div>

      {/* Decision */}
      <section className={`${CARD} mt-[26px] p-6`} aria-label="Decision">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#FFF1F2] px-4 py-3 lg:h-[74px] lg:py-0">
          <div className="flex gap-2.5">
            <ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-brand-accent" />
            <div>
              <h2 className="text-base font-semibold leading-5 text-black">Executive Decision Advisory</h2>
              <p className={`text-xs leading-5 ${GREY}`}>
                Sound decibel exemption is currently flagged as <b className="font-semibold text-brand-accent">Action Required</b>. Approving will publish ticket sales with conditional review flag.
              </p>
            </div>
          </div>
          <span className={`rounded bg-white px-2.5 text-[11px] leading-6 ${GREY}`}>Tier-1 Super Admin Sign-off</span>
        </div>
        <div className="mt-9 flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-[86px]">
          <p className={`flex max-w-[446px] items-center gap-2 text-[10px] leading-[14px] ${GREY}`}>
            <ShieldCheck className="size-3.5 shrink-0 text-brand-accent" />
            Dual-authorized review pipeline active • Changes logged under immutable audit ID {D.auditId}
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-5">
            <button type="button" onClick={() => setModal("reject")} className="flex h-9 items-center gap-1.5 rounded-md bg-[#FFDADC] px-4 text-[11px] font-semibold text-brand-accent hover:bg-[#FFC9CE] cursor-pointer">
              <X className="size-3.5" /> Reject Submission
            </button>
            <button type="button" onClick={() => setModal("changes")} className={`${PINK_BTN} h-9 px-4 ${NAVY}`}>
              <SquarePlus className="size-3.5" /> Request Changes from Organizer
            </button>
            <button type="button" onClick={() => setModal("approve")} className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-brand-accent px-5 text-[11px] font-semibold text-white shadow-sm hover:bg-[#b23546] cursor-pointer sm:w-[286px]">
              <CircleCheckBig className="size-3.5" /> Approve Event &amp; Publish to Marketplace
            </button>
          </div>
        </div>
      </section>

      {modal === "approve" && (
        <ApprovePublishModal
          subtitle={`${D.id} • ${D.name}`}
          onClose={() => setModal(null)}
          onConfirm={() => {
            portalActions.setEventStatus([id], "published");
            finish(`${D.name} approved and published`);
          }}
        />
      )}
      {modal === "reject" && <RejectSubmissionModal subtitle={`Organizer: ${D.entity.name} • ${D.id}`} onClose={() => setModal(null)} onConfirm={() => finish(`${D.name} rejected`)} />}
      {modal === "changes" && (
        <RequestChangesModal
          defaultMessage={directive}
          onClose={() => setModal(null)}
          onConfirm={(note) => {
            portalActions.requestChanges(id, note);
            toast.success("Revision request recorded", { description: "Sample only. No email is sent." });
          }}
        />
      )}
    </div>
  );
}

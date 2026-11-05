"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Circle, MapPin, Plus, Trash2, Upload } from "lucide-react";
import { Crumbs, DetailHeader, OUTLINE, PAGE, Panel } from "@/components/portal/ui/DetailKit";
import { Field, SelectInput, TextArea, TextInput } from "@/components/portal/ui/Modal";
import type { CatalogEvent } from "@/data/organizerEvents";
import type { ReviewSubmission } from "@/data/organizerEventReview";
import { ORGANIZER_EVENT_REVIEW, ORGANIZER_EVENTS } from "@/lib/organizer";
import { portalActions, usePortalStore } from "@/lib/portalStore";

interface Tier {
  id: number;
  name: string;
  price: string;
  quantity: string;
  saleEnds: string;
}

const MAX_POSTER_BYTES = 5 * 1024 * 1024;
const CITIES = ["Ahmedabad", "Mumbai", "Delhi", "Bengaluru", "Vadodara", "Gandhinagar"];

const INITIAL_TIERS: Tier[] = [
  { id: 1, name: "VIP Sky Lounge", price: "2499", quantity: "500", saleEnds: "2026-10-10" },
  { id: 2, name: "Early Bird Pass", price: "1399", quantity: "2000", saleEnds: "2026-09-30" },
  { id: 3, name: "General Arena", price: "799", quantity: "12000", saleEnds: "2026-10-20" },
];

const eventDate = (iso: string) => (iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : "Date to be confirmed");
const newEventId = () => `EVT-${10000 + Math.floor(Math.random() * 89999)}`;

function CheckItem({ done, label }: { done: boolean; label: string }) {
  return (
    <li className={`flex items-center gap-2 text-[13px] ${done ? "font-medium text-emerald-700" : "text-[#6C6C6C]"}`}>
      {done ? <Check className="size-4" /> : <Circle className="size-3" />} {label}
    </li>
  );
}

export function CreateEventView() {
  const router = useRouter();
  const organizers = usePortalStore((s) => s.organizers);
  const categories = usePortalStore((s) => s.categories);
  const categoryNames = ["Navratri Garba", ...categories.map((c) => c.name)];
  const [form, setForm] = useState({
    title: "",
    organizer: "",
    category: categoryNames[0]!,
    description: "",
    age: "All ages",
    language: "Gujarati, Hindi",
    startDate: "2026-10-11",
    endDate: "2026-10-20",
    startTime: "19:00",
    venue: "Suvarn Navratri Premium Dome",
    city: CITIES[0]!,
    address: "Opp. VR Mall, SG Highway, Ahmedabad 380054",
    visibility: "Public",
    bookingOpens: "Immediately after approval",
  });
  const [featured, setFeatured] = useState(true);
  const [tiers, setTiers] = useState(INITIAL_TIERS);
  const [editing, setEditing] = useState<number | null>(null);
  const [poster, setPoster] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setTier = (id: number, patch: Partial<Tier>) => setTiers((list) => list.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const hasBasics = !!(form.title.trim() && form.organizer && form.category);
  const datesValid = !!form.startDate && (!form.endDate || form.endDate >= form.startDate);
  const hasVenue = !!(datesValid && form.venue.trim() && form.city);
  const validTiers = tiers.filter((t) => t.name.trim() && Number(t.price) >= 0 && t.price !== "" && Number(t.quantity) > 0);
  const hasTier = validTiers.length > 0;
  const canSubmit = hasBasics && hasVenue && hasTier && !!poster;

  const pickPoster = (file: File | undefined) => {
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) return toast("Poster must be a JPG or PNG");
    if (file.size > MAX_POSTER_BYTES) return toast("Poster must be 5 MB or smaller");
    setPoster(file);
  };

  const buildEvent = (id: string): CatalogEvent => ({
    id,
    name: form.title.trim(),
    tagline: "New Submission",
    thumb: "art",
    organizer: form.organizer || "Unassigned",
    organizerNote: "Created by Super Admin",
    category: form.category,
    date: eventDate(form.startDate),
    dateNote: form.startTime,
    year: Number(form.startDate.slice(0, 4)) || 2026,
    venue: form.venue.trim() || "Venue to be confirmed",
    location: form.city,
    city: form.city,
    sold: 0,
    capacity: validTiers.reduce((sum, t) => sum + Number(t.quantity), 0) || 1,
    status: "draft",
  });

  const saveDraft = () => {
    if (!form.title.trim()) return toast("Add an event title to save a draft");
    portalActions.addEvent(buildEvent(newEventId()));
    toast.success("Draft saved");
    router.push(ORGANIZER_EVENTS);
  };

  const submit = () => {
    const id = newEventId();
    const event = buildEvent(id);
    const submission: ReviewSubmission = {
      id,
      name: event.name,
      venue: `${event.venue}, ${form.city}`,
      image: poster ? URL.createObjectURL(poster) : "/organizer/navratri-poster-sample.webp",
      organizer: event.organizer,
      badge: "verified",
      category: form.category,
      date: event.date,
      time: form.startTime,
      submitted: "Just now",
      bucket: "today",
      sla: "24h",
      status: "pending",
      note: "Awaiting first review",
    };
    portalActions.addEvent(event, submission);
    toast.success(`${event.name} submitted for review`);
    router.push(ORGANIZER_EVENT_REVIEW);
  };

  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform" }, { label: "Event Management", href: ORGANIZER_EVENTS }, { label: "Create Event" }]} />
      <DetailHeader title="Create Event" subtitle="Add an event on behalf of an organizer. It will go to Review & Approval.">
        <button type="button" onClick={() => router.push(ORGANIZER_EVENTS)} className="h-10 px-3 text-sm font-medium text-[#6C6C6C] hover:text-zinc-900 cursor-pointer">
          Cancel
        </button>
        <button type="button" onClick={saveDraft} className={OUTLINE}>
          Save Draft
        </button>
        <button type="button" onClick={submit} disabled={!canSubmit} title={canSubmit ? undefined : "Complete the checklist first"} className="h-10 rounded-md bg-brand-accent px-4 text-sm font-medium text-white hover:bg-[#b23546] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer">
          Submit for Review
        </button>
      </DetailHeader>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="min-w-0 space-y-4">
          <Panel title="1. Basic Information">
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <Field label="Event Title" required className="sm:col-span-2">
                <TextInput value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Navratri Grand Garba Mahotsav 2026" />
              </Field>
              <Field label="Organizer" required>
                <SelectInput value={form.organizer} onChange={(e) => set("organizer", e.target.value)} placeholder="Select organizer" options={organizers.map((o) => o.name)} />
              </Field>
              <Field label="Category" required>
                <SelectInput value={form.category} onChange={(e) => set("category", e.target.value)} options={categoryNames} />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <TextArea rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Describe the experience, line-up, highlights..." />
              </Field>
              <Field label="Age Restriction">
                <SelectInput value={form.age} onChange={(e) => set("age", e.target.value)} options={["All ages", "12+", "16+", "18+"]} />
              </Field>
              <Field label="Language">
                <SelectInput value={form.language} onChange={(e) => set("language", e.target.value)} options={["Gujarati, Hindi", "Hindi", "English", "Gujarati"]} />
              </Field>
            </div>
          </Panel>

          <Panel title="2. Date, Time & Venue">
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-6">
              <Field label="Start Date" className="sm:col-span-2">
                <TextInput type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
              </Field>
              <Field label="End Date" hint={datesValid ? undefined : "End date can't be before the start date."} className="sm:col-span-2">
                <TextInput type="date" value={form.endDate} min={form.startDate} onChange={(e) => set("endDate", e.target.value)} />
              </Field>
              <Field label="Start Time" className="sm:col-span-2">
                <TextInput type="time" value={form.startTime} onChange={(e) => set("startTime", e.target.value)} />
              </Field>
              <Field label="Venue Name" className="sm:col-span-3">
                <TextInput value={form.venue} onChange={(e) => set("venue", e.target.value)} />
              </Field>
              <Field label="City" className="sm:col-span-3">
                <SelectInput value={form.city} onChange={(e) => set("city", e.target.value)} options={CITIES} />
              </Field>
              <Field label="Full Address" className="sm:col-span-6">
                <span className="relative block">
                  <MapPin className="pointer-events-none absolute left-3 top-3 size-4 text-brand-accent" />
                  <TextInput className="pl-9" value={form.address} onChange={(e) => set("address", e.target.value)} />
                </span>
              </Field>
            </div>
          </Panel>

          <Panel
            title="3. Ticket Tiers"
            action={
              <button
                type="button"
                onClick={() => {
                  const id = Date.now();
                  setTiers((list) => [...list, { id, name: "", price: "", quantity: "", saleEnds: form.startDate }]);
                  setEditing(id);
                }}
                className={`${OUTLINE} h-9`}
              >
                <Plus className="size-4" /> Add Tier
              </button>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-[13px]">
                <thead className="bg-zinc-50 text-[10px] uppercase tracking-[0.04em] text-[#6C6C6C]">
                  <tr>
                    <th className="px-5 py-2.5 text-left font-semibold">Tier Name</th>
                    <th className="w-[110px] py-2.5 text-left font-semibold">Price</th>
                    <th className="w-[110px] py-2.5 text-left font-semibold">Quantity</th>
                    <th className="w-[150px] py-2.5 text-left font-semibold">Sale Ends</th>
                    <th aria-label="Actions" className="w-[100px] py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {tiers.map((t) =>
                    editing === t.id ? (
                      <tr key={t.id} className="border-t border-zinc-100">
                        <td className="px-5 py-2">
                          <TextInput aria-label="Tier name" value={t.name} onChange={(e) => setTier(t.id, { name: e.target.value })} placeholder="Tier name" />
                        </td>
                        <td className="pr-2">
                          <TextInput aria-label="Price" type="number" min={0} value={t.price} onChange={(e) => setTier(t.id, { price: e.target.value })} />
                        </td>
                        <td className="pr-2">
                          <TextInput aria-label="Quantity" type="number" min={1} value={t.quantity} onChange={(e) => setTier(t.id, { quantity: e.target.value })} />
                        </td>
                        <td className="pr-2">
                          <TextInput aria-label="Sale ends" type="date" value={t.saleEnds} onChange={(e) => setTier(t.id, { saleEnds: e.target.value })} />
                        </td>
                        <td className="pr-5 text-right">
                          <button type="button" onClick={() => setEditing(null)} className="text-xs font-semibold text-brand-accent hover:underline cursor-pointer">
                            Done
                          </button>
                        </td>
                      </tr>
                    ) : (
                      <tr key={t.id} className="border-t border-zinc-100">
                        <td className="px-5 py-3 font-medium text-zinc-900">{t.name || "Untitled tier"}</td>
                        <td>₹{Number(t.price || 0).toLocaleString("en-IN")}</td>
                        <td>{Number(t.quantity || 0).toLocaleString("en-US")}</td>
                        <td>{eventDate(t.saleEnds)}</td>
                        <td className="pr-5 text-right">
                          <span className="flex items-center justify-end gap-3">
                            <button type="button" onClick={() => setEditing(t.id)} className="text-xs font-semibold text-brand-accent hover:underline cursor-pointer">
                              Edit
                            </button>
                            <button type="button" onClick={() => setTiers((list) => list.filter((x) => x.id !== t.id))} aria-label={`Remove ${t.name || "tier"}`} className="text-zinc-400 hover:text-[#BA1A1A] cursor-pointer">
                              <Trash2 className="size-3.5" />
                            </button>
                          </span>
                        </td>
                      </tr>
                    ),
                  )}
                  {!tiers.length && (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-[#6C6C6C]">
                        Add at least one ticket tier.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Event Poster">
            <div className="p-5">
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  pickPoster(e.dataTransfer.files[0]);
                }}
                className={`flex h-[140px] w-full flex-col items-center justify-center rounded-lg border border-dashed px-4 text-center cursor-pointer ${dragging ? "border-brand-accent bg-[#FFF1F2]" : "border-zinc-300 bg-zinc-50"}`}
              >
                <Upload className="size-5 text-brand-accent" />
                <span className="mt-2 max-w-full truncate text-[13px] font-semibold text-zinc-900">{poster ? poster.name : "Drag & drop or browse"}</span>
                <span className="mt-1 text-[11px] text-[#6C6C6C]">JPG/PNG • 1920×1080 • max 5 MB</span>
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png"
                aria-label="Event poster"
                className="sr-only"
                onChange={(e) => {
                  pickPoster(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
          </Panel>
          <Panel title="Publishing">
            <div className="space-y-4 p-5">
              <Field label="Visibility">
                <SelectInput value={form.visibility} onChange={(e) => set("visibility", e.target.value)} options={["Public", "Unlisted", "Private"]} />
              </Field>
              <Field label="Booking opens">
                <SelectInput value={form.bookingOpens} onChange={(e) => set("bookingOpens", e.target.value)} options={["Immediately after approval", "On a scheduled date"]} />
              </Field>
              <label className="flex items-center gap-2.5 text-[13px] text-zinc-800 cursor-pointer">
                <input type="checkbox" role="switch" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="peer sr-only" />
                <span className="relative h-5 w-9 rounded-full bg-zinc-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-brand-accent peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-accent" />
                Feature on homepage
              </label>
            </div>
          </Panel>
          <Panel title="Checklist">
            <ul className="space-y-2.5 p-5">
              <CheckItem done={hasBasics} label="Basic information" />
              <CheckItem done={hasVenue} label="Date & venue" />
              <CheckItem done={hasTier} label="At least 1 ticket tier" />
              <CheckItem done={!!poster} label="Poster uploaded" />
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

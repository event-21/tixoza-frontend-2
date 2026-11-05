"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Circle, MapPin, Plus, Trash2, Upload, X } from "lucide-react";
import { ConfirmModal } from "@/components/portal/modals/EventModals";
import { BACKEND_PENDING, BackendNotice, DataState } from "@/components/portal/ui/DataState";
import { Crumbs, DetailHeader, OUTLINE, PAGE, Panel } from "@/components/portal/ui/DetailKit";
import { Field, SelectInput, TextArea, TextInput } from "@/components/portal/ui/Modal";
import { apiFieldErrors } from "@/lib/api/client";
import { createEvent, createTicketType, updateEvent } from "@/lib/api/organizers";
import { ORGANIZER_EVENTS, ORGANIZER_PROFILE, organizerEventManage } from "@/lib/organizer";
import { categoryOptions, count, CURRENCY, formatDate, fromIstParts, IST, toIstParts, type EventDetailData } from "@/lib/portal/eventsAdapters";
import { EVENTS_KEY, useEventsMeta, useMyEvent, useMyOrganizer } from "@/lib/portal/eventsQueries";
import { usePortalRole } from "@/lib/session";
import { eventCreateSchema, ticketCreateSchema, validate, ValidationError, type EventInput, type TicketInput } from "@/lib/validation";

interface Tier {
  id: number;
  name: string;
  price: string;
  quantity: string;
  saleEnds: string;
}

const MAX_POSTER_BYTES = 5 * 1024 * 1024;
const CITIES = ["Ahmedabad", "Mumbai", "Delhi", "Bengaluru", "Vadodara", "Gandhinagar"];
const VISIBILITY = { Public: "public", Private: "private" } as const;
/** These fields email ticket holders when they change on an event with sales. */
const NOTIFYING_FIELDS: (keyof EventInput)[] = ["start_at", "end_at", "venue", "address", "city"];
const FORM_FIELDS = new Set(["title", "description", "category", "venue", "address", "city", "start_at", "end_at", "capacity", "image", "privacy_type"]);

const eventDate = (iso: string) => (iso ? formatDate(`${iso}T00:00:00+05:30`) : "Date to be confirmed");

function CheckItem({ done, label }: { done: boolean; label: string }) {
  return (
    <li className={`flex items-center gap-2 text-[13px] ${done ? "font-medium text-emerald-700" : "text-[#6C6C6C]"}`}>
      {done ? <Check className="size-4" /> : <Circle className="size-3" />} {label}
    </li>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <span role="alert" className="mt-1 block text-[11px] font-medium text-[#BA1A1A]">
      {message}
    </span>
  );
}

const hasContent = (t: Tier) => !!(t.name.trim() || t.price !== "" || t.quantity !== "");

function tierInput(t: Tier, startDate: string): TicketInput {
  return {
    name: t.name,
    price: t.price,
    quantity: t.quantity,
    is_active: true,
    // The API refuses a sales_end at or after the event start, and defaults to the event start when it's left out.
    ...(t.saleEnds && startDate && t.saleEnds < startDate && { sales_end: `${t.saleEnds}T23:59:00+05:30` }),
  };
}

function tierError(t: Tier, startDate: string) {
  if (t.price === "") return "Enter a price";
  if (t.quantity === "") return "Enter a quantity";
  const result = validate(ticketCreateSchema, tierInput(t, startDate));
  return result.ok ? undefined : Object.values(result.errors)[0];
}

function initialForm(event?: EventDetailData) {
  const start = toIstParts(event?.startAt ?? "");
  const end = toIstParts(event?.endAt ?? "");
  return {
    title: event?.name ?? "",
    category: event?.category ?? "",
    description: event?.description ?? "",
    startDate: start.date,
    endDate: end.date,
    startTime: start.time,
    endTime: end.time,
    venue: event?.venue ?? "",
    city: event?.city ?? "",
    address: event?.address ?? "",
    capacity: event?.capacity === null || event?.capacity === undefined ? "" : String(event.capacity),
    visibility: event?.privacy === "private" ? ("Private" as const) : ("Public" as const),
  };
}

function EventForm({ event }: { event?: EventDetailData }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const role = usePortalRole();
  const admin = role === "admin";
  const organizer = useMyOrganizer();
  const meta = useEventsMeta();
  const editing = !!event;

  const [form, setForm] = useState(() => initialForm(event));
  const [tiers, setTiers] = useState<Tier[]>(() => (editing ? [] : [{ id: 1, name: "", price: "", quantity: "", saleEnds: "" }]));
  const [editingTier, setEditingTier] = useState<number | null>(editing ? null : 1);
  const [poster, setPoster] = useState<File | null>(null);
  const [gallery, setGallery] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notifyPrompt, setNotifyPrompt] = useState<{ submit: boolean } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  const categories = categoryOptions(meta.data?.categories, form.category);
  const cities = form.city && !CITIES.includes(form.city) ? [form.city, ...CITIES] : CITIES;
  const unverified = organizer.data?.is_verified === false;

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([field]) => field !== key)));
  };
  const setTier = (id: number, patch: Partial<Tier>) => setTiers((list) => list.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const usedTiers = tiers.filter(hasContent);
  const validTiers = usedTiers.filter((t) => !tierError(t, form.startDate));
  const tierTotal = validTiers.reduce((sum, t) => sum + Number(t.quantity), 0);
  const capacity = form.capacity || (tierTotal ? String(tierTotal) : "");

  const hasBasics = !!(form.title.trim() && form.category && form.description.trim());
  const startAt = fromIstParts(form.startDate, form.startTime);
  const endAt = fromIstParts(form.endDate, form.endTime);
  const datesValid = !!startAt && !!endAt && Date.parse(endAt) > Date.parse(startAt);
  const hasVenue = !!(datesValid && form.venue.trim() && form.address.trim() && form.city);
  const hasTier = editing || validTiers.length > 0;
  const hasPoster = !!poster || !!event?.image;
  const canSubmit = hasBasics && hasVenue && hasTier && hasPoster && !admin;

  const pickPoster = (file: File | undefined) => {
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) return toast("Poster must be a JPG or PNG");
    if (file.size > MAX_POSTER_BYTES) return toast("Poster must be 5 MB or smaller");
    setPoster(file);
  };

  const buildInput = (): EventInput => ({
    title: form.title,
    description: form.description,
    category: form.category || undefined,
    venue: form.venue,
    address: form.address,
    city: form.city || undefined,
    start_at: startAt,
    end_at: endAt,
    timezone: IST,
    capacity,
    currency: CURRENCY,
    privacy_type: VISIBILITY[form.visibility],
  });

  /** Inline errors for everything the API would refuse; returns false when any exist. */
  const check = (input: EventInput) => {
    const result = validate(eventCreateSchema, input);
    const next: Record<string, string> = { ...result.errors };
    if (next.start_at && !form.startDate) next.start_at = "Pick a start date and time";
    if (next.end_at && !form.endDate) next.end_at = "Pick an end date and time";
    if (!editing) {
      for (const t of usedTiers) {
        const message = tierError(t, form.startDate);
        if (message) next[`tier.${t.id}`] = message;
      }
      if (form.capacity && Number(form.capacity) < tierTotal) next.capacity = `Capacity is below the ${count(tierTotal)} tickets in your tiers`;
    }
    setErrors(next);
    setFormError("");
    return !Object.keys(next).length;
  };

  /** Fields go next to their inputs; anything else, like "pending verification", goes in the banner. */
  const showFailure = (err: unknown) => {
    const fields = err instanceof ValidationError ? err.fields : apiFieldErrors(err);
    const known = Object.fromEntries(Object.entries(fields).filter(([key]) => FORM_FIELDS.has(key)));
    setErrors(known);
    if (!Object.keys(known).length || Object.keys(known).length < Object.keys(fields).length) setFormError(err instanceof Error ? err.message : "The event couldn't be saved");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const refresh = () => queryClient.invalidateQueries({ queryKey: EVENTS_KEY });

  const create = async (submit: boolean) => {
    const organizerId = organizer.data?.id;
    if (!organizerId) return setFormError(organizer.isError ? "Your organizer profile couldn't be loaded. Refresh and try again." : "Your organizer profile is still loading. Try again in a moment.");
    const input = buildInput();
    if (!check(input)) return;
    setBusy(true);
    let id: string;
    try {
      id = (await createEvent(organizerId, { ...input, status: "draft" }, poster ?? undefined, gallery)).id;
    } catch (err) {
      setBusy(false);
      return showFailure(err);
    }

    // One at a time: each tier is checked against the capacity left by the one before it.
    const failed: { tier: Tier; message: string }[] = [];
    for (const tier of validTiers) {
      try {
        await createTicketType(id, tierInput(tier, form.startDate));
      } catch (err) {
        failed.push({ tier, message: err instanceof Error ? err.message : "Request failed" });
      }
    }
    await refresh();
    if (failed.length) {
      toast.error(`Event saved, but ${failed.length} of ${validTiers.length} ticket tiers failed`, {
        description: `${failed[0]!.tier.name}: ${failed[0]!.message}. Add them under Tickets${submit ? ", then submit for review" : ""}.`,
        duration: 15_000,
      });
      return router.push(`${organizerEventManage(id)}?tab=tickets`);
    }
    if (submit) {
      try {
        await updateEvent(id, { status: "pending_approval" });
        await refresh();
        toast.success(`${form.title.trim()} submitted for review`);
      } catch (err) {
        toast.error("Event saved as a draft, but it wasn't submitted for review", { description: err instanceof Error ? err.message : undefined });
      }
    } else {
      toast.success("Draft saved");
    }
    router.push(organizerEventManage(id));
  };

  /** Only what changed, so a save never re-sends fields that email ticket holders. */
  const changes = (input: EventInput) => {
    const before = initialForm(event);
    const patch: Partial<EventInput> = {};
    if (form.title !== before.title) patch.title = input.title;
    if (form.description !== before.description) patch.description = input.description;
    if (form.category !== before.category) patch.category = input.category;
    if (form.venue !== before.venue) patch.venue = input.venue;
    if (form.address !== before.address) patch.address = input.address;
    if (form.city !== before.city) patch.city = input.city;
    if (form.capacity !== before.capacity) patch.capacity = input.capacity;
    if (form.visibility !== before.visibility) patch.privacy_type = input.privacy_type;
    if (Date.parse(startAt) !== Date.parse(event?.startAt ?? "")) patch.start_at = startAt;
    if (Date.parse(endAt) !== Date.parse(event?.endAt ?? "")) patch.end_at = endAt;
    return patch;
  };

  const saveEdit = async (submit: boolean) => {
    const patch = changes(buildInput());
    if (submit) patch.status = "pending_approval";
    if (!Object.keys(patch).length && !poster) {
      toast("No changes to save");
      return;
    }
    setBusy(true);
    try {
      await updateEvent(event!.id, patch, poster ?? undefined);
      await refresh();
      toast.success(submit ? `${form.title.trim()} submitted for review` : "Event updated");
      router.push(organizerEventManage(event!.id));
    } catch (err) {
      setBusy(false);
      showFailure(err);
    }
  };

  const save = (submit: boolean) => {
    if (!editing) return create(submit);
    const input = buildInput();
    if (!check(input)) return;
    const notifies = NOTIFYING_FIELDS.some((key) => key in changes(input));
    if (notifies && event!.sold !== 0) return setNotifyPrompt({ submit });
    return saveEdit(submit);
  };

  const backHref = editing ? organizerEventManage(event!.id) : ORGANIZER_EVENTS;
  const showSubmit = !editing || event!.status === "draft";

  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform" }, { label: "Event Management", href: ORGANIZER_EVENTS }, { label: editing ? "Edit Event" : "Create Event" }]} />
      <DetailHeader title={editing ? "Edit Event" : "Create Event"} subtitle={editing ? "Update your event's details." : "Save a draft, then submit it for review when it's ready."}>
        <button type="button" onClick={() => router.push(backHref)} className="h-10 px-3 text-sm font-medium text-[#6C6C6C] hover:text-zinc-900 cursor-pointer">
          Cancel
        </button>
        <button type="button" onClick={() => save(false)} disabled={busy || admin} title={admin ? BACKEND_PENDING : undefined} className={`${OUTLINE} disabled:cursor-not-allowed disabled:opacity-50`}>
          {busy ? "Saving..." : editing ? "Save Changes" : "Save Draft"}
        </button>
        {showSubmit && (
          <button
            type="button"
            onClick={() => save(true)}
            disabled={!canSubmit || busy}
            title={admin ? BACKEND_PENDING : canSubmit ? undefined : "Complete the checklist first"}
            className="h-10 rounded-md bg-brand-accent px-4 text-sm font-medium text-white hover:bg-[#b23546] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            Submit for Review
          </button>
        )}
      </DetailHeader>

      <div className="mt-4 space-y-2.5">
        {admin && <BackendNotice>Admins can&apos;t create events yet: the API only lets an organizer create their own. Sign in as the organizer, or ask for an admin create route.</BackendNotice>}
        {unverified && !formError && (
          <BackendNotice>
            Your organizer profile is pending verification, so the server won&apos;t accept new events or tickets yet.{" "}
            <Link href={ORGANIZER_PROFILE} className="font-semibold underline">
              Check your profile
            </Link>
          </BackendNotice>
        )}
        {formError && (
          <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium leading-5 text-[#BE123C]">
            {formError}{" "}
            {/verif/i.test(formError) && (
              <Link href={ORGANIZER_PROFILE} className="underline">
                Check your profile
              </Link>
            )}
          </p>
        )}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="min-w-0 space-y-4">
          <Panel title="1. Basic Information">
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <Field label="Event Title" required className="sm:col-span-2">
                <TextInput value={form.title} aria-invalid={!!errors.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Navratri Grand Garba Mahotsav 2026" />
                <FieldError message={errors.title} />
              </Field>
              <Field label="Organizer" required>
                <TextInput value={organizer.data?.organization_name ?? ""} disabled readOnly placeholder={admin ? "Not available for admins" : "Loading..."} />
              </Field>
              <Field label="Category" required>
                <SelectInput value={form.category} aria-invalid={!!errors.category} onChange={(e) => set("category", e.target.value)} placeholder="Select category" options={categories} />
                <FieldError message={errors.category} />
              </Field>
              <Field label="Description" required className="sm:col-span-2">
                <TextArea rows={4} value={form.description} aria-invalid={!!errors.description} onChange={(e) => set("description", e.target.value)} placeholder="Describe the experience, line-up, highlights..." />
                <FieldError message={errors.description} />
              </Field>
              <Field label="Age Restriction" hint={BACKEND_PENDING}>
                <SelectInput disabled title={BACKEND_PENDING} options={["All ages"]} />
              </Field>
              <Field label="Language" hint={BACKEND_PENDING}>
                <SelectInput disabled title={BACKEND_PENDING} options={["Not set"]} />
              </Field>
            </div>
          </Panel>

          <Panel title="2. Date, Time & Venue">
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-6">
              <Field label="Start Date" required className="sm:col-span-3">
                <TextInput type="date" value={form.startDate} aria-invalid={!!errors.start_at} onChange={(e) => set("startDate", e.target.value)} />
                <FieldError message={errors.start_at} />
              </Field>
              <Field label="Start Time" required className="sm:col-span-3">
                <TextInput type="time" value={form.startTime} onChange={(e) => set("startTime", e.target.value)} />
              </Field>
              <Field label="End Date" required className="sm:col-span-3">
                <TextInput type="date" value={form.endDate} aria-invalid={!!errors.end_at} min={form.startDate} onChange={(e) => set("endDate", e.target.value)} />
                <FieldError message={errors.end_at} />
              </Field>
              <Field label="End Time" required className="sm:col-span-3">
                <TextInput type="time" value={form.endTime} onChange={(e) => set("endTime", e.target.value)} />
              </Field>
              <Field label="Venue Name" required className="sm:col-span-3">
                <TextInput value={form.venue} aria-invalid={!!errors.venue} onChange={(e) => set("venue", e.target.value)} />
                <FieldError message={errors.venue} />
              </Field>
              <Field label="City" required className="sm:col-span-3">
                <SelectInput value={form.city} aria-invalid={!!errors.city} onChange={(e) => set("city", e.target.value)} placeholder="Select city" options={cities} />
                <FieldError message={errors.city} />
              </Field>
              <Field label="Full Address" required className="sm:col-span-6">
                <span className="relative block">
                  <MapPin className="pointer-events-none absolute left-3 top-3 size-4 text-brand-accent" />
                  <TextInput className="pl-9" value={form.address} aria-invalid={!!errors.address} onChange={(e) => set("address", e.target.value)} />
                </span>
                <FieldError message={errors.address} />
              </Field>
              <Field label="Total Capacity" required hint={editing || form.capacity ? undefined : "Defaults to the total of your ticket tiers."} className="sm:col-span-3">
                <TextInput type="number" min={1} value={form.capacity} aria-invalid={!!errors.capacity} placeholder={tierTotal ? String(tierTotal) : undefined} onChange={(e) => set("capacity", e.target.value)} />
                <FieldError message={errors.capacity} />
              </Field>
            </div>
          </Panel>

          {editing ? (
            <Panel title="3. Ticket Tiers">
              <p className="p-5 text-[13px] text-[#6C6C6C]">
                Ticket tiers are edited on the{" "}
                <Link href={`${organizerEventManage(event!.id)}?tab=tickets`} className="font-semibold text-brand-accent hover:underline">
                  Manage page
                </Link>
                .
              </p>
            </Panel>
          ) : (
            <Panel
              title="3. Ticket Tiers"
              action={
                <button
                  type="button"
                  onClick={() => {
                    const id = Date.now();
                    setTiers((list) => [...list, { id, name: "", price: "", quantity: "", saleEnds: "" }]);
                    setEditingTier(id);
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
                    {tiers.map((t) => (
                      <React.Fragment key={t.id}>
                        {editingTier === t.id ? (
                          <tr className="border-t border-zinc-100">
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
                              <button type="button" onClick={() => setEditingTier(null)} className="text-xs font-semibold text-brand-accent hover:underline cursor-pointer">
                                Done
                              </button>
                            </td>
                          </tr>
                        ) : (
                          <tr className="border-t border-zinc-100">
                            <td className="px-5 py-3 font-medium text-zinc-900">{t.name || "Untitled tier"}</td>
                            <td>₹{Number(t.price || 0).toLocaleString("en-IN")}</td>
                            <td>{Number(t.quantity || 0).toLocaleString("en-US")}</td>
                            <td>{t.saleEnds ? eventDate(t.saleEnds) : "Event start"}</td>
                            <td className="pr-5 text-right">
                              <span className="flex items-center justify-end gap-3">
                                <button type="button" onClick={() => setEditingTier(t.id)} className="text-xs font-semibold text-brand-accent hover:underline cursor-pointer">
                                  Edit
                                </button>
                                <button type="button" onClick={() => setTiers((list) => list.filter((x) => x.id !== t.id))} aria-label={`Remove ${t.name || "tier"}`} className="text-zinc-400 hover:text-[#BA1A1A] cursor-pointer">
                                  <Trash2 className="size-3.5" />
                                </button>
                              </span>
                            </td>
                          </tr>
                        )}
                        {errors[`tier.${t.id}`] && (
                          <tr>
                            <td colSpan={5} className="px-5 pb-2">
                              <FieldError message={errors[`tier.${t.id}`]} />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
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
          )}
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
                <span className="mt-2 max-w-full truncate text-[13px] font-semibold text-zinc-900">{poster ? poster.name : event?.image ? "Replace the current poster" : "Drag & drop or browse"}</span>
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
              <FieldError message={errors.image} />
              {!editing && (
                <>
                  <button type="button" onClick={() => galleryInput.current?.click()} className={`${OUTLINE} mt-3 h-9 w-full`}>
                    <Plus className="size-4" /> Add gallery images
                  </button>
                  <input
                    ref={galleryInput}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    aria-label="Gallery images"
                    className="sr-only"
                    onChange={(e) => {
                      const picked = [...(e.target.files ?? [])];
                      setGallery((list) => [...list, ...picked]);
                      e.target.value = "";
                    }}
                  />
                  {gallery.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-[#6C6C6C]">
                      {gallery.map((file, i) => (
                        <li key={`${file.name}-${i}`} className="flex items-center justify-between gap-2">
                          <span className="truncate">{file.name}</span>
                          <button type="button" onClick={() => setGallery((list) => list.filter((_, n) => n !== i))} aria-label={`Remove ${file.name}`} className="text-zinc-400 hover:text-[#BA1A1A] cursor-pointer">
                            <X className="size-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          </Panel>
          <Panel title="Publishing">
            <div className="space-y-4 p-5">
              <Field label="Visibility" hint="Private events carry a higher convenience fee.">
                <SelectInput value={form.visibility} onChange={(e) => set("visibility", e.target.value as keyof typeof VISIBILITY)} options={Object.keys(VISIBILITY)} />
              </Field>
              <Field label="Booking opens" hint={BACKEND_PENDING}>
                <SelectInput disabled title={BACKEND_PENDING} options={["Immediately after approval"]} />
              </Field>
            </div>
          </Panel>
          <Panel title="Checklist">
            <ul className="space-y-2.5 p-5">
              <CheckItem done={hasBasics} label="Basic information" />
              <CheckItem done={hasVenue} label="Date & venue" />
              {!editing && <CheckItem done={hasTier} label="At least 1 ticket tier" />}
              <CheckItem done={hasPoster} label="Poster uploaded" />
            </ul>
          </Panel>
        </div>
      </div>

      {notifyPrompt && (
        <ConfirmModal
          title="Email ticket holders?"
          subtitle={event!.sold ? `${count(event!.sold)} tickets sold` : "This event may have sold tickets"}
          confirmLabel="Save & Notify"
          tone="amber"
          pending={busy}
          onClose={() => setNotifyPrompt(null)}
          onConfirm={() => {
            const { submit } = notifyPrompt;
            setNotifyPrompt(null);
            void saveEdit(submit);
          }}
        >
          <p className="text-[13px] leading-5 text-zinc-800">You changed the date, time or location. Everyone with a ticket will be emailed about the change when you save.</p>
        </ConfirmModal>
      )}
    </div>
  );
}

export function CreateEventView() {
  return <EventForm />;
}

export function EditEventView({ id }: { id: string }) {
  const role = usePortalRole();
  const event = useMyEvent(id);
  if (role === "admin") {
    return (
      <div className={PAGE}>
        <BackendNotice>Editing an event is an organizer action. Admins can change an event&apos;s status and fees from its detail page.</BackendNotice>
      </div>
    );
  }
  return (
    <DataState query={event}>
      <EventForm key={event.data?.id} event={event.data} />
    </DataState>
  );
}

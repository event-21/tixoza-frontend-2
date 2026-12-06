"use client";

// Create / Edit Event wizard (screens 12–16): form model, per-step validation, guest-list CSV parsing, draft storage,
// and the create / save sequences. The component in src/components/organizer-flow/wizard only renders this.
import { useQuery } from "@tanstack/react-query";
import { apiFieldErrors } from "@/lib/api/client";
import {
  addEventAttachments,
  createEvent,
  createTicketType,
  deleteTicketType,
  getMyEvent,
  getMyOrganizer,
  listInvitations,
  listTicketTypes,
  removeEventAttachment,
  updateEvent,
  updateTicketType,
  uploadInvitations,
} from "@/lib/api/organizers";
import { CURRENCY, fromIstParts, IST, posterProblem, toEventDetail, toIstParts, toTicketRow, type EventDetailData, type TicketRow } from "@/lib/portal/eventsAdapters";
import { emailSchema, eventCreateSchema, imageFileSchema, ticketCreateSchema, ticketUpdateSchema, validate, ValidationError, type EventInput, type TicketInput } from "@/lib/validation";
import { ORG_KEYS } from "./keys";

/* ------------------------------------------------------------------ */
/* Model                                                                */
/* ------------------------------------------------------------------ */

export const STEPS = ["Event Details", "Date & Venue", "Tickets", "Photos", "Preview"] as const;
export const LAST_STEP = STEPS.length - 1;
export const MAX_DESCRIPTION_WORDS = 100;
export const MAX_GALLERY = 10;
export const MAX_GUESTS = 5000;
const MAX_GUEST_FILE_BYTES = 5 * 1024 * 1024;

export const STANDARD_CITIES = ["Ahmedabad", "Bengaluru", "Delhi", "Gandhinagar", "Mumbai", "Surat", "Vadodara"];
export const COUNTRIES = ["India"];

export type Visibility = "public" | "private";

export interface TierDraft {
  /** Local id for React keys and error paths */
  key: string;
  /** Set for a tier that already exists on the server (edit mode) */
  serverId?: string;
  name: string;
  price: string;
  quantity: string;
  salesStartDate: string;
  salesStartTime: string;
  salesEndDate: string;
  salesEndTime: string;
  maxPerOrder: string;
  active: boolean;
}

export interface WizardForm {
  title: string;
  category: string;
  tags: string[];
  highlights: string[];
  facilities: string[];
  description: string;
  visibility: Visibility;
  capacity: string;
  /** Shown in the design; the event API has no country field, so it isn't sent. */
  country: string;
  /** `is_refundable`: whether attendees may cancel for a refund. Off by default, as on the backend. */
  refundable: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  venue: string;
  city: string;
  address: string;
  tiers: TierDraft[];
}

export interface GuestList {
  fileName: string;
  size: number;
  /** Data rows in the file, header excluded */
  rows: number;
  invalid: number;
  duplicates: number;
  emails: string[];
}

/** Files and the guest list live outside the form: they can't go into the localStorage draft. */
export interface WizardFiles {
  thumbnail: File | null;
  gallery: File[];
  /** Existing gallery attachments the organizer removed (edit mode); applied on save */
  removedAttachments: string[];
  guests: GuestList | null;
}

let tierSeq = 0;
export const newTierKey = () => `t${Date.now().toString(36)}${(tierSeq++).toString(36)}`;

/** Current date and time in IST, in the wizard's formats: { date: "yyyy-mm-dd", time: "HH:mm" }. */
export function istNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

/** A new ticket type goes on sale now by default; the organizer can move it later. */
export const emptyTier = (): TierDraft => ({
  key: newTierKey(),
  name: "",
  price: "",
  quantity: "",
  salesStartDate: istNow().date,
  salesStartTime: istNow().time,
  salesEndDate: "",
  salesEndTime: "",
  maxPerOrder: "",
  active: true,
});

export const emptyForm = (): WizardForm => ({
  title: "",
  category: "",
  tags: [],
  highlights: [],
  facilities: [],
  description: "",
  visibility: "public",
  capacity: "",
  country: "India",
  refundable: false,
  startDate: "",
  startTime: "",
  endDate: "",
  endTime: "",
  venue: "",
  city: "",
  address: "",
  tiers: [emptyTier()],
});

export function tierFromServer(row: TicketRow): TierDraft {
  const start = toIstParts(row.salesStart);
  const end = toIstParts(row.salesEnd);
  return {
    key: `s-${row.id}`,
    serverId: row.id,
    name: row.name,
    price: row.price === null ? "" : String(row.price),
    quantity: row.quantity === null ? "" : String(row.quantity),
    salesStartDate: start.date,
    salesStartTime: start.time,
    salesEndDate: end.date,
    salesEndTime: end.time,
    maxPerOrder: row.maxPerOrder === null ? "" : String(row.maxPerOrder),
    active: row.isActive,
  };
}

export function formFromServer(event: EventDetailData, tickets: TicketRow[]): WizardForm {
  const start = toIstParts(event.startAt);
  const end = toIstParts(event.endAt);
  return {
    title: event.name === "Untitled event" ? "" : event.name,
    category: event.category,
    tags: event.tags,
    highlights: event.highlights,
    facilities: event.facilities,
    description: event.description,
    visibility: event.privacy === "private" ? "private" : "public",
    capacity: event.capacity === null ? "" : String(event.capacity),
    country: "India",
    refundable: event.isRefundable ?? false,
    startDate: start.date,
    startTime: start.time,
    endDate: end.date,
    endTime: end.time,
    venue: event.venue,
    city: event.city,
    address: event.address,
    tiers: tickets.map(tierFromServer),
  };
}

export const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const isBlank = (value: string) => value.trim() === "";
const toNum = (value: string) => (isBlank(value) ? NaN : Number(value));

/* ------------------------------------------------------------------ */
/* Payloads                                                             */
/* ------------------------------------------------------------------ */

export const startAtOf = (f: Pick<WizardForm, "startDate" | "startTime">) => fromIstParts(f.startDate, f.startTime);
export const endAtOf = (f: Pick<WizardForm, "endDate" | "endTime">) => fromIstParts(f.endDate, f.endTime);

export function eventInput(form: WizardForm): EventInput {
  return {
    title: form.title,
    description: form.description,
    category: form.category.trim() || undefined,
    tags: form.tags,
    highlights: form.highlights,
    facilities: form.facilities,
    venue: form.venue,
    address: form.address,
    city: form.city || undefined,
    start_at: startAtOf(form),
    end_at: endAtOf(form),
    timezone: IST,
    capacity: form.capacity,
    currency: CURRENCY,
    privacy_type: form.visibility,
    is_refundable: form.refundable,
  };
}

export function tierInput(t: TierDraft): TicketInput {
  const salesStart = fromIstParts(t.salesStartDate, t.salesStartTime);
  const salesEnd = fromIstParts(t.salesEndDate, t.salesEndTime);
  return {
    name: t.name,
    price: t.price,
    quantity: t.quantity,
    is_active: t.active,
    ...(salesStart && { sales_start: salesStart }),
    ...(salesEnd && { sales_end: salesEnd }),
    ...(!isBlank(t.maxPerOrder) && { max_per_order: t.maxPerOrder }),
  };
}

/* ------------------------------------------------------------------ */
/* Validation                                                           */
/* ------------------------------------------------------------------ */

export type Errors = Record<string, string>;
export const tierPath = (key: string, field: keyof TierDraft) => `tiers.${key}.${field}`;

export interface CheckContext {
  editing: boolean;
  files: WizardFiles;
  /** Edit mode: the event already has a thumbnail */
  hasImage: boolean;
  /** Number of guests already invited: 0 for a new or public event, null while unknown */
  invitedCount: number | null;
  /** Edit mode: tiers as loaded, to know which sales starts were changed */
  originalTiers: Map<string, TierDraft>;
  now?: number;
}

function detailsErrors(form: WizardForm, ctx: CheckContext): Errors {
  const e: Errors = {};
  const schema: Errors = validate(eventCreateSchema, eventInput(form)).errors;
  if (isBlank(form.title)) e.title = "Event title is required.";
  else if (schema.title) e.title = schema.title;
  if (!form.category.trim()) e.category = "Select a category, or type one under Others.";
  if (!form.tags.length) e.tags = "Tags are required.";
  if (isBlank(form.description)) e.description = "Description is required.";
  else if (wordCount(form.description) > MAX_DESCRIPTION_WORDS) e.description = `Keep the description to ${MAX_DESCRIPTION_WORDS} words or fewer.`;
  else if (schema.description) e.description = schema.description;
  if (form.visibility === "private" && !ctx.files.guests && ctx.invitedCount === 0) e.guests = "Upload a guest list for a private event.";
  return e;
}

function venueErrors(form: WizardForm, ctx: CheckContext): Errors {
  const e: Errors = {};
  const schema: Errors = validate(eventCreateSchema, eventInput(form)).errors;
  for (const key of ["capacity", "venue", "address"] as const) if (schema[key]) e[key] = schema[key]!;
  if (isBlank(form.capacity)) e.capacity = "Capacity is required.";
  if (!form.startDate) e.startDate = "Pick a start date.";
  if (!form.startTime) e.startTime = "Pick a start time.";
  if (!form.endDate) e.endDate = "Pick an end date.";
  if (!form.endTime) e.endTime = "Pick an end time.";
  if (!form.city.trim()) e.city = "Select a city.";
  const start = Date.parse(startAtOf(form));
  const end = Date.parse(endAtOf(form));
  if (!e.startDate && !e.startTime && !ctx.editing && start <= (ctx.now ?? Date.now())) e.startDate = "The event must start in the future.";
  if (!e.endDate && !e.endTime && !Number.isNaN(start) && end <= start) e.endDate = "End must be after the start.";
  return e;
}

export function tierErrors(t: TierDraft, form: WizardForm, ctx: CheckContext): Partial<Record<keyof TierDraft, string>> {
  const isNew = !t.serverId;
  const input = tierInput(t);
  const schema: Errors = validate(isNew ? ticketCreateSchema : ticketUpdateSchema, input).errors;
  const e: Partial<Record<keyof TierDraft, string>> = {};
  if (schema.name) e.name = schema.name;
  if (isBlank(t.price)) e.price = "Enter a price.";
  else if (schema.price) e.price = schema.price;
  if (isBlank(t.quantity)) e.quantity = "Enter a quantity.";
  else if (schema.quantity) e.quantity = schema.quantity;
  else if (isNew && toNum(t.quantity) < 1) e.quantity = "Quantity must be at least 1";
  if (schema.max_per_order) e.maxPerOrder = schema.max_per_order;
  else if (!isBlank(t.maxPerOrder) && !isBlank(t.quantity) && toNum(t.maxPerOrder) > toNum(t.quantity)) e.maxPerOrder = "Can't be more than the quantity";

  if (!!t.salesStartDate !== !!t.salesStartTime) e[t.salesStartDate ? "salesStartTime" : "salesStartDate"] = "Pick both a date and a time";
  if (!!t.salesEndDate !== !!t.salesEndTime) e[t.salesEndDate ? "salesEndTime" : "salesEndDate"] = "Pick both a date and a time";

  const now = ctx.now ?? Date.now();
  const salesStart = Date.parse(input.sales_start ?? "");
  const salesEnd = Date.parse(input.sales_end ?? "");
  // Sales can run from now (the default) until the event ends.
  const eventEnd = Date.parse(endAtOf(form));
  const original = t.serverId ? ctx.originalTiers.get(t.serverId) : undefined;
  if (!e.salesStartDate && !Number.isNaN(salesStart)) {
    if (!Number.isNaN(eventEnd) && salesStart >= eventEnd) e.salesStartDate = "Sales must open before the event ends";
  }
  if (!e.salesEndDate && !Number.isNaN(salesEnd)) {
    if (!Number.isNaN(eventEnd) && salesEnd > eventEnd) e.salesEndDate = "Sales must close by the time the event ends";
    else if (!Number.isNaN(salesStart) && salesEnd <= salesStart) e.salesEndDate = "Sales end must be after sales start";
    else if (salesEnd <= now && (isNew || original?.salesEndDate !== t.salesEndDate || original?.salesEndTime !== t.salesEndTime)) e.salesEndDate = "Sales end can't be in the past";
  }
  return e;
}

export const tierTotal = (form: WizardForm) => form.tiers.reduce((sum, t) => sum + (Number.isInteger(toNum(t.quantity)) && toNum(t.quantity) > 0 ? toNum(t.quantity) : 0), 0);

function ticketsErrors(form: WizardForm, ctx: CheckContext): Errors {
  const e: Errors = {};
  if (!form.tiers.length) e.tiers = "Add at least one ticket type.";
  for (const t of form.tiers) for (const [field, message] of Object.entries(tierErrors(t, form, ctx))) e[tierPath(t.key, field as keyof TierDraft)] = message!;
  const capacity = toNum(form.capacity);
  const total = tierTotal(form);
  if (Number.isFinite(capacity) && total > capacity)
    e.tiers = `Your ticket quantities add up to ${total.toLocaleString("en-IN")}, more than the event capacity of ${capacity.toLocaleString("en-IN")}. Lower them, or raise the capacity in Date & Venue.`;
  return e;
}

function photosErrors(_form: WizardForm, ctx: CheckContext): Errors {
  const e: Errors = {};
  if (!ctx.files.thumbnail && !ctx.hasImage) e.thumbnail = "Add a thumbnail for your event.";
  return e;
}

const CHECKS = [detailsErrors, venueErrors, ticketsErrors, photosErrors, () => ({})];

export const stepErrors = (step: number, form: WizardForm, ctx: CheckContext): Errors => CHECKS[step]?.(form, ctx) ?? {};

/** Which step shows a field: used to jump to a server error. */
const STEP_OF_FIELD: Record<string, number> = {
  title: 0,
  category: 0,
  tags: 0,
  highlights: 0,
  facilities: 0,
  description: 0,
  guests: 0,
  capacity: 1,
  startDate: 1,
  startTime: 1,
  endDate: 1,
  endTime: 1,
  venue: 1,
  city: 1,
  address: 1,
  tiers: 2,
  thumbnail: 3,
  gallery: 3,
};
export const stepOfField = (key: string) => (key.startsWith("tiers.") ? 2 : (STEP_OF_FIELD[key] ?? null));

/** API field names → form fields, so a 400 shows next to the right input. */
const API_TO_FORM: Record<string, string> = {
  title: "title",
  description: "description",
  category: "category",
  tags: "tags",
  highlights: "highlights",
  facilities: "facilities",
  privacy_type: "guests",
  capacity: "capacity",
  start_at: "startDate",
  end_at: "endDate",
  venue: "venue",
  address: "address",
  city: "city",
  image: "thumbnail",
  attachments: "gallery",
};

/** Per-field errors from a failed save, plus the message to show when some of it has no field. */
export function failureOf(err: unknown): { fields: Errors; message: string } {
  const raw = err instanceof ValidationError ? err.fields : apiFieldErrors(err);
  const fields: Errors = {};
  for (const [key, value] of Object.entries(raw)) if (API_TO_FORM[key]) fields[API_TO_FORM[key]] = value;
  const unmapped = Object.entries(raw).find(([key]) => !API_TO_FORM[key]);
  return { fields, message: unmapped ? unmapped[1] : Object.keys(fields).length ? "" : messageOf(err) };
}

export const messageOf = (err: unknown) => (err instanceof Error && err.message ? err.message : "Something went wrong. Please try again.");

/* ------------------------------------------------------------------ */
/* Files                                                                */
/* ------------------------------------------------------------------ */

export const thumbnailProblem = (file: File) => posterProblem(file).replace("Poster", "Thumbnail");
export const galleryProblem = (file: File) => {
  const result = validate(imageFileSchema, file);
  return result.ok ? "" : (Object.values(result.errors)[0] ?? "This file can't be used");
};

/** RFC 4180-ish: quoted fields, doubled quotes, CRLF or LF. */
export function parseCsv(text: string, delimiter = ","): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const isEmail = (value: string) => emailSchema.safeParse(value).success;

/** Reads a guest list in the browser. Only CSV: no spreadsheet parser is installed, so Excel files must be saved as CSV. */
export async function readGuestFile(file: File): Promise<GuestList> {
  if (/\.(xlsx?|xlsm|ods)$/i.test(file.name)) throw new Error("Excel files can't be read here yet. In Excel, choose File › Save As › CSV, then upload the .csv file.");
  if (!/\.csv$/i.test(file.name)) throw new Error("Choose a .csv file with an “email” column.");
  if (file.size === 0) throw new Error("This file is empty.");
  if (file.size > MAX_GUEST_FILE_BYTES) throw new Error("The file must be 5 MB or smaller.");
  const text = (await file.text()).replace(/^﻿/, "");
  const firstLine = text.slice(0, text.search(/\r?\n|$/));
  const delimiter = [",", ";", "\t"].map((d) => [d, firstLine.split(d).length] as const).sort((a, b) => b[1] - a[1])[0]![0];
  const rows = parseCsv(text, delimiter);
  if (!rows.length) throw new Error("This file is empty.");
  const header = rows[0]!.map((h) => h.trim().toLowerCase());
  let column = header.findIndex((h) => h === "email" || h === "e-mail" || h === "email address");
  if (column < 0) column = header.findIndex((h) => h.includes("email"));
  if (column < 0) throw new Error("No “email” column found. Add a header row with a column named “email”.");
  const data = rows.slice(1);
  const seen = new Set<string>();
  let invalid = 0;
  let duplicates = 0;
  for (const row of data) {
    const value = (row[column] ?? "").trim().toLowerCase();
    if (!value || !isEmail(value)) invalid++;
    else if (seen.has(value)) duplicates++;
    else seen.add(value);
  }
  if (!seen.size) throw new Error("No valid email addresses were found in this file.");
  if (seen.size > MAX_GUESTS) throw new Error(`This list has ${seen.size.toLocaleString("en-IN")} emails. The limit is 5,000 per upload.`);
  return { fileName: file.name, size: file.size, rows: data.length, invalid, duplicates, emails: [...seen] };
}

/** The list as the one-column CSV the invitations endpoint takes. */
export const guestCsvFile = (guests: GuestList) => new File([`email\r\n${guests.emails.join("\r\n")}\r\n`], "guest-list.csv", { type: "text/csv" });

export const formatBytes = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`);

/* ------------------------------------------------------------------ */
/* Draft auto-save                                                      */
/* ------------------------------------------------------------------ */

export interface StoredDraft {
  form: WizardForm;
  step: number;
  savedAt: number;
}

export const draftKey = (userId: string, eventId?: string) => `tixoza-event-draft:v1:${userId}:${eventId ?? "new"}`;

export function loadDraft(key: string): StoredDraft | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDraft>;
    const f = parsed.form as Partial<WizardForm> | undefined;
    if (!f || typeof f !== "object" || typeof parsed.savedAt !== "number" || !Array.isArray(f.tiers) || !Array.isArray(f.tags)) return null;
    const form = { ...emptyForm(), ...f, tiers: f.tiers.map((t) => ({ ...emptyTier(), ...t })) } as WizardForm;
    return { form, step: Math.min(Math.max(Number(parsed.step) || 0, 0), LAST_STEP), savedAt: parsed.savedAt };
  } catch {
    return null;
  }
}

export function saveDraft(key: string, draft: StoredDraft) {
  try {
    window.localStorage.setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* storage blocked: nothing to clear */
  }
}

/* ------------------------------------------------------------------ */
/* Queries                                                              */
/* ------------------------------------------------------------------ */

export const useWizardOrganizer = (enabled = true) => useQuery({ queryKey: ORG_KEYS.profile, queryFn: getMyOrganizer, enabled });

export function useWizardSource(eventId: string | undefined) {
  const id = eventId ?? "";
  const event = useQuery({ queryKey: [...ORG_KEYS.event(id), "wizard"], queryFn: async () => toEventDetail(await getMyEvent(id)), enabled: !!eventId, staleTime: 0 });
  const tickets = useQuery({ queryKey: [...ORG_KEYS.eventTickets(id), "wizard"], queryFn: async () => (await listTicketTypes(id)).map(toTicketRow), enabled: !!eventId, staleTime: 0 });
  const invitations = useQuery({
    queryKey: [...ORG_KEYS.event(id), "invitations", "wizard"],
    queryFn: () => listInvitations(id),
    enabled: !!eventId && event.data?.privacy === "private",
  });
  return { event, tickets, invitations };
}

/* ------------------------------------------------------------------ */
/* Submit                                                               */
/* ------------------------------------------------------------------ */

export interface SubmitOutcome {
  id: string;
  /** Steps that didn't go through, in words for the toast */
  problems: string[];
  /** Where the organizer can fix what's left */
  tab?: "tickets";
}

const failedTierText = (failed: { name: string; message: string }[]) =>
  `${failed.length === 1 ? "1 ticket type" : `${failed.length} ticket types`} couldn't be saved (${failed[0]!.name || "Untitled"}: ${failed[0]!.message.replace(/\.$/, "")})`;

/**
 * Create mode: draft event with photos → ticket types one by one (each is checked against the capacity the one before
 * left) → guest list → submit for approval. Throws only when the event itself can't be created; anything after that is
 * reported in `problems` and the event is kept.
 */
export async function createEventFlow(organizerId: string, form: WizardForm, files: WizardFiles): Promise<SubmitOutcome> {
  const event = await createEvent(organizerId, { ...eventInput(form), status: "draft" }, files.thumbnail ?? undefined, files.gallery);
  const id = event.id;
  const problems: string[] = [];
  let tab: SubmitOutcome["tab"];

  const failed: { name: string; message: string }[] = [];
  for (const tier of form.tiers) {
    try {
      await createTicketType(id, tierInput(tier));
    } catch (err) {
      failed.push({ name: tier.name.trim(), message: messageOf(err) });
    }
  }
  if (failed.length) {
    problems.push(`${failedTierText(failed)}. Add ${failed.length === 1 ? "it" : "them"} under Ticket types.`);
    tab = "tickets";
  }

  if (form.visibility === "private" && files.guests) {
    try {
      await uploadInvitations(id, guestCsvFile(files.guests));
    } catch (err) {
      problems.push(`The guest list wasn't uploaded (${messageOf(err)}). Upload it again from Edit Event.`);
    }
  }

  if (!problems.length) {
    try {
      await updateEvent(id, { status: "pending_approval" });
    } catch (err) {
      problems.push(`It's saved as a draft but wasn't sent for approval (${messageOf(err)}). Open Edit Event and save to send it again.`);
    }
  } else {
    problems.push("The event is saved as a draft and wasn't sent for approval. Once that's fixed, open Edit Event and save to send it.");
  }
  return { id, problems, tab };
}

const NOTIFYING: (keyof EventInput)[] = ["start_at", "end_at", "venue", "address", "city"];

/** Only what changed, so a save never re-sends fields that email ticket holders. */
export function eventPatch(form: WizardForm, original: WizardForm): Partial<EventInput> {
  const next = eventInput(form);
  const before = eventInput(original);
  const patch: Partial<EventInput> = {};
  const keys: (keyof EventInput)[] = ["title", "description", "category", "tags", "highlights", "facilities", "venue", "address", "city", "capacity", "privacy_type", "is_refundable"];
  for (const key of keys) if (JSON.stringify(next[key] ?? null) !== JSON.stringify(before[key] ?? null)) (patch as Record<string, unknown>)[key] = next[key];
  if (Date.parse(next.start_at) !== Date.parse(before.start_at)) patch.start_at = next.start_at;
  if (Date.parse(next.end_at) !== Date.parse(before.end_at)) patch.end_at = next.end_at;
  return patch;
}

export const notifiesHolders = (patch: Partial<EventInput>) => NOTIFYING.some((key) => key in patch);

export function tierPatch(t: TierDraft, original: TierDraft): Partial<TicketInput> {
  const next = tierInput(t);
  const before = tierInput(original);
  const patch: Partial<TicketInput> = {};
  if (next.name.trim() !== before.name.trim()) patch.name = next.name;
  if (Number(next.price) !== Number(before.price)) patch.price = next.price;
  if (Number(next.quantity) !== Number(before.quantity)) patch.quantity = next.quantity;
  if (next.is_active !== before.is_active) patch.is_active = next.is_active;
  if ((next.sales_start ?? "") !== (before.sales_start ?? "") && next.sales_start) patch.sales_start = next.sales_start;
  if ((next.sales_end ?? "") !== (before.sales_end ?? "") && next.sales_end) patch.sales_end = next.sales_end;
  if (String(next.max_per_order ?? "") !== String(before.max_per_order ?? "") && next.max_per_order !== undefined) patch.max_per_order = next.max_per_order;
  return patch;
}

export interface EditPlan {
  patch: Partial<EventInput>;
  creates: TierDraft[];
  updates: { tier: TierDraft; patch: Partial<TicketInput> }[];
  deletes: TierDraft[];
  addPhotos: File[];
  removePhotos: string[];
  guests: GuestList | null;
  thumbnail: File | null;
  submitForApproval: boolean;
}

export function planEdit(event: EventDetailData, form: WizardForm, original: WizardForm, files: WizardFiles): EditPlan {
  const originalTiers = new Map(original.tiers.map((t) => [t.serverId!, t]));
  const kept = new Set(form.tiers.map((t) => t.serverId).filter(Boolean));
  return {
    patch: eventPatch(form, original),
    creates: form.tiers.filter((t) => !t.serverId),
    updates: form.tiers
      .filter((t) => t.serverId && originalTiers.has(t.serverId))
      .map((t) => ({ tier: t, patch: tierPatch(t, originalTiers.get(t.serverId!)!) }))
      .filter((u) => Object.keys(u.patch).length),
    deletes: original.tiers.filter((t) => !kept.has(t.serverId)),
    addPhotos: files.gallery,
    removePhotos: files.removedAttachments,
    guests: form.visibility === "private" ? files.guests : null,
    thumbnail: files.thumbnail,
    // A draft (e.g. one whose first submit stopped part-way) goes to review when it's saved here.
    submitForApproval: event.status === "draft",
  };
}

export const planIsEmpty = (p: EditPlan) =>
  !Object.keys(p.patch).length && !p.creates.length && !p.updates.length && !p.deletes.length && !p.addPhotos.length && !p.removePhotos.length && !p.guests && !p.thumbnail && !p.submitForApproval;

/**
 * Edit mode. The event PATCH goes first and throws on failure (nothing else is sent); later steps are collected in
 * `problems`. Tiers: deletes, then updates, then creates, so freed capacity is available to the new ones.
 */
export async function saveEditFlow(eventId: string, plan: EditPlan): Promise<SubmitOutcome> {
  const problems: string[] = [];
  let tab: SubmitOutcome["tab"];
  if (Object.keys(plan.patch).length || plan.thumbnail) await updateEvent(eventId, plan.patch, plan.thumbnail ?? undefined);

  for (const id of plan.removePhotos) {
    try {
      await removeEventAttachment(eventId, id);
    } catch (err) {
      problems.push(`A gallery photo wasn't removed (${messageOf(err)}).`);
      break;
    }
  }
  if (plan.addPhotos.length) {
    try {
      await addEventAttachments(eventId, plan.addPhotos);
    } catch (err) {
      problems.push(`New gallery photos weren't uploaded (${messageOf(err)}).`);
    }
  }

  const failed: { name: string; message: string }[] = [];
  for (const t of plan.deletes) {
    try {
      await deleteTicketType(eventId, t.serverId!);
    } catch (err) {
      failed.push({ name: t.name, message: messageOf(err) });
    }
  }
  for (const { tier, patch } of plan.updates) {
    try {
      await updateTicketType(eventId, tier.serverId!, patch);
    } catch (err) {
      failed.push({ name: tier.name, message: messageOf(err) });
    }
  }
  for (const t of plan.creates) {
    try {
      await createTicketType(eventId, tierInput(t));
    } catch (err) {
      failed.push({ name: t.name, message: messageOf(err) });
    }
  }
  if (failed.length) {
    problems.push(`${failedTierText(failed)}. Check them under Ticket types.`);
    tab = "tickets";
  }

  if (plan.guests) {
    try {
      await uploadInvitations(eventId, guestCsvFile(plan.guests));
    } catch (err) {
      problems.push(`The guest list wasn't uploaded (${messageOf(err)}).`);
    }
  }

  if (plan.submitForApproval) {
    if (problems.length) problems.push("The event is still a draft. Fix the above, then save again to send it for approval.");
    else {
      try {
        await updateEvent(eventId, { status: "pending_approval" });
      } catch (err) {
        problems.push(`Changes are saved, but the event wasn't sent for approval (${messageOf(err)}).`);
      }
    }
  }
  return { id: eventId, problems, tab };
}

export const isVerificationError = (message: string) => /verif/i.test(message);

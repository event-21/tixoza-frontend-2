// Request validation. Every write in src/lib/api runs through `checked()`, so a form that forgets a rule still can't
// send a bad payload; forms use `validate()` to show the messages next to their fields. The backend stays the authority.
import { z } from "zod";

/** Thrown by `checked()`. `message` is safe to show in a toast. */
export class ValidationError extends Error {
  constructor(
    message: string,
    public fields: Record<string, string>,
  ) {
    super(message);
    this.name = "ValidationError";
  }
}

const fieldsOf = (error: z.ZodError) => {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[issue.path.join(".") || "_"] ??= issue.message;
  return fields;
};

export function validate<S extends z.ZodType>(schema: S, input: unknown) {
  const parsed = schema.safeParse(input);
  return parsed.success
    ? ({ ok: true, data: parsed.data, errors: {} } as const)
    : ({ ok: false, data: null, errors: fieldsOf(parsed.error) } as const);
}

export function checked<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const parsed = schema.safeParse(input);
  if (parsed.success) return parsed.data;
  const fields = fieldsOf(parsed.error);
  throw new ValidationError(Object.values(fields)[0] ?? "Please check the form", fields);
}

/* ------------------------------------------------------------------ */
/* Building blocks                                                      */
/* ------------------------------------------------------------------ */

const text = (label: string, max: number, min = 1) =>
  z.string().trim().min(min, min === 1 ? `${label} is required` : `${label} needs at least ${min} characters`).max(max, `${label} is too long (max ${max})`);

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")).pipe(z.string().max(254));
/** Indian mobile, with or without +91. */
export const phoneSchema = z.string().trim().regex(/^(\+?91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit mobile number");
/** Django's default validators reject short and all-digit passwords; the backend's full rule set isn't documented. */
export const passwordSchema = z.string().min(8, "Use at least 8 characters").max(128, "Password is too long").regex(/[A-Za-z]/, "Add at least one letter").regex(/\d/, "Add at least one number");
export const reasonSchema = text("Reason", 500, 5);
export const uuidSchema = z.uuid("Invalid id");
const moneySchema = z.coerce.number("Enter a valid amount").min(0, "Amount can't be negative").max(10_000_000, "Amount is too large").multipleOf(0.01, "Use at most 2 decimals");
const isoDate = (label: string) => z.string().trim().refine((v) => !Number.isNaN(Date.parse(v)), `${label} isn't a valid date`);
const lettered = (label: string) => text(label, 120, 3).refine((v) => /\p{L}/u.test(v), `${label} must contain letters`);
const coordinate = (label: string, limit: number) =>
  z.string().trim().regex(/^-?\d{1,3}(\.\d{1,6})?$/, `${label} takes up to 6 decimals`).refine((v) => Math.abs(Number(v)) <= limit, `${label} is out of range`);

/* ------------------------------------------------------------------ */
/* Accounts                                                             */
/* ------------------------------------------------------------------ */

/** Letters from any script, spaces, hyphens and dots, e.g. "Vallabh Vidyanagar", "St. Thomas Mount", "Navi-Mumbai". */
export const citySchema = z.string().trim().max(100, "City is too long").regex(/^\p{L}[\p{L}\p{M} .-]*$/u, "Use letters, spaces, hyphens or dots only");

export const profileUpdateSchema = z.object({
  name: text("Name", 150).optional(),
  email: emailSchema.optional(),
  phone: phoneSchema.nullable().optional(),
  dob: z.iso.date("Enter a valid date").nullable().optional(),
  city: citySchema.nullable().optional(),
  timezone: z.string().trim().max(64).nullable().optional(),
});

export const changePasswordSchema = z
  .object({ old_password: z.string().min(1, "Enter your current password"), new_password: passwordSchema })
  .refine((v) => v.old_password !== v.new_password, { path: ["new_password"], message: "Choose a different password" });

/* ------------------------------------------------------------------ */
/* Organizer profile                                                    */
/* ------------------------------------------------------------------ */

export const onboardSchema = z.object({ organization_name: text("Organization name", 200, 2) });

export const payoutAccountSchema = z.object({
  account_type: z.literal("bank_account"),
  account_holder_name: lettered("Account holder name"),
  bank_name: lettered("Bank name"),
  account_number: z.string().trim().regex(/^\d{9,18}$/, "Account number must be 9 to 18 digits"),
  ifsc: z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid IFSC, e.g. SBIN0002181"),
  branch_name: lettered("Branch name"),
});

const PAN = /^[A-Z]{5}\d{4}[A-Z]$/;
const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
/** Empty is allowed: it clears the field. */
const taxIdSchema = z.string().trim().toUpperCase().refine((v) => !v || PAN.test(v) || GSTIN.test(v), "Enter a valid PAN (ABCDE1234F) or GSTIN (22ABCDE1234F1Z5)");

export const orgUpdateSchema = z
  .object({
    organization_name: text("Organization name", 200, 2),
    short_bio: z.string().trim().max(500, "Bio is too long (max 500)"),
    phone: phoneSchema,
    address: text("Address", 300),
    city: text("City", 100),
    country: text("Country", 100),
    tax_id: taxIdSchema,
    payout_account: payoutAccountSchema,
  })
  .partial();

/* ------------------------------------------------------------------ */
/* Events and tickets                                                   */
/* ------------------------------------------------------------------ */

/** The categories organizers pick from, in this order; "Others" (added by the form) covers anything new. */
export const EVENT_CATEGORIES = [
  "Music",
  "Date",
  "Party",
  "Comedy",
  "Workshop",
  "Business",
  "Art & Performance",
  "Classes",
  "Sports",
  "Food & Drink",
  "Club Night",
  "Technology",
  // Added from the categories on BookMyShow, Eventbrite, Fatsoma, Luma and FastTicket.
  "Festivals",
  "Theatre",
  "Kids & Family",
  "Health & Wellness",
  "Fitness",
  "Spirituality",
  "Exhibitions",
  "Film & Screenings",
  "Conferences",
  "Community & Meetups",
  "Adventure & Outdoors",
  "Gaming",
  "Fashion & Lifestyle",
  "Charity & Causes",
  "Student Events",
] as const;

const policySchema = z.object({ title: text("Policy title", 120), body: text("Policy text", 1000) });

const eventFields = z.object({
  title: text("Title", 200, 3),
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens").max(200).optional(),
  description: text("Description", 5000, 10),
  venue: text("Venue", 200),
  address: text("Address", 300),
  city: z.string().trim().max(100).optional(),
  latitude: coordinate("Latitude", 90).optional(),
  longitude: coordinate("Longitude", 180).optional(),
  category: z.string().trim().max(50).optional(),
  highlights: z.array(text("Highlight", 200)).max(30).optional(),
  facilities: z.array(text("Facility", 200)).max(30).optional(),
  policies: z.array(policySchema).max(20).optional(),
  tags: z.array(text("Tag", 50)).max(30).optional(),
  start_at: isoDate("Start time"),
  end_at: isoDate("End time"),
  timezone: text("Timezone", 64),
  capacity: z.coerce.number("Enter a capacity").int("Capacity must be a whole number").min(1, "Capacity must be at least 1").max(1_000_000, "Capacity is too large"),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code"),
  requires_approval: z.boolean().optional(),
  is_refundable: z.boolean().optional(),
  privacy_type: z.enum(["public", "private"]).optional(),
  /** Organizers can only ask for review; publishing is an admin action. */
  status: z.enum(["draft", "pending_approval"]).optional(),
});

const endsAfterStart = (v: { start_at?: string; end_at?: string }) => !v.start_at || !v.end_at || Date.parse(v.end_at) > Date.parse(v.start_at);
const END_AFTER_START = { path: ["end_at"], message: "End time must be after the start time" };
const bothCoordinates = (v: { latitude?: string; longitude?: string }) => !!v.latitude === !!v.longitude;
const BOTH_COORDINATES = { path: ["longitude"], message: "Enter both latitude and longitude" };

export const eventCreateSchema = eventFields.refine(endsAfterStart, END_AFTER_START).refine(bothCoordinates, BOTH_COORDINATES);
export const eventUpdateSchema = eventFields.partial().refine(endsAfterStart, END_AFTER_START).refine(bothCoordinates, BOTH_COORDINATES);
export type EventInput = z.input<typeof eventCreateSchema>;

const ticketFields = z.object({
  name: text("Ticket name", 120),
  description: z.string().trim().max(500, "Description is too long (max 500)").optional(),
  price: z.coerce.number("Enter a valid price").min(0, "Price can't be negative").max(10_000_000, "Price is too large").multipleOf(0.01, "Use at most 2 decimals"),
  quantity: z.coerce.number("Enter a quantity").int("Quantity must be a whole number").min(0, "Quantity can't be negative").max(1_000_000, "Quantity is too large"),
  is_active: z.boolean().optional(),
  sales_start: isoDate("Sales start").optional(),
  sales_end: isoDate("Sales end").optional(),
  max_per_order: z.coerce.number().int().min(1, "Max per order must be at least 1").max(100).optional(),
});
const salesWindow = (v: { sales_start?: string; sales_end?: string }) => !v.sales_start || !v.sales_end || Date.parse(v.sales_end) > Date.parse(v.sales_start);
const SALES_WINDOW = { path: ["sales_end"], message: "Sales end must be after sales start" };

/** An existing tier may be sold down to 0, but a new one needs tickets to sell. */
export const ticketCreateSchema = ticketFields.refine((v) => v.quantity >= 1, { path: ["quantity"], message: "Quantity must be at least 1" }).refine(salesWindow, SALES_WINDOW);
export const ticketUpdateSchema = ticketFields.partial().refine(salesWindow, SALES_WINDOW);
export type TicketInput = z.input<typeof ticketCreateSchema>;

export const reorderSchema = z.array(z.object({ id: z.union([z.string(), z.number()]), order: z.number().int().min(0) })).min(1);
export const scannerSchema = z.object({ name: text("Scanner name", 80, 2) });
export const invitationIdentitySchema = z.string().trim().min(3).max(254);

/* ------------------------------------------------------------------ */
/* Orders, refunds, payouts                                             */
/* ------------------------------------------------------------------ */

export const bookingSchema = z.object({
  buyer_email: emailSchema,
  buyer_name: z.string().trim().max(150).optional(),
  items: z.array(z.object({ ticket_type: uuidSchema, quantity: z.number().int().min(1, "Pick at least 1 ticket").max(100) })).min(1, "Pick at least 1 ticket"),
  promo_code: z.string().trim().max(32).optional(),
});

export const refundSchema = z.object({ reason: reasonSchema });
export const cancelEventSchema = z.object({ reason: reasonSchema, cancel_event: z.boolean() });
export const adminRefundSchema = z.object({ reason: reasonSchema, refund_on_behalf_of: z.enum(["organizer", "user"]) });
export const withdrawalSchema = z.object({ amount: moneySchema.refine((v) => v > 0, "Enter an amount above 0") });
export const rejectionSchema = z.object({ rejection_reason: reasonSchema });
export const failureSchema = z.object({ failure_reason: reasonSchema });

/** `[min, null]` = no upper limit. */
export const platformRuleSchema = z.object({
  amount_range: z.tuple([z.number().min(0), z.number().positive().nullable()]).refine(([min, max]) => max === null || max > min, "The upper limit must be above the lower limit"),
  percentage: z.coerce.number("Enter a percentage").min(0, "Percentage can't be negative").max(100, "Percentage can't be above 100"),
});

export const adminEventUpdateSchema = z.object({
  status: z.enum(["draft", "pending_approval", "published", "unpublished", "cancelled"]).optional(),
  is_featured: z.boolean().optional(),
  featured_weight: z.number().int().min(0, "Weight can't be negative").optional(),
  is_refundable: z.boolean().optional(),
  requires_approval: z.boolean().optional(),
  tags: z.array(z.string().trim().min(1).max(50)).optional(),
  convenience_fee: z.object({ amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter a valid fee") }).optional(),
  ticket_types: z.array(z.object({ id: z.string(), platform_fee_percentage: z.object({ percentage: z.string(), currency: z.string() }) })).optional(),
});

export const adminUserUpdateSchema = z.object({
  name: text("Name", 150).optional(),
  phone: phoneSchema.optional(),
  is_active: z.boolean().optional(),
  organizer_profile: z.object({ organization_name: text("Organization name", 200, 2).optional(), tax_id: z.string().trim().max(32).optional(), is_verified: z.boolean().optional() }).optional(),
  verification_docs: z.array(z.object({ id: z.union([z.string(), z.number()]), reviewed: z.boolean() })).optional(),
});

/* ------------------------------------------------------------------ */
/* Reviews, support, scanner                                            */
/* ------------------------------------------------------------------ */

export const reviewCreateSchema = z.object({
  order: uuidSchema,
  rating: z.number().int().min(1, "Pick a rating").max(5),
  body: z.string().trim().max(2000, "Review is too long (max 2000)").optional(),
});
export const reviewUpdateSchema = reviewCreateSchema.omit({ order: true }).partial();

export const supportSchema = z.object({
  name: text("Name", 120, 2),
  email: emailSchema,
  subject: text("Subject", 150, 3),
  message: text("Message", 2000, 10),
});

export const scannerLoginSchema = z.object({ access_code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6,32}$/, "Enter the access code from your organizer") });
export const offlineScanSchema = z.array(z.object({ ticket_uuid: uuidSchema, scanned_at: isoDate("Scan time") }));

/* ------------------------------------------------------------------ */
/* Files                                                                */
/* ------------------------------------------------------------------ */

const MB = 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const fileRule = (types: string[], maxMb: number, label: string) =>
  z
    .custom<File>((f) => typeof File !== "undefined" && f instanceof File, `Choose a ${label}`)
    .refine((f) => f.size > 0, `The ${label} is empty`)
    .refine((f) => f.size <= maxMb * MB, `The ${label} must be under ${maxMb} MB`)
    .refine((f) => types.includes(f.type), `This file type isn't allowed for a ${label}`);

export const imageFileSchema = fileRule(IMAGE_TYPES, 5, "image");
export const kycFileSchema = fileRule([...IMAGE_TYPES, "application/pdf"], 10, "document");
/** Browsers report CSV as several types depending on the OS, so the extension is checked too. */
export const csvFileSchema = z
  .custom<File>((f) => typeof File !== "undefined" && f instanceof File, "Choose a CSV file")
  .refine((f) => /\.csv$/i.test(f.name), "Choose a .csv file")
  .refine((f) => f.size > 0 && f.size <= 5 * MB, "The CSV must be under 5 MB");

// Response shapes of the TixOza backend, checked against https://tixoza.com/api/ (samples in docs/api-samples/).

export interface CursorPage<T> {
  /** Total matches; only some list endpoints send it. */
  count?: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiVenue {
  city: string;
  country: string;
  venue: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
}

export interface ApiOrganizerSummary {
  id: string;
  slug: string;
  url: string;
  organization_name: string;
  short_bio: string;
  city: string;
  country: string;
  is_verified: boolean;
  published_at: string;
}

/** Card format shared by events list, trending, related and organizer events. */
export interface ApiEventCard {
  id: string;
  slug: string;
  title: string;
  description: string;
  tags: string[];
  /** Lowest active ticket price; null when no active tickets. A number, unlike ticket prices. */
  price: number | null;
  is_featured: boolean;
  is_refundable: boolean;
  start_at: string;
  end_at: string;
  venue: ApiVenue;
  organizer: ApiOrganizerSummary;
  currency: string;
  /** Free text set by the organizer */
  category: string;
  image: string | null;
  url: string;
  is_saved: boolean;
}

export interface ApiTicketType {
  id: string;
  name: string;
  description: string;
  /** Decimal string, e.g. "500.00" */
  price: string;
  currency: string;
  quantity: number;
  is_active: boolean;
  sales_start: string | null;
  sales_end: string | null;
  max_per_order: number;
}

export interface ApiAvailability {
  ticket_type_id: string;
  name: string;
  total: number;
  reserved: number;
  sold: number;
  available: number;
  status: string;
}

export interface ApiEventDetail extends ApiEventCard {
  ticket_types: ApiTicketType[];
  availability: {
    by_type: ApiAvailability[];
    totals: Omit<ApiAvailability, "ticket_type_id" | "name" | "total"> & { capacity: number };
  };
  attachments: { id: string; file: string; caption: string; order: number }[];
  facilities: string[];
  highlights: string[];
  policies: { title: string; body: string }[];
  timezone: string;
  /** Per paid ticket, decimal string */
  convenience_fee: string;
  total_views: number;
  unique_visitors: number;
}

export interface EventListParams {
  q?: string;
  location?: string;
  category?: string;
  date_from?: string;
  /** Exclusive: events starting before this day */
  date_to?: string;
  price_min?: number;
  price_max?: number;
  is_featured?: boolean;
  /** "upcoming" leaves out events that have ended, "past" keeps only those. */
  status?: "upcoming" | "past";
  ordering?: "start_at" | "-start_at" | "created_at" | "-created_at" | "min_price" | "-min_price";
  page_size?: number;
}

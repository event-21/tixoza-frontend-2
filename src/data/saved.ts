// Mock wishlist for the signed-in attendee until the saved-events API exists.

export type SavedGroup = "music" | "festival" | "comedy" | "nightlife";

export interface SavedEvent {
  id: string;
  /** Detail page this card opens */
  href: string;
  title: string;
  tag: string;
  /** Overlay label on the bottom-left of the image, e.g. "Saturday Night" */
  label: string;
  group: SavedGroup;
  /** ISO timestamp with IST offset */
  startsAt: string;
  venue: string;
  city?: string;
  priceLabel: string;
  price: number;
  image: string;
}

export const SAVED_EVENTS: SavedEvent[] = [
  {
    id: "ahmedabad-indie-nights-2026",
    href: "/events/ahmedabad-indie-nights-2026",
    title: "Ahmedabad Indie Nights 2026",
    tag: "Music & Concert",
    label: "Saturday Night",
    group: "music",
    startsAt: "2026-10-24T18:30:00+05:30",
    venue: "Riverfront Event Ground, Ahmedabad",
    priceLabel: "Tickets from",
    price: 599,
    image: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?q=80&w=800&auto=format&fit=crop",
  },
  {
    id: "suvarn-navratri-2026",
    href: "/events/suvarn-navratri-2026",
    title: "Suvarn Navratri Premium Dome",
    tag: "Cultural & Festival",
    label: "Garba Night 7",
    group: "festival",
    startsAt: "2026-10-17T20:00:00+05:30",
    venue: "GMDC Ground, Ahmedabad",
    priceLabel: "Entry pass from",
    price: 899,
    image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=800&auto=format&fit=crop",
  },
  {
    id: "laughter-therapy-live",
    href: "/events/evt-4",
    title: "Laughter Therapy Live — All-Star",
    tag: "Standup Comedy",
    label: "Sunday Prime",
    group: "comedy",
    startsAt: "2026-10-25T19:00:00+05:30",
    venue: "HK Hall, Ashram Road, Ahmedabad",
    priceLabel: "Seats from",
    price: 499,
    image: "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?q=80&w=800&auto=format&fit=crop",
  },
  {
    id: "sundowner-electronic-beats",
    href: "/events/evt-5",
    title: "Sundowner Electronic Beats & Street Food",
    tag: "Nightlife & Food",
    label: "Halloween Weekend",
    group: "nightlife",
    startsAt: "2026-10-31T17:00:00+05:30",
    venue: "Sindhu Bhavan Amphitheatre, Ahmedabad",
    priceLabel: "Entry pass from",
    price: 749,
    image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=800&auto=format&fit=crop",
  },
];

// Guides shown on /blog. Each body block is a heading, a paragraph or a bullet list.

export type BlogBlock = { h: string } | { p: string } | { list: string[] };

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: "Guides" | "For Organizers" | "Tips";
  /** yyyy-mm-dd */
  date: string;
  readMinutes: number;
  /** Cover gradient, start and end colours */
  cover: [string, string];
  body: BlogBlock[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "how-to-book-tickets-on-tixoza",
    title: "How to book tickets on TixOza",
    excerpt: "From finding an event to holding your QR pass: a quick walk through booking, step by step.",
    category: "Guides",
    date: "2026-11-02",
    readMinutes: 4,
    cover: ["#421824", "#C73F50"],
    body: [
      { p: "Booking on TixOza takes a couple of minutes. Here's what happens at each step, so you know exactly what to expect." },
      { h: "1. Find your event" },
      { p: "Start from the home page or the Events page. Pick your city from the top bar, then narrow things down by mood, category, date or price. Tap the heart on any event to save it for later." },
      { h: "2. Choose your tickets" },
      { p: "On the event page you'll see every ticket type with its price and what it includes. Some tickets have a limit per order, and some go on sale at a set time, which the page will show." },
      { h: "3. Add attendee details and pay" },
      { p: "Checkout asks for the details of each attendee and shows a full breakdown of the price, including any fees, before you pay. Your tickets are held for a short time while you complete the payment." },
      { h: "4. Get your gate pass" },
      { p: "As soon as the payment goes through, your tickets appear in My Tickets with a QR gate pass for each attendee. You can also download them as a PDF or add the event to your calendar." },
      { list: ["Sign in before booking so the tickets are saved to your account.", "Check the event's refund policy on its page before you pay.", "Keep your phone charged on the day: the QR code is your ticket."] },
    ],
  },
  {
    slug: "your-qr-gate-pass-explained",
    title: "Your QR gate pass, explained",
    excerpt: "What the gate pass shows, how entry works at the venue and what each pass status means.",
    category: "Guides",
    date: "2026-10-24",
    readMinutes: 3,
    cover: ["#8C173A", "#E0697A"],
    body: [
      { p: "Every ticket you book on TixOza comes with its own gate pass. It's the only thing you need to get in." },
      { h: "Entry at the venue" },
      { p: "Open My Tickets, pick the event and show the QR code to the staff at the gate. They scan it with the TixOza scanner, which checks the ticket instantly, even if the venue's internet is patchy." },
      { h: "What the statuses mean" },
      {
        list: [
          "Valid: ready to use. Show it at the gate.",
          "Already scanned: this ticket has been used to enter, so it can't be used again.",
          "Cancelled or refunded: the booking was cancelled and the pass no longer works.",
          "Expired: the event is over.",
        ],
      },
      { h: "Booking for friends?" },
      { p: "Each attendee gets a separate pass. Open the ticket and switch between passes, or download them as a PDF to share with the people you booked for." },
    ],
  },
  {
    slug: "cancellations-and-refunds",
    title: "Cancellations and refunds, in plain words",
    excerpt: "When you can cancel a booking, how much comes back and how long it takes to reach you.",
    category: "Tips",
    date: "2026-10-10",
    readMinutes: 3,
    cover: ["#5A1A2B", "#B33A4C"],
    body: [
      { p: "Plans change. Here's how cancelling works on TixOza, so there are no surprises." },
      { h: "Check the event first" },
      { p: "Each organizer sets whether their event is refundable. You'll see this on the event page before you book. Non-refundable events can't be cancelled from your account." },
      { h: "See your refund before you confirm" },
      { p: "For refundable events, open the booking in My Tickets and choose Cancel. TixOza shows exactly how much will be refunded, based on the event's policy and how close it is to the start time, before you confirm anything." },
      { h: "When the money arrives" },
      { p: "Refunds go back to the payment method you used. Once a refund is processed, its status shows on the booking, and the gate passes for that booking stop working." },
      { h: "If the organizer cancels" },
      { p: "If an event is cancelled by its organizer, paid bookings are refunded automatically. You don't need to do anything." },
    ],
  },
  {
    slug: "hosting-your-first-event",
    title: "Hosting your first event on TixOza",
    excerpt: "Set up your organizer account, publish an event and run a smooth entry on the day.",
    category: "For Organizers",
    date: "2026-09-28",
    readMinutes: 5,
    cover: ["#431824", "#8C173A"],
    body: [
      { p: "Selling tickets on TixOza is free to start: you only pay a small fee when a ticket sells. Here's how to go from idea to a full house." },
      { h: "Set up your organizer profile" },
      { p: "Choose Host an Event and fill in your organization's details. Upload your KYC documents and add payout details so you can receive the money from your sales." },
      { h: "Create the event" },
      { p: "The event builder walks you through five steps: event details, date and venue, tickets, photos and a final preview. You can save a draft and come back to it at any time." },
      {
        list: [
          "Add a clear cover photo and a short description of what to expect.",
          "Create ticket types like Early Bird or VIP, each with its own price, quantity and sale window.",
          "Set a limit per order if you want to spread tickets across more people.",
        ],
      },
      { h: "Track sales" },
      { p: "Your dashboard shows tickets sold, revenue and visitors for every event, along with each order and its buyer details." },
      { h: "Run entry on the day" },
      { p: "Create gate scanner accounts for your staff. They sign in on their phones, scan each guest's QR pass and see straight away whether it's valid or already used." },
      { h: "Get paid" },
      { p: "After the event, request a payout from your balance. You can follow each payout's status from the Payouts tab." },
    ],
  },
];

export const getBlogPost = (slug: string) => BLOG_POSTS.find((p) => p.slug === slug);

export const formatPostDate = (date: string) =>
  new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

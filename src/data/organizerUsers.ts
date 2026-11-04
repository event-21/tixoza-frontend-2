// User Management sample data. There are no admin APIs yet (docs/API_INTEGRATION_PLAN.md: `admins/*`),
// so the page labels everything "Illustrative Sample Data" and only these rows can be filtered or exported.

export type UserStatus = "active" | "suspended";
export type AvatarTone = "dark" | "red" | "wine" | "grey";

export interface PortalUser {
  /** Numeric part of the ID; a higher number is a newer account */
  id: number;
  name: string;
  initials: string;
  tone: AvatarTone;
  email: string;
  registeredDate: string;
  registeredTime: string;
  registeredYear: number;
  bookings: number;
  /** Formatted GMV; omitted for accounts with no bookings */
  gmv?: string;
  status: UserStatus;
  suspensionReason?: string;
}

/** The design's headline figures; the eight rows below stand in for this total. */
export const USER_KPIS = {
  total: 148290,
  totalGrowth: 12.4,
  active: 146842,
  platformHealth: 99.0,
  suspended: 1448,
  newThisMonth: 16320,
  velocity: 8.6,
};

export const PORTAL_USERS: PortalUser[] = [
  { id: 84920, name: "Aarav Sharma", initials: "AS", tone: "dark", email: "aarav.sharma92@gmail.com", registeredDate: "14 Oct 2024", registeredTime: "11:42 AM IST", registeredYear: 2024, bookings: 14, gmv: "₹18,400", status: "active" },
  { id: 84919, name: "Priya Patel", initials: "PP", tone: "red", email: "priya.patel.ahmedabad@outlook.com", registeredDate: "22 Sep 2024", registeredTime: "04:19 PM IST", registeredYear: 2024, bookings: 28, gmv: "₹42,100", status: "active" },
  { id: 84882, name: "Vikram Kulkarni", initials: "VK", tone: "red", email: "vikram.kulkarni@techindia.corp", registeredDate: "05 Aug 2024", registeredTime: "09:12 AM IST", registeredYear: 2024, bookings: 2, gmv: "₹1,500", status: "suspended", suspensionReason: "Chargeback review" },
  { id: 84750, name: "Neha Mehta", initials: "NM", tone: "grey", email: "mehta.neha.design@gmail.com", registeredDate: "18 Nov 2024", registeredTime: "06:05 PM IST", registeredYear: 2024, bookings: 9, gmv: "₹11,250", status: "active" },
  { id: 84611, name: "Rohan Joshi", initials: "RJ", tone: "wine", email: "rohan.joshi.events@yahoo.in", registeredDate: "02 Jan 2025", registeredTime: "01:30 PM IST", registeredYear: 2025, bookings: 0, status: "active" },
  { id: 84594, name: "Ananya Desai", initials: "AD", tone: "wine", email: "ananya.desai1996@gmail.com", registeredDate: "12 Dec 2024", registeredTime: "10:15 AM IST", registeredYear: 2024, bookings: 19, gmv: "₹26,800", status: "active" },
  { id: 84310, name: "Siddharth Malhotra", initials: "SM", tone: "red", email: "s.malhotra@resellerops.net", registeredDate: "19 Nov 2024", registeredTime: "03:45 PM IST", registeredYear: 2024, bookings: 31, gmv: "₹58,900", status: "suspended", suspensionReason: "Bot ticketing activity" },
  { id: 84205, name: "Tanvi Dave", initials: "TD", tone: "wine", email: "tanvi.dave.ahd@gmail.com", registeredDate: "28 Jan 2025", registeredTime: "08:50 AM IST", registeredYear: 2025, bookings: 5, gmv: "₹6,200", status: "active" },
];

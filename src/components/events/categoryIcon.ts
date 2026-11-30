// One line icon per event category, so the filter list looks the same on every phone.
// Emoji were used before, but each platform draws them differently (iOS shows 🎟️ as an "ADMIT ONE" stub).
// Categories come from the backend, so unknown ones are matched by keyword and fall back to a ticket.
import {
  Briefcase,
  Clapperboard,
  Cpu,
  Drama,
  GraduationCap,
  HeartPulse,
  LayoutGrid,
  Mic,
  Music,
  Palette,
  Presentation,
  Sparkles,
  Ticket,
  Trophy,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

const BY_KEYWORD: [RegExp, LucideIcon][] = [
  [/music|concert|gig/, Music],
  [/sport|fitness|run|marathon|cricket/, Trophy],
  [/navratri|garba|dance|festival|fest/, Sparkles],
  [/comedy|stand.?up/, Mic],
  [/food|drink|dining/, UtensilsCrossed],
  [/workshop|talk|seminar|conference/, Presentation],
  [/tech|code|coding|developer|startup/, Cpu],
  [/\barts?\b|craft|exhibit/, Palette],
  [/movie|film|cinema|screening/, Clapperboard],
  [/play|theat|drama/, Drama],
  [/business|network/, Briefcase],
  [/education|class|course|learn/, GraduationCap],
  [/health|wellness|yoga/, HeartPulse],
];

/** "all" is the All Categories row. */
export function categoryIcon(category: string): LucideIcon {
  const key = category.toLowerCase();
  if (key === "all") return LayoutGrid;
  return BY_KEYWORD.find(([pattern]) => pattern.test(key))?.[1] ?? Ticket;
}

import { Home, Calendar, Users } from "lucide-react";
import { ElementType } from "react";

export interface NavItem {
  name: string;
  path: string;
  icon?: ElementType;
  children?: { name: string; path: string }[];
}

export const siteNavigation: NavItem[] = [
  {
    name: "Home",
    path: "/",
    icon: Home,
  },
  {
    name: "Events",
    path: "/events",
    icon: Calendar,
  },
  {
    name: "For Organizers",
    path: "/organizer",
    icon: Users,
  },
];

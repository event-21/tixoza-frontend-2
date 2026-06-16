import { Home, Users, HeartPulse, FileText, BookOpen, Phone } from "lucide-react";
import { ElementType } from "react";

export interface NavItem {
  name: string;
  path: string;
  icon?: ElementType;
}

export const siteNavigation: NavItem[] = [
  { name: "Home", path: "/", icon: Home },
  { name: "Doctors", path: "/doctors", icon: Users },
  { name: "Services", path: "/services", icon: HeartPulse },
  { name: "Pages", path: "/pages", icon: FileText },
  { name: "Blogs", path: "/blogs", icon: BookOpen },
  { name: "Contact Us", path: "/contact", icon: Phone },
];

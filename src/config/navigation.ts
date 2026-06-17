import { Home, Users, HeartPulse, FileText, BookOpen, Phone } from "lucide-react";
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
    children: [
      { name: "Home Page 1", path: "/" },
      { name: "Home Page 2", path: "/home-2" }
    ]
  },
  { 
    name: "Doctors", 
    path: "/doctors", 
    icon: Users,
    children: [
      { name: "Doctor", path: "/doctors" },
      { name: "Doctor Details", path: "/doctors/details" }
    ]
  },
  { 
    name: "Services", 
    path: "/services", 
    icon: HeartPulse,
    children: [
      { name: "Service", path: "/services" },
      { name: "Service Details", path: "/services/details" }
    ]
  },
  { 
    name: "Pages", 
    path: "/pages", 
    icon: FileText,
    children: [
      { name: "About Us", path: "/about" },
      { name: "Appointment", path: "/appointment" },
      { name: "Time Table", path: "/time-table" },
      { name: "Testimonials", path: "/testimonials" },
      { name: "Our Pricing", path: "/pricing" },
      { name: "Sign Up", path: "/register" },
      { name: "Login", path: "/login" },
      { name: "Faq", path: "/faq" },
      { name: "404 Error", path: "/404" }
    ]
  },
  { 
    name: "Blogs", 
    path: "/blogs", 
    icon: BookOpen,
    children: [
      { name: "Blog Grid", path: "/blogs" },
      { name: "Blog Details", path: "/blogs/details" }
    ]
  },
  { name: "Contact Us", path: "/contact", icon: Phone },
];

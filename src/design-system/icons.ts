import {
  Users,
  Settings,
  Activity,
  Key,
  Briefcase,
  Home,
  Shield,
  Database,
  FileText,
  LayoutDashboard,
  Menu,
  LogOut,
  Image,
  Lock,
  Mail,
  Phone,
  Trash,
  Edit,
  Plus,
  Download,
  Search,
  ChevronDown,
  ChevronUp,
  Filter,
  Printer,
  AlertTriangle,
  Info,
  CheckCircle,
  MoreVertical,
  Calendar,
  Layers,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  BarChart3,
  BookOpen,
  HelpCircle,
  Upload,
  User,
  Eye,
  FileSpreadsheet,
  FileDown,
  Building,
  HeartPulse,
  ShoppingBag,
  Bell,
} from "lucide-react";
import React from "react";

export const icons = {
  Users,
  Settings,
  Activity,
  Key,
  Briefcase,
  Home,
  Shield,
  Database,
  FileText,
  LayoutDashboard,
  Menu,
  LogOut,
  Image,
  Lock,
  Mail,
  Phone,
  Trash,
  Edit,
  Plus,
  Download,
  Search,
  ChevronDown,
  ChevronUp,
  Filter,
  Printer,
  AlertTriangle,
  Info,
  CheckCircle,
  MoreVertical,
  Calendar,
  Layers,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  BarChart3,
  BookOpen,
  HelpCircle,
  Upload,
  User,
  Eye,
  FileSpreadsheet,
  FileDown,
  Building,
  HeartPulse,
  ShoppingBag,
  Bell,
} as const;

export type IconType = keyof typeof icons;

export interface IconProps extends React.ComponentPropsWithoutRef<"svg"> {
  name: IconType;
  className?: string;
  size?: number;
}

export const DynamicIcon: React.FC<IconProps> = ({ name, className, size = 18, ...props }) => {
  const IconComponent = icons[name];
  if (!IconComponent) {
    // Return a default icon (Activity) if name does not exist
    const Fallback = icons.Activity;
    return React.createElement(Fallback, { className, size, ...props });
  }
  return React.createElement(IconComponent, { className, size, ...props });
};
